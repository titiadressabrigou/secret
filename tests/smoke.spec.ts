import { test, expect } from "@playwright/test";

const BASE_URL = process.env.SMOKE_BASE_URL || "http://localhost:3000";
const PRODUCT_LINK_SELECTOR = 'a[href^="/catalogo/"]';

test.describe("MDH 3D Store – Smoke Tests", () => {
  test("Home: carrega com elementos principais", async ({ page }) => {
    await page.goto(BASE_URL);
    await expect(page).toHaveTitle(/MDH 3D/i);
    await expect(page.locator("h1, h2").first()).toBeVisible();
    await expect(page.locator('a[href="/catalogo"]:visible').first()).toBeVisible();
  });

  test("Home: botão Ver catálogo completo navega para /catalogo", async ({ page }) => {
    await page.goto(BASE_URL);
    const link = page.locator('a[href="/catalogo"]:visible').first();
    await link.click();
    await expect(page).toHaveURL(/\/catalogo/);
    await expect(page.locator("h1, h2").first()).toBeVisible();
  });

  test("Home: vitrine rotativa oferece pausa manual", async ({ page }) => {
    await page.goto(BASE_URL);
    const hero = page.locator('[data-rotating-product-hero="true"]');
    await expect(hero).toBeVisible();

    const pauseButton = hero.getByRole("button", { name: /Pausar vitrine/i });
    await expect(pauseButton).toBeVisible();
    await expect(pauseButton).toHaveAttribute("aria-pressed", "false");

    await pauseButton.click();

    const resumeButton = hero.getByRole("button", { name: /Retomar vitrine/i });
    await expect(resumeButton).toBeVisible();
    await expect(resumeButton).toHaveAttribute("aria-pressed", "true");
  });

  test("Catálogo: retorna 200 e mostra produtos", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/catalogo`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("#main-content")).toBeVisible();
  });

  test("Catálogo: filtro mode=real funciona", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/catalogo?mode=real`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("#main-content")).toBeVisible();
  });

  test("Catálogo: filtro status=Pronta+entrega funciona", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/catalogo?status=Pronta%20entrega`);
    expect(response?.status()).toBe(200);
  });

  test("PDP: primeira página de produto retorna 200", async ({ page }) => {
    // Navigate to catalog and get first product link
    await page.goto(`${BASE_URL}/catalogo`);
    const productLink = page.locator(PRODUCT_LINK_SELECTOR).first();
    const href = await productLink.getAttribute("href");
    if (!href) throw new Error("Nenhum link de produto encontrado no catálogo");

    const response = await page.goto(`${BASE_URL}${href}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("PDP: JSON-LD de produto presente na página", async ({ page }) => {
    await page.goto(`${BASE_URL}/catalogo`);
    const productLink = page.locator(PRODUCT_LINK_SELECTOR).first();
    const href = await productLink.getAttribute("href");
    if (!href) throw new Error("Nenhum link de produto encontrado");

    await page.goto(`${BASE_URL}${href}`);
    const jsonLd = await page.locator('script[type="application/ld+json"]').all();
    expect(jsonLd.length).toBeGreaterThan(0);

    const contents = await Promise.all(jsonLd.map((el) => el.textContent()));
    const hasProduct = contents.some((c) => c?.includes('"Product"') || c?.includes('"BreadcrumbList"'));
    expect(hasProduct).toBe(true);
  });

  test("Checkout: retorna 200", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/checkout`);
    expect(response?.status()).toBe(200);
  });

  test("Checkout retorno: sucesso/falha/pendente retornam 200", async ({ page }) => {
    for (const route of ["/checkout/sucesso", "/checkout/falha", "/checkout/pendente"]) {
      const response = await page.goto(`${BASE_URL}${route}`);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator("main, section").first()).toBeVisible();
    }
  });

  test("Busca, favoritos e páginas institucionais retornam 200", async ({ page }) => {
    for (const route of ["/busca?q=medalha", "/favoritos", "/sobre", "/contato", "/devolucoes", "/rastrear"]) {
      const response = await page.goto(`${BASE_URL}${route}`);
      expect(response?.status(), route).toBe(200);
    }
  });

  test("Login: retorna 200 e mostra formulário", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/login`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("#main-content")).toBeVisible();
  });

  test("FAQ: retorna 200", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/faq`);
    expect(response?.status()).toBe(200);
  });

  test("Política de privacidade: retorna 200 e contém conteúdo LGPD", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/politica-de-privacidade`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toContainText(/privacidade/i);
  });

  test("Health API: retorna 200 e status ok", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/api/health`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
  });

  test("Mercado Pago status: expõe readiness dos bricks", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/api/payments/status`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(typeof body.cardCheckoutReady).toBe("boolean");
    expect(typeof body.pixCheckoutReady).toBe("boolean");
  });

  test("Catálogo API: retorna payload público sem campos internos", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/api/catalog`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items.length).toBeGreaterThan(0);

    const first = body.items[0] as Record<string, unknown>;
    expect(first.estimatedUnitCost).toBeUndefined();
    expect(first.estimatedUnitProfit).toBeUndefined();
    expect(first.csvMeta).toBeUndefined();
    expect(first.makerWorldMeta).toBeUndefined();
    expect(typeof first.visualStatus).toBe("string");
  });

  test("Store product API: entrega detalhes públicos saneados", async ({ request }) => {
    const listingResponse = await request.get(`${BASE_URL}/api/store/products`);
    expect(listingResponse.status()).toBe(200);
    const listing = await listingResponse.json();
    const first = Array.isArray(listing.products) ? listing.products[0] : null;
    expect(first).toBeTruthy();

    const response = await request.get(`${BASE_URL}/api/store/products/${first.id}-${first.slug}`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    const product = body.product as Record<string, unknown>;

    expect(product.estimatedUnitCost).toBeUndefined();
    expect(product.estimatedUnitProfit).toBeUndefined();
    expect(product.pricingNarrative).toBeUndefined();
    expect(product.visualLabel).toBeTruthy();
  });

  test("Chat público responde sem 500 nas leituras básicas", async ({ request }) => {
    const statusResponse = await request.get(`${BASE_URL}/api/chat?action=status`);
    expect(statusResponse.status()).toBe(200);

    const currentResponse = await request.get(`${BASE_URL}/api/chat?action=current`);
    expect(currentResponse.status()).toBe(200);
    const body = await currentResponse.json();
    expect(body).toHaveProperty("session");
  });

  test("Consultor MDH responde sem 500 e suporta handoff em fallback", async ({ request }) => {
    const response = await request.post(`${BASE_URL}/api/assistant/chat`, {
      data: {
        source: "assistant_dialog",
        visitorId: `smoke-${Date.now()}`,
        channel: "site",
        messages: [{ role: "user", content: "Quero falar com um atendente humano sobre uma peça 3D." }],
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(typeof body.message).toBe("string");
    expect(body.message.length).toBeGreaterThan(20);
  });

  test("Rotas sensíveis exigem autenticação", async ({ request }) => {
    const adminInbox = await request.get(`${BASE_URL}/api/admin/inbox`);
    expect([401, 403]).toContain(adminInbox.status());

    const visualManifest = await request.get(`${BASE_URL}/api/catalog/visual-manifest`);
    expect([401, 403]).toContain(visualManifest.status());
  });

  test("Sitemap: retorna 200 e contém URL do catálogo", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/sitemap.xml`);
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("/catalogo");
  });

  test("Robots.txt: retorna 200 e permite indexação pública", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/robots.txt`);
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).not.toContain("Disallow: /\n");
  });

  test("Imagem para impressão 3D: retorna 200", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/imagem-para-impressao-3d`);
    expect(response?.status()).toBe(200);
  });

  test("Entregas: retorna 200", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/entregas`);
    expect(response?.status()).toBe(200);
  });

  test("Presentes 3D: retorna 200", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/presentes-3d`);
    expect(response?.status()).toBe(200);
  });

  test("Admin login: retorna 200 ou redireciona para login", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/admin`);
    // Either shows login or redirects to /admin/login
    const finalUrl = page.url();
    const status = response?.status() ?? 0;
    expect(status).toBe(200);
    expect(finalUrl).toMatch(/\/admin/);
  });

  test("Nenhuma rota principal retorna 500", async ({ page }) => {
    const routes = ["/", "/catalogo", "/checkout", "/login", "/faq", "/entregas", "/politica-de-privacidade"];
    for (const route of routes) {
      const response = await page.goto(`${BASE_URL}${route}`);
      const status = response?.status() ?? 0;
      expect(status, `Rota ${route} retornou ${status}`).not.toBe(500);
    }
  });

  test("Cart API: retorna 200", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/api/cart`);
    expect([200, 401]).toContain(response.status());
  });

  test("Checkout API: recusa dados inválidos com 400", async ({ request }) => {
    const response = await request.post(`${BASE_URL}/api/checkout/mercadopago`, {
      data: { productId: "" },
    });
    expect([400, 429]).toContain(response.status());
  });

  test("manifest.json: presente e válido", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/manifest.json`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.name).toBeTruthy();
    expect(Array.isArray(body.icons)).toBe(true);
  });

  test("Página offline: acessível via /offline.html", async ({ page }) => {
    const response = await page.goto(`${BASE_URL}/offline.html`);
    expect(response?.status()).toBe(200);
  });
});
