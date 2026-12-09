import { NextResponse } from "next/server";
import { Prisma, PaymentMethod, PaymentProvider, PaymentStatus, ShipmentStatus, OrderStatus } from "@prisma/client";
import { z } from "zod";
import { addressInputSchema, normalizeAddressInput } from "@/lib/address-book";
import { findProduct } from "@/lib/catalog";
import { canConnectToDatabase, prisma } from "@/lib/prisma";
import { createMercadoPagoPayment } from "@/lib/payments";
import { createStableExternalReference, mapMercadoPagoPaymentStatus, normalizeMpPaymentFormData } from "@/lib/mercadopago";
import { getClientIp } from "@/lib/security";
import { rateLimitRequest } from "@/lib/redis";
import { createOrderAccessToken, orderAccessCookieName, orderAccessMaxAgeSeconds } from "@/lib/order-access";
import { getServerSessionUser } from "@/lib/server-session";
import { buildShippingQuote } from "@/lib/shipping";
import { storeRecord, updateOrderRecord } from "@/lib/storage";
import { logStructured } from "@/lib/logger";
import { sendMail } from "@/lib/mailer";
import { orderConfirmationHtml } from "@/lib/email-templates";
import { CATALOG_PRICING_VERSION, getSellablePrice } from "@/lib/catalog-pricing-policy";
import { isPricingV2Enabled } from "@/lib/env";
import { consumeStockReservationByKey, releaseStockReservationByKey, reserveStockInTransaction, StockReservationError } from "@/src/lib/inventory/reservations";

const orderSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20),
  customerName: z.string().trim().min(2).max(80),
  email: z.string().email(),
  phone: z.string().trim().min(10).max(20),
  notes: z.string().max(600).optional().default(""),
  purpose: z.string().trim().max(40).optional().default("Uso próprio"),
  paymentMethod: z.enum(["pix", "cartao", "boleto"]),
  mpPaymentData: z.record(z.string(), z.unknown()).optional(),
  saveAddress: z.boolean().optional().default(false),
  addressId: z.string().optional(),
  shippingOptionId: z.enum(["standard", "express"]).default("standard"),
  address: addressInputSchema.extend({
    phone: z.string().trim().min(8).max(20).optional().default(""),
  }),
});

function getMercadoPagoRedirectPath(status: string | null | undefined, orderCode: string, paymentId: string | null) {
  const normalized = (status || "").toLowerCase();
  const query = new URLSearchParams({
    order: orderCode,
  });

  if (paymentId) {
    query.set("payment_id", paymentId);
  }

  if (normalized) {
    query.set("status", normalized);
  }

  if (normalized === "approved") return `/checkout/sucesso?${query.toString()}`;
  if (normalized === "rejected" || normalized === "cancelled") return `/checkout/falha?${query.toString()}`;
  return `/checkout/pendente?${query.toString()}`;
}

