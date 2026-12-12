import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const fields = [
  "product_id", "sku", "product_name", "category", "current_pix_cents", "catalog_weight_g", "catalog_print_minutes", "material", "dimensions",
  "research_status", "comparability", "seller_count", "comparable_seller_count", "evidence_count", "source_urls", "observed_prices_brl", "observed_offer_median_brl", "competitor_evidence_json",
  "cost_cents", "missing_cost_inputs", "floor_cents", "target_margin_pct", "tax_rate_pct", "effective_margin_pct", "suggested_cents", "recommendation_status", "approval_status", "research_date",
];
const researchDate = "2026-12-12";

function csv(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function roundCents(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : null;
}

const csvPath = path.resolve(process.argv[process.argv.indexOf("--csv") + 1] || "reports/mdh44/market/market-evidence-50.csv");
const jsonPath = path.resolve(process.argv[process.argv.indexOf("--json") + 1] || "reports/mdh44/market/market-evidence-50.json");
const runtime = await import(pathToFileURL(path.resolve("scripts/catalog/ts-runtime.mjs")).href);
const require = runtime.createProjectRequire();
const { catalog } = require("@/lib/catalog");
const notes = JSON.parse(fs.readFileSync("reports/mdh44/market/research-notes.json", "utf8"));
const products = catalog.filter((product) => product?.id && product?.sku && product?.name).slice(0, 50);
if (products.length !== 50) throw new Error(`Esperados 50 produtos publicados; recebidos ${products.length}`);

const records = products.map((product) => {
  const research = notes.products[product.id] || null;
  const competitors = research?.competitors || [];
  const pricedOffers = competitors.filter((offer) => Number.isFinite(offer.priceBrl)).map((offer) => offer.priceBrl);
  const sourceUrls = [...new Set(competitors.map((offer) => offer.url).filter(Boolean))];
  const status = research?.status || "NOT_RESEARCHED";
  return {
    product_id: product.id,
    sku: product.sku,
    product_name: product.name,
    category: product.category,
    current_pix_cents: roundCents(product.pricePix),
    catalog_weight_g: null,
    catalog_print_minutes: null,
    material: product.material || null,
    dimensions: product.dimensions || null,
    research_status: status,
    comparability: research ? status === "RESEARCHED_NO_COMPARABLE" ? "NO_EQUIVALENT_FOUND" : "PARTIAL_REQUIRES_HUMAN_REVIEW" : "NOT_RESEARCHED",
    seller_count: new Set(competitors.map((offer) => offer.seller).filter(Boolean)).size,
    comparable_seller_count: 0,
    evidence_count: sourceUrls.length,
    source_urls: sourceUrls.join("|"),
    observed_prices_brl: pricedOffers.join("|"),
    observed_offer_median_brl: research?.observedOfferMedianBrl ?? null,
    competitor_evidence_json: JSON.stringify(competitors),
    cost_cents: null,
    missing_cost_inputs: "gramas_por_material; custo_do_lote; energia_e_tarifa; horas_de_maquina; manutencao; mao_de_obra; embalagem; perdas; taxas; tributos; frete_subsidiado",
    floor_cents: null,
    target_margin_pct: null,
    tax_rate_pct: null,
    effective_margin_pct: null,
    suggested_cents: null,
    recommendation_status: "NO_PRICE_RECOMMENDATION_COST_OR_COMPARABILITY_INCOMPLETE",
    approval_status: research ? "BLOCKED" : "NOT_RESEARCHED",
    research_date: research ? researchDate : "",
    research_notes: research?.notes || "Pesquisa individual ainda não realizada.",
    competitors,
  };
});

const csvRows = [fields.join(","), ...records.map((record) => fields.map((field) => csv(record[field])).join(","))];
fs.mkdirSync(path.dirname(csvPath), { recursive: true });
fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
fs.writeFileSync(csvPath, `${csvRows.join("\n")}\n`, "utf8");
fs.writeFileSync(jsonPath, `${JSON.stringify({ generatedAt: researchDate, sourceCount: products.length, researchedCount: records.filter((record) => record.research_status !== "NOT_RESEARCHED").length, eligibleForPriceChange: records.filter((record) => record.approval_status === "APPROVED").length, methodology: notes.method, products: records }, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ ok: records.length === 50, products: records.length, individuallyResearched: records.filter((record) => record.research_status !== "NOT_RESEARCHED").length, notResearched: records.filter((record) => record.research_status === "NOT_RESEARCHED").length, eligibleForPriceChange: records.filter((record) => record.approval_status === "APPROVED").length, csvPath, jsonPath }));
