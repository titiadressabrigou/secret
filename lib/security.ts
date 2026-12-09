type RateWindow = { count: number; expiresAt: number };
const hits = new Map<string, RateWindow>();

export function checkRateLimit(key: string, limit = 15, windowMs = 60_000) {
  const now = Date.now();
  const current = hits.get(key);
  if (!current || current.expiresAt < now) {
    hits.set(key, { count: 1, expiresAt: now + windowMs });
    return { ok: true, remaining: Math.max(0, limit - 1), retryAfter: 0 };
  }
  if (current.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((current.expiresAt - now) / 1000)),
    };
  }
  current.count += 1;
  hits.set(key, current);
  return { ok: true, remaining: Math.max(0, limit - current.count), retryAfter: 0 };
}

export function getClientIp(headers: Headers) {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm"]);
const MODEL_EXTENSIONS = new Set(["stl", "obj", "3mf", "step", "stp", "iges", "igs"]);
const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm"]);
const MODEL_MIME_TYPES = new Set([
  "model/stl",
  "model/obj",
  "model/3mf",
  "application/vnd.ms-package.3dmanufacturing-3dmodel+xml",
  "application/zip",
  "text/plain",
]);
const MAX_3MF_ENTRIES = 2_000;
const MAX_3MF_UNCOMPRESSED_BYTES = 250 * 1024 * 1024;
const MAX_3MF_COMPRESSION_RATIO = 1_000;

export function sanitizeUploadFileName(name: string) {
  const fallback = "arquivo";
  const clean = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

  return clean || fallback;
}

function getExtension(name: string) {
  const clean = sanitizeUploadFileName(name).toLowerCase();
  const parts = clean.split(".");
  return parts.length > 1 ? parts.pop() || "" : "";
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((value, index) => bytes[index] === value);
}

function includesAscii(bytes: Uint8Array, expected: string, offset = 0) {
  const sample = new TextDecoder("ascii", { fatal: false }).decode(bytes.slice(offset, offset + expected.length));
  return sample === expected;
}

async function readFileHeader(file: File, bytes = 32) {
  const buffer = await file.slice(0, bytes).arrayBuffer();
  return new Uint8Array(buffer);
}

function isAllowedImageSignature(extension: string, header: Uint8Array) {
  if (extension === "png") return startsWith(header, [0x89, 0x50, 0x4e, 0x47]);
  if (extension === "jpg" || extension === "jpeg") return startsWith(header, [0xff, 0xd8, 0xff]);
  if (extension === "webp") return includesAscii(header, "RIFF", 0) && includesAscii(header, "WEBP", 8);
  return false;
}

function isAllowedModelSignature(extension: string, header: Uint8Array, fileSize: number) {
  const text = new TextDecoder("ascii", { fatal: false }).decode(header).trimStart().toLowerCase();

  if (extension === "3mf") return startsWith(header, [0x50, 0x4b, 0x03, 0x04]);
  if (extension === "stl") {
    const asciiStl = text.startsWith("solid") && text.includes("facet");
    const triangleCount = header.length >= 84 ? new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(80, true) : 0;
    const binaryStl = triangleCount > 0 && triangleCount <= 2_000_000 && 84 + triangleCount * 50 === fileSize;
    return asciiStl || binaryStl;
  }
  if (extension === "obj") return text.startsWith("#") || text.startsWith("o ") || text.startsWith("v ") || text.startsWith("mtllib");
  if (extension === "step" || extension === "stp") return text.includes("iso-10303") || text.includes("header");
  if (extension === "iges" || extension === "igs") return text.includes("s") || text.includes("iges");
  return false;
}

function isAllowedVideoSignature(extension: string, header: Uint8Array) {
  if (extension === "webm") return startsWith(header, [0x1a, 0x45, 0xdf, 0xa3]);
  if (extension === "mp4") return includesAscii(header, "ftyp", 4);
  return false;
}

function readUInt16(bytes: Uint8Array, offset: number) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(offset, true);
}

function readUInt32(bytes: Uint8Array, offset: number) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, true);
}

function isSafeArchivePath(value: string) {
  const normalized = value.replaceAll("\\", "/");
  return Boolean(normalized) && !normalized.includes("\0") && !normalized.startsWith("/") && !normalized.split("/").includes(".." );
}