async function persistMercadoPagoPayment(input: {
  orderCode: string;
  paymentMethod: "pix" | "cartao" | "boleto";
  total: number;
  title: string;
  customerEmail: string;
  customerName: string;
  mpPaymentData?: Record<string, unknown>;
}) {
  if (input.paymentMethod === "boleto") {
    return { ok: true as const, status: "pending", redirectUrl: `/checkout/pendente?order=${encodeURIComponent(input.orderCode)}` };
  }

  const normalized = normalizeMpPaymentFormData(input.mpPaymentData);
  const paymentMethodId = input.paymentMethod === "pix" ? "pix" : normalized.paymentMethodId || "visa";

  const paymentResult = await createMercadoPagoPayment({
    title: input.title,
    amount: input.total,
    externalReference: createStableExternalReference(input.orderCode),
    paymentMethodId,
    payerEmail: input.customerEmail,
    payerName: input.customerName,
    paymentData: input.mpPaymentData,
  });

  if (!paymentResult.ok) {
    return paymentResult;
  }

  const internalStatus = mapMercadoPagoPaymentStatus(paymentResult.status, paymentResult.statusDetail);
  const paymentRecord = {
    payment_provider: "mercado-pago",
    payment_reference: paymentResult.paymentId || input.orderCode,
    payment_status: paymentResult.status || "pending",
    payment_status_detail: paymentResult.statusDetail || null,
    payment_approved_at: paymentResult.paidAt || null,
    pix_payload: paymentResult.pixPayload || null,
    pix_qr_code: paymentResult.pixQrCode || null,
    boleto_url: null,
    payment_internal_status: internalStatus,
    updated_at: new Date().toISOString(),
  };

  await updateOrderRecord(input.orderCode, paymentRecord);

  return {
    ok: true as const,
    paymentId: paymentResult.paymentId,
    status: paymentResult.status,
    statusDetail: paymentResult.statusDetail,
    redirectUrl: getMercadoPagoRedirectPath(paymentResult.status, input.orderCode, paymentResult.paymentId || null),
    pixPayload: paymentResult.pixPayload,
    pixQrCode: paymentResult.pixQrCode,
    boletoUrl: null,
    externalReference: paymentResult.externalReference,
    raw: paymentResult.raw,
  };
}

function toDecimal(value: number) {
  return new Prisma.Decimal(value.toFixed(2));
}

