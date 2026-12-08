import { normalizeProjectLicenseStatus, type ProjectLicenseStatus } from "./contracts";

export type ProjectImportRow = {
  rowNumber: number;
  sku: string;
  title: string;
  pricePixCents: number | null;
  licenseStatus: ProjectLicenseStatus;
  sourceUrl: string;
  status: "READY" | "REVIEW" | "REJECTED";
  errors: string[];
};

export type ProjectImportPreview = {
  headers: string[];
  rows: ProjectImportRow[];
  acceptedRows: number;
  reviewRows: number;
  rejectedRows: number;
};

function normalizeHeader(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function parseMoneyCents(value: string) {
  const raw = value.trim().replace(/^r\$\s*/i, "").replace(/\s/g, "");
  if (!raw) return null;

  const normalized = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : raw.includes(".") && raw.split(".").at(-1)?.length === 3
      ? raw.replace(/\./g, "")
      : raw;
  const match = normalized.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return null;

  const whole = Number(match[1]);
  const decimals = (match[2] ?? "").padEnd(2, "0");
  const cents = Number(decimals);
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(cents)) return null;
  return whole * 100 + cents;
}

export function parseProjectCsv(csv: string, maxRows = 1_000) {
  if (csv.length > 2_000_000) throw new Error("CSV excede o limite de 2 MB.");
  const rows: string[][] = [];
  let current: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];
    const next = csv[index + 1];
    if (character === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      current.push(cell);
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      current.push(cell);
      if (current.some((value) => value.trim())) rows.push(current);
      current = [];
      cell = "";
      if (rows.length > maxRows + 1) throw new Error(`CSV excede o limite de ${maxRows} linhas.`);
    } else {
      cell += character;
    }
  }

  if (quoted) throw new Error("CSV contém aspas não fechadas.");
  if (cell || current.length) {
    current.push(cell);
    if (current.some((value) => value.trim())) rows.push(current);
  }
  if (rows.length < 2) throw new Error("CSV precisa de cabeçalho e pelo menos uma linha.");
  return rows;
}

export function buildProjectImportPreview(csv: string, maxRows = 1_000): ProjectImportPreview {
  const [headerRow, ...dataRows] = parseProjectCsv(csv, maxRows);
  const headers = headerRow.map(normalizeHeader);
  const indexes = new Map(headers.map((header, index) => [header, index]));
  const duplicateSkus = new Set<string>();
  const seenSkus = new Set<string>();
  const rows = dataRows.map((values, index): ProjectImportRow => {
    const value = (key: string) => values[indexes.get(key) ?? -1]?.trim() ?? "";
    const sku = value("sku").toUpperCase();
    const title = value("title") || value("titulo") || value("nome") || value("name");
    const pricePixCents = parseMoneyCents(value("price_pix") || value("preco_pix") || value("preco"));
    const licenseStatus = normalizeProjectLicenseStatus(value("license_status") || value("licenca"));
    const sourceUrl = value("source_url") || value("url_origem");
    const errors: string[] = [];

    if (!sku) errors.push("SKU ausente");
    if (!title) errors.push("título ausente");
    if (pricePixCents === null || pricePixCents <= 0) errors.push("preço Pix inválido");
    if (sku && seenSkus.has(sku)) duplicateSkus.add(sku);
    if (sku) seenSkus.add(sku);
    if (licenseStatus !== "VERIFIED") errors.push("licença exige revisão");

    const status = errors.some((error) => error === "SKU ausente" || error === "título ausente" || error === "preço Pix inválido")
      ? "REJECTED"
      : errors.length
        ? "REVIEW"
        : "READY";

    return { rowNumber: index + 2, sku, title, pricePixCents, licenseStatus, sourceUrl, status, errors };
  });

  for (const row of rows) {
    if (row.sku && duplicateSkus.has(row.sku)) {
      row.status = "REJECTED";
      row.errors.push("SKU duplicado no arquivo");
    }
  }

  return {
    headers,
    rows,
    acceptedRows: rows.filter((row) => row.status === "READY").length,
    reviewRows: rows.filter((row) => row.status === "REVIEW").length,
    rejectedRows: rows.filter((row) => row.status === "REJECTED").length,
  };
}
