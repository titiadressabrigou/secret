import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const columns = [
  "product_id",
  "sku",
  "product_name",
  "category",
  "current_pix_cents",
  "research_status",
  "comparability",
  "evidence_count",
  "source_urls",
  "observed_prices_brl",
  "cost_cents",
  "floor_cents",
  "suggested_cents",
  "approval_status",
];

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function parseCsvLine(line) {
  const result = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && quoted && line[index + 1] === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      result.push(field);
      field = "";
    } else field += char;
  }
  result.push(field);
  return result;
}

function readArg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] || "" : "";
}

async function generate(output) {
  const runtime = await import(pathToFileURL(path.resolve("scripts/catalog/ts-runtime.mjs")).href);
  const require = runtime.createProjectRequire();
  const { catalog } = require("@/lib/catalog");
  const products = catalog.filter((product) => product?.id && product?.sku && product?.name).slice(0, 50);
  const lines = [columns.join(",")];
  for (const product of products) {
    lines.push([
      product.id,
      product.sku,
      product.name,
      product.category,
      Math.round(Number(product.pricePix || 0) * 100),
      "CLASSIFIED_PENDING_VERIFIED_COMPARABLES",
      "UNVERIFIED",
      0,
      "",
      "",
      "",
      "",
      "",
      "BLOCKED",
    ].map(csvEscape).join(","));
  }
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `${lines.join("\n")}\n`, "utf8");
  console.log(JSON.stringify({ ok: products.length === 50, rows: products.length, output }));
  process.exit(products.length === 50 ? 0 : 1);
}

function validate(input) {
  const raw = fs.readFileSync(input, "utf8").trim();
  const lines = raw ? raw.split(/\r?\n/) : [];
  const header = lines.shift() || "";
  const actualColumns = parseCsvLine(header);
  const missing = columns.filter((column) => !actualColumns.includes(column));
  const rows = lines.map((line) => Object.fromEntries(parseCsvLine(line).map((value, index) => [actualColumns[index], value])));
  const invalid = [];
  for (const row of rows) {
    const evidenceCount = Number(row.evidence_count || 0);
    const eligible = row.research_status === "ELIGIBLE" || row.approval_status === "APPROVED";
    const sources = row.source_urls ? row.source_urls.split("|").filter(Boolean).length : 0;
    if (eligible && (evidenceCount < 3 || sources < 3 || !row.cost_cents || !row.floor_cents || !row.suggested_cents || row.approval_status !== "APPROVED")) {
      invalid.push({ sku: row.sku, reason: "eligible_row_missing_three_sources_cost_floor_or_approval" });
    }
    if (row.approval_status === "PUBLISHED" && row.approval_status !== "APPROVED") invalid.push({ sku: row.sku, reason: "published_without_approval" });
  }
  const result = { ok: missing.length === 0 && invalid.length === 0 && rows.length > 0, input, rows: rows.length, missing, invalid, blocked: rows.filter((row) => row.approval_status === "BLOCKED").length };
  console.log(JSON.stringify(result));
  process.exit(result.ok ? 0 : 1);
}

const generatePath = readArg("--generate50");
const validatePath = readArg("--validate");
if (generatePath) await generate(generatePath);
else if (validatePath) validate(validatePath);
else {
  console.error("Uso: --generate50 <csv> ou --validate <csv>");
  process.exit(2);
}