async function validate3mfArchive(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const minimumEndOfCentralDirectorySize = 22;
  const searchStart = Math.max(0, bytes.length - 65_557);
  let endOfCentralDirectory = -1;

  for (let offset = bytes.length - minimumEndOfCentralDirectorySize; offset >= searchStart; offset -= 1) {
    if (
      offset >= 0 &&
      readUInt32(bytes, offset) === 0x06054b50
    ) {
      endOfCentralDirectory = offset;
      break;
    }
  }

  if (endOfCentralDirectory < 0) {
    return { ok: false as const, reason: "3mf-eocd", message: "O 3MF não contém uma tabela ZIP válida." };
  }

  const entryCount = readUInt16(bytes, endOfCentralDirectory + 10);
  const centralDirectorySize = readUInt32(bytes, endOfCentralDirectory + 12);
  const centralDirectoryOffset = readUInt32(bytes, endOfCentralDirectory + 16);

  if (entryCount === 0 || entryCount > MAX_3MF_ENTRIES) {
    return { ok: false as const, reason: "3mf-entries", message: "O 3MF contém uma quantidade de entradas fora do limite." };
  }

  if (
    centralDirectoryOffset + centralDirectorySize > bytes.length ||
    centralDirectoryOffset < 0 ||
    centralDirectorySize < 46
  ) {
    return { ok: false as const, reason: "3mf-central-directory", message: "A tabela interna do 3MF está fora dos limites." };
  }

  let cursor = centralDirectoryOffset;
  let totalUncompressedBytes = 0;
  let hasContentTypes = false;
  let hasModel = false;

  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > bytes.length || readUInt32(bytes, cursor) !== 0x02014b50) {
      return { ok: false as const, reason: "3mf-central-entry", message: "Entrada ZIP do 3MF inválida." };
    }

    const compressionMethod = readUInt16(bytes, cursor + 10);
    const compressedSize = readUInt32(bytes, cursor + 20);
    const uncompressedSize = readUInt32(bytes, cursor + 24);
    const fileNameLength = readUInt16(bytes, cursor + 28);
    const extraLength = readUInt16(bytes, cursor + 30);
    const commentLength = readUInt16(bytes, cursor + 32);
    const nameStart = cursor + 46;
    const nameEnd = nameStart + fileNameLength;

    if (nameEnd + extraLength + commentLength > bytes.length) {
      return { ok: false as const, reason: "3mf-entry-bounds", message: "Entrada ZIP do 3MF fora dos limites." };
    }

    const name = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(nameStart, nameEnd));
    if (!isSafeArchivePath(name)) {
      return { ok: false as const, reason: "3mf-path", message: "O 3MF contém um caminho interno inseguro." };
    }

    if (compressionMethod !== 0 && compressionMethod !== 8) {
      return { ok: false as const, reason: "3mf-compression", message: "O método de compressão do 3MF não é suportado." };
    }

    if (compressedSize > 0 && uncompressedSize / compressedSize > MAX_3MF_COMPRESSION_RATIO) {
      return { ok: false as const, reason: "3mf-ratio", message: "O 3MF excede o limite de expansão permitido." };
    }

    totalUncompressedBytes += uncompressedSize;
    if (totalUncompressedBytes > MAX_3MF_UNCOMPRESSED_BYTES) {
      return { ok: false as const, reason: "3mf-uncompressed-size", message: "O conteúdo descompactado do 3MF excede o limite." };
    }

    const normalizedName = name.toLowerCase();
    hasContentTypes ||= normalizedName === "[content_types].xml";
    hasModel ||= normalizedName.startsWith("3d/") && normalizedName.endsWith(".model");
    cursor = nameEnd + extraLength + commentLength;
  }

  if (cursor > centralDirectoryOffset + centralDirectorySize || !hasContentTypes || !hasModel) {
    return { ok: false as const, reason: "3mf-structure", message: "O 3MF não contém os arquivos estruturais esperados." };
  }

  return { ok: true as const };
}

export async function validateUploadFile(
  file: File,
  profile: "image" | "model" | "video",
  options: { maxBytes: number }
) {
  const safeName = sanitizeUploadFileName(file.name);
  const extension = getExtension(safeName);
  const allowedExtensions = profile === "image" ? IMAGE_EXTENSIONS : profile === "video" ? VIDEO_EXTENSIONS : MODEL_EXTENSIONS;
  const allowedMimeTypes = profile === "image" ? IMAGE_MIME_TYPES : profile === "video" ? VIDEO_MIME_TYPES : MODEL_MIME_TYPES;

  if (!allowedExtensions.has(extension)) {
    return { ok: false as const, safeName, reason: "extension", message: "Tipo de arquivo não suportado." };
  }

  if (file.size <= 0 || file.size > options.maxBytes) {
    return { ok: false as const, safeName, reason: "size", message: "Arquivo fora do limite permitido." };
  }

  if (!allowedMimeTypes.has(file.type)) {
    return { ok: false as const, safeName, reason: "mime", message: "Tipo informado pelo navegador não confere com o permitido." };
  }

  const header = await readFileHeader(file, profile === "model" ? 4_096 : 32);
  const signatureOk =
    profile === "image"
      ? isAllowedImageSignature(extension, header)
      : profile === "video"
        ? isAllowedVideoSignature(extension, header)
        : isAllowedModelSignature(extension, header, file.size);

  if (!signatureOk) {
    return { ok: false as const, safeName, reason: "signature", message: "A assinatura do arquivo não parece corresponder ao tipo enviado." };
  }

  if (profile === "model" && extension === "3mf") {
    const archiveValidation = await validate3mfArchive(file);
    if (!archiveValidation.ok) {
      return {
        ok: false as const,
        safeName,
        reason: archiveValidation.reason,
        message: archiveValidation.message,
      };
    }
  }

  return {
    ok: true as const,
    safeName,
    extension,
    size: file.size,
    contentType: file.type || "application/octet-stream",
  };
}

/**
 * Sanitize user-provided text input to prevent XSS and injection.
 * Strips HTML tags and normalizes whitespace.
 */
export function sanitizeTextInput(input: string, maxLength = 500): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[<>"'&]/g, (ch) => {
      switch (ch) {
        case "<": return "&lt;";
        case ">": return "&gt;";
        case '"': return "&quot;";
        case "'": return "&#39;";
        case "&": return "&amp;";
        default: return ch;
      }
    })
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Validate that an email address has a basic valid format.
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 320;
}

/**
 * Generate a timing-safe comparison of two strings.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Escape special HTML characters to prevent XSS/HTML injection
 * in dynamically generated HTML (e.g., email templates).
 */
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return text.replace(/[&<>"']/g, (ch) => map[ch] || ch);
}