function createOrderCode() {
  return `MDH-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function buildOrderSuccessResponse(
  payload: Record<string, unknown>,
  access: { orderCode: string; customerEmail: string; customerName: string }
) {
  return (async () => {
    const response = NextResponse.json(payload);
    const orderAccessToken = await createOrderAccessToken({
      orderCode: access.orderCode,
      customerEmail: access.customerEmail,
      customerName: access.customerName,
    });

    if (orderAccessToken) {
      response.cookies.set({
        name: orderAccessCookieName,
        value: orderAccessToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: orderAccessMaxAgeSeconds,
      });
    }

    return response;
  })();
}

function mapPaymentMethod(method: "pix" | "cartao" | "boleto") {
  if (method === "cartao") return PaymentMethod.CARD;
  if (method === "boleto") return PaymentMethod.BOLETO;
  return PaymentMethod.PIX;
}

function buildOrderState(method: "pix" | "cartao" | "boleto") {
  if (method === "cartao") {
    return {
      status: OrderStatus.PENDING_PAYMENT,
      paymentProvider: PaymentProvider.MERCADO_PAGO,
      paymentStatus: PaymentStatus.PENDING,
      paymentStatusDetail: "checkout_pending",
      orderLabel: "pending_payment",
    } as const;
  }

  if (method === "boleto") {
    return {
      status: OrderStatus.PENDING_PAYMENT,
      paymentProvider: PaymentProvider.MANUAL,
      paymentStatus: PaymentStatus.PENDING,
      paymentStatusDetail: "awaiting_boleto",
      orderLabel: "pending_payment",
    } as const;
  }

  return {
    status: OrderStatus.PENDING_PAYMENT,
    paymentProvider: PaymentProvider.MANUAL,
    paymentStatus: PaymentStatus.PENDING,
    paymentStatusDetail: "awaiting_payment",
    orderLabel: "pending_payment",
  } as const;
}

async function maybePersistAddress(input: {
  userId: string | null | undefined;
  addressId?: string;
  saveAddress: boolean;
  address: z.infer<typeof orderSchema>["address"];
}) {
  const userId = input.userId;

  if (!userId || !(await canConnectToDatabase())) {
    return null;
  }

  const normalized = normalizeAddressInput(input.address);
  const shouldPersist = input.saveAddress || Boolean(input.addressId);

  if (!shouldPersist) {
    return null;
  }

  return prisma.$transaction(async (tx) => {
    if (normalized.isDefaultShipping) {
      await tx.address.updateMany({
        where: { userId },
        data: { isDefaultShipping: false },
      });
    }

    if (normalized.isDefaultBilling) {
      await tx.address.updateMany({
        where: { userId },
        data: { isDefaultBilling: false },
      });
    }

    if (input.addressId) {
      const existing = await tx.address.findFirst({
        where: {
          id: input.addressId,
          userId,
        },
      });

      if (existing) {
        return tx.address.update({
          where: { id: existing.id },
          data: normalized,
        });
      }
    }

    return tx.address.create({
      data: {
        userId,
        ...normalized,
      },
    });
  });
}

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  const ip = getClientIp(request.headers);
  const rateLimit = await rateLimitRequest(`order:${ip}`, 8, 60_000);

  if (!rateLimit.ok) {
    return NextResponse.json({ ok: false, message: "Muitas tentativas. Tente novamente em instantes." }, { status: 429 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = orderSchema.safeParse(raw);

  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Dados inválidos.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const product = findProduct(parsed.data.productId);
  if (!product) {
    return NextResponse.json({ ok: false, message: "Produto não encontrado." }, { status: 404 });
  }

  const databaseAvailable = await canConnectToDatabase();
  const productionCommerce = process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";

  if (productionCommerce && !databaseAvailable) {
    logStructured("error", "checkout_blocked_database_unavailable", {
      productId: product.id,
      paymentMethod: parsed.data.paymentMethod,
      requestId: request.headers.get("x-request-id") || null,
    });

    return NextResponse.json(
      {
        ok: false,
        code: "COMMERCE_DATABASE_UNAVAILABLE",
        message: "Checkout temporariamente indisponível. Nenhuma cobrança foi criada. Tente novamente em instantes.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const address = normalizeAddressInput(parsed.data.address);
  const sellablePrice = isPricingV2Enabled()
    ? getSellablePrice(product)
    : { pricePix: product.pricePix, priceCard: product.priceCard, priceFloor: null, pricingVersion: "published-price-v1", source: "published-price" };
  const shippingQuote = buildShippingQuote({
    cep: address.zipCode,
    subtotal: Number((sellablePrice.pricePix * parsed.data.quantity).toFixed(2)),
    quantity: parsed.data.quantity,
    weightGrams: product.grams,
  });
  const shippingOption = shippingQuote.options.find((option) => option.id === parsed.data.shippingOptionId) || shippingQuote.options[0];

  const orderCode = createOrderCode();
  const subtotalPix = Number((sellablePrice.pricePix * parsed.data.quantity).toFixed(2));
  const subtotalCard = Number((sellablePrice.priceCard * parsed.data.quantity).toFixed(2));
  const totalPix = Number((subtotalPix + shippingOption.price).toFixed(2));
  const totalCard = Number((subtotalCard + shippingOption.price).toFixed(2));
  const createdAt = new Date().toISOString();
  const orderState = buildOrderState(parsed.data.paymentMethod);
  const buyerId = user?.id || null;
  const savedAddress = databaseAvailable
    ? await maybePersistAddress({
        userId: buyerId,
        addressId: parsed.data.addressId,
        saveAddress: parsed.data.saveAddress,
        address: parsed.data.address,
      })
    : null;

  if (databaseAvailable) {
    try {
      const productRecord = await prisma.product.findUnique({
        where: { id: product.id },
        select: { id: true, sellerId: true, title: true, sku: true, stock: true, inventory: { select: { id: true } } },
      });

      if (productRecord?.stock && productRecord.stock > 0 && productRecord.stock < parsed.data.quantity) {
        return NextResponse.json(
          {
            ok: false,
            message: "Este produto está sem estoque suficiente para a quantidade escolhida.",
          },
          { status: 409 }
        );
      }

      const paymentMethod = mapPaymentMethod(parsed.data.paymentMethod);
      const unitPrice = parsed.data.paymentMethod === "cartao" ? sellablePrice.priceCard : sellablePrice.pricePix;
      const grandTotal = parsed.data.paymentMethod === "cartao" ? totalCard : totalPix;

      const order = await prisma.$transaction(async (tx) => {
        const createdOrder = await tx.order.create({
          data: {
            orderNumber: orderCode,
            buyerId,
            sellerId: productRecord?.sellerId || null,
            customerName: parsed.data.customerName,
            customerEmail: parsed.data.email.trim().toLowerCase(),
            customerPhone: parsed.data.phone,
            postalCode: address.zipCode,
            neighborhood: address.neighborhood,
            shippingAddressId: savedAddress?.id || null,
            billingAddressId: savedAddress?.id || null,
            status: orderState.status,
            paymentMethod,
            subtotal: toDecimal(parsed.data.paymentMethod === "cartao" ? subtotalCard : subtotalPix),
            shippingTotal: toDecimal(shippingOption.price),
            grandTotal: toDecimal(grandTotal),
            notes: [parsed.data.purpose, parsed.data.notes].filter(Boolean).join(" • ") || null,
            items: {
              create: {
                productId: productRecord?.id || null,
                title: productRecord?.title || product.name,
                sku: productRecord?.sku || product.sku,
                quantity: parsed.data.quantity,
                unitPrice: toDecimal(unitPrice),
                pricePixSnapshot: toDecimal(sellablePrice.pricePix),
                priceCardSnapshot: toDecimal(sellablePrice.priceCard),
                totalPrice: toDecimal(unitPrice * parsed.data.quantity),
                color: product.colors[0] || null,
                material: product.material,
                pricingSnapshot: {
                  version: product.pricingVersion || CATALOG_PRICING_VERSION,
                  source: sellablePrice.source,
                  priceFloor: sellablePrice.priceFloor,
                  currency: "BRL",
                  paymentMethod: parsed.data.paymentMethod,
                  quantity: parsed.data.quantity,
                  unitPriceCents: Math.round(unitPrice * 100),
                },
              },
            },
            payments: {
              create: {
                method: paymentMethod,
                provider: orderState.paymentProvider,
                status: orderState.paymentStatus,
                amount: toDecimal(grandTotal),
                externalReference: orderCode,
                metadata: {
                  shippingOptionId: shippingOption.id,
                  shippingRegion: shippingOption.region,
                  shippingEta: shippingOption.eta,
                  purpose: parsed.data.purpose,
                },
              },
            },
            shipment: {
              create: {
                status: ShipmentStatus.DRAFT,
                carrier: "MDH Local",
                serviceLevel: shippingOption.id,
                quotedPrice: toDecimal(shippingOption.price),
                addressSnapshot: {
                  ...address,
                  phone: parsed.data.phone,
                },
                metadata: {
                  region: shippingOption.region,
                  eta: shippingOption.eta,
                  provider: shippingOption.provider,
                },
              },
            },
          },
        });

        if (productRecord?.stock && productRecord.stock > 0) {
          if (!productRecord.inventory) {
            await tx.inventory.create({
              data: {
                productId: productRecord.id,
                quantity: productRecord.stock,
                policy: "DENY",
              },
            });
          }
          await reserveStockInTransaction(tx, {
            productId: productRecord.id,
            orderId: createdOrder.id,
            quantity: parsed.data.quantity,
            idempotencyKey: `order:${orderCode}`,
            ttlMinutes: 30,
            metadata: { orderNumber: orderCode, paymentMethod: parsed.data.paymentMethod },
          });
        }

        return createdOrder;
      });

      const customerEmail = parsed.data.email.trim().toLowerCase();

      if (parsed.data.mpPaymentData && parsed.data.paymentMethod !== "boleto") {
        const paymentResult = await persistMercadoPagoPayment({
          orderCode,
          paymentMethod: parsed.data.paymentMethod,
          total: parsed.data.paymentMethod === "cartao" ? totalCard : totalPix,
          title: `${product.name} • ${orderCode}`,
          customerEmail,
          customerName: parsed.data.customerName,
          mpPaymentData: parsed.data.mpPaymentData,
        });

        if (!paymentResult.ok) {
          await releaseStockReservationByKey(`order:${orderCode}`, "Pagamento recusado antes da confirmação.");
          return NextResponse.json(
            {
              ok: false,
              message: paymentResult.fallbackMessage || "Não foi possível concluir o pagamento agora.",
              reason: paymentResult.reason,
            },
            { status: 400 }
          );
        }

        if (String(paymentResult.status || "").toLowerCase() === "approved") {
          await consumeStockReservationByKey(`order:${orderCode}`);
        }

        sendMail({
          to: customerEmail,
          subject: `Pedido ${orderCode} recebido — MDH 3D Store`,
          html: orderConfirmationHtml({
            orderCode,
            customerName: parsed.data.customerName,
            productName: product.name,
            quantity: parsed.data.quantity,
            totalPix,
            paymentMethod: parsed.data.paymentMethod,
            productionWindow: product.productionWindow,
          }),
        }).catch(() => null);

        return buildOrderSuccessResponse({
          ok: true,
          orderCode,
          storage: "prisma",
          totalPix,
          totalCard,
          shippingPrice: shippingOption.price,
          shippingEta: shippingOption.eta,
          shippingRegion: shippingOption.region,
          product: {
            id: product.id,
            name: product.name,
          },
          orderId: order.id,
          paymentId: paymentResult.paymentId,
          paymentStatus: paymentResult.status,
          paymentStatusDetail: paymentResult.statusDetail,
          externalReference: createStableExternalReference(orderCode),
          redirectUrl: getMercadoPagoRedirectPath(paymentResult.status, orderCode, paymentResult.paymentId || null),
          pixPayload: paymentResult.pixPayload,
          pixQrCode: paymentResult.pixQrCode,
          boletoUrl: null,
        }, {
          orderCode,
          customerEmail,
          customerName: parsed.data.customerName,
        });
      }

      sendMail({
        to: customerEmail,
        subject: `Pedido ${orderCode} recebido — MDH 3D Store`,
        html: orderConfirmationHtml({
          orderCode,
          customerName: parsed.data.customerName,
          productName: product.name,
          quantity: parsed.data.quantity,
          totalPix,
          paymentMethod: parsed.data.paymentMethod,
          productionWindow: product.productionWindow,
        }),
      }).catch(() => null);

      return buildOrderSuccessResponse({
        ok: true,
        orderCode,
        storage: "prisma",
        totalPix,
        totalCard,
        shippingPrice: shippingOption.price,
        shippingEta: shippingOption.eta,
        shippingRegion: shippingOption.region,
        product: {
          id: product.id,
          name: product.name,
        },
        orderId: order.id,
      }, {
        orderCode,
        customerEmail,
        customerName: parsed.data.customerName,
      });
    } catch (error) {
      if (error instanceof StockReservationError) {
        return NextResponse.json(
          { ok: false, code: error.code, message: error.message },
          { status: 409 },
        );
      }
      logStructured("error", "order_create_prisma_failed", {
        orderCode,
        productId: product.id,
        paymentMethod: parsed.data.paymentMethod,
        message: error instanceof Error ? error.message : "unknown",
      });

      return NextResponse.json(
        {
          ok: false,
          message: "Não foi possível criar o pedido agora. Tente novamente ou fale com a equipe.",
        },
        { status: 500 }
      );
    }
  }

  const result = await storeRecord("orders", {
    order_code: orderCode,
    product_id: product.id,
    product_name: product.name,
    quantity: parsed.data.quantity,
    customer_name: parsed.data.customerName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    neighborhood: address.neighborhood,
    cep: address.zipCode,
    address_label: address.label,
    address_line1: address.line1,
    address_line2: address.line2,
    city: address.city,
    state: address.state,
    country: address.country,
    shipping_option_id: shippingOption.id,
    shipping_region: shippingOption.region,
    shipping_eta: shippingOption.eta,
    shipping_price: shippingOption.price,
    purpose: parsed.data.purpose,
    payment_method: parsed.data.paymentMethod,
    notes: parsed.data.notes,
    total_pix: totalPix,
    total_card: totalCard,
    payment_provider: orderState.paymentProvider.toLowerCase(),
    payment_reference: null,
    payment_status: orderState.paymentStatus.toLowerCase(),
    payment_status_detail: orderState.paymentStatusDetail,
    payment_approved_at: null,
    created_at: createdAt,
    updated_at: createdAt,
    status: orderState.orderLabel,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, message: "Falha ao criar pedido." }, { status: 500 });
  }

  const customerEmailFallback = parsed.data.email.trim().toLowerCase();

  if (parsed.data.mpPaymentData && parsed.data.paymentMethod !== "boleto") {
    const paymentResult = await persistMercadoPagoPayment({
      orderCode,
      paymentMethod: parsed.data.paymentMethod,
      total: parsed.data.paymentMethod === "cartao" ? totalCard : totalPix,
      title: `${product.name} • ${orderCode}`,
      customerEmail: customerEmailFallback,
      customerName: parsed.data.customerName,
      mpPaymentData: parsed.data.mpPaymentData,
    });

    if (!paymentResult.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: paymentResult.fallbackMessage || "Não foi possível concluir o pagamento agora.",
          reason: paymentResult.reason,
        },
        { status: 400 }
      );
    }

    sendMail({
      to: customerEmailFallback,
      subject: `Pedido ${orderCode} recebido — MDH 3D Store`,
      html: orderConfirmationHtml({
        orderCode,
        customerName: parsed.data.customerName,
        productName: product.name,
        quantity: parsed.data.quantity,
        totalPix,
        paymentMethod: parsed.data.paymentMethod,
        productionWindow: product.productionWindow,
      }),
    }).catch(() => null);

    return buildOrderSuccessResponse({
      ok: true,
      orderCode,
      storage: result.storage,
      totalPix,
      totalCard,
      shippingPrice: shippingOption.price,
      shippingEta: shippingOption.eta,
      shippingRegion: shippingOption.region,
      product: {
        id: product.id,
        name: product.name,
      },
      paymentId: paymentResult.paymentId,
      paymentStatus: paymentResult.status,
      paymentStatusDetail: paymentResult.statusDetail,
      externalReference: createStableExternalReference(orderCode),
      redirectUrl: getMercadoPagoRedirectPath(paymentResult.status, orderCode, paymentResult.paymentId || null),
      pixPayload: paymentResult.pixPayload,
      pixQrCode: paymentResult.pixQrCode,
      boletoUrl: null,
    }, {
      orderCode,
      customerEmail: customerEmailFallback,
      customerName: parsed.data.customerName,
    });
  }

  sendMail({
    to: customerEmailFallback,
    subject: `Pedido ${orderCode} recebido — MDH 3D Store`,
    html: orderConfirmationHtml({
      orderCode,
      customerName: parsed.data.customerName,
      productName: product.name,
      quantity: parsed.data.quantity,
      totalPix,
      paymentMethod: parsed.data.paymentMethod,
      productionWindow: product.productionWindow,
    }),
  }).catch(() => null);

  return buildOrderSuccessResponse({
    ok: true,
    orderCode,
    storage: result.storage,
    totalPix,
    totalCard,
    shippingPrice: shippingOption.price,
    shippingEta: shippingOption.eta,
    shippingRegion: shippingOption.region,
    product: {
      id: product.id,
      name: product.name,
    },
  }, {
    orderCode,
    customerEmail: customerEmailFallback,
    customerName: parsed.data.customerName,
  });
}
