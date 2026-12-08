export type ProjectStatus = "DRAFT" | "VALIDATING" | "REVIEW" | "READY" | "PUBLISHED" | "ARCHIVED" | "ERROR";
export type ProjectLicenseStatus = "UNKNOWN" | "REVIEW_REQUIRED" | "VERIFIED" | "RESTRICTED" | "EXPIRED";

export type ProjectPublicationInput = {
  licenseStatus: ProjectLicenseStatus;
  commercialPhysicalUse: boolean;
  commercialDigitalUse: boolean;
  imageUseApproved: boolean;
  hasPrimaryMedia: boolean;
  hasProductionCost: boolean;
  hasDescription: boolean;
  hasManufacturingValidation: boolean;
  isDigitalProduct?: boolean;
};

export type ProjectPublicationDecision = {
  publishable: boolean;
  reasons: string[];
};

const transitions: Record<ProjectStatus, ProjectStatus[]> = {
  DRAFT: ["VALIDATING", "ARCHIVED"],
  VALIDATING: ["REVIEW", "READY", "ERROR", "ARCHIVED"],
  REVIEW: ["VALIDATING", "READY", "ERROR", "ARCHIVED"],
  READY: ["PUBLISHED", "REVIEW", "ARCHIVED"],
  PUBLISHED: ["ARCHIVED", "REVIEW"],
  ARCHIVED: ["DRAFT"],
  ERROR: ["DRAFT", "VALIDATING", "ARCHIVED"],
};

export function canTransitionProjectStatus(from: ProjectStatus, to: ProjectStatus) {
  return from === to || transitions[from].includes(to);
}

export function getProjectPublicationDecision(input: ProjectPublicationInput): ProjectPublicationDecision {
  const reasons: string[] = [];
  const digital = Boolean(input.isDigitalProduct);

  if (input.licenseStatus !== "VERIFIED") reasons.push("licença não verificada");
  if (!input.commercialPhysicalUse) reasons.push("uso comercial físico não autorizado");
  if (digital && !input.commercialDigitalUse) reasons.push("redistribuição digital não autorizada");
  if (!input.imageUseApproved) reasons.push("uso das imagens não autorizado");
  if (!input.hasPrimaryMedia) reasons.push("mídia principal ausente");
  if (!input.hasProductionCost) reasons.push("custo de produção ausente");
  if (!input.hasDescription) reasons.push("descrição pública ausente");
  if (!input.hasManufacturingValidation) reasons.push("validação de fabricação ausente");

  return { publishable: reasons.length === 0, reasons };
}

export function normalizeProjectLicenseStatus(value: unknown): ProjectLicenseStatus {
  const normalized = String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[ -]+/g, "_");

  if (normalized === "VERIFIED" || normalized === "COMERCIAL_VERIFICADA") return "VERIFIED";
  if (normalized === "RESTRICTED" || normalized === "RESTRITA") return "RESTRICTED";
  if (normalized === "EXPIRED" || normalized === "EXPIRADA") return "EXPIRED";
  if (normalized === "REVIEW_REQUIRED" || normalized === "REVIEW" || normalized === "REVISAR") return "REVIEW_REQUIRED";
  return "UNKNOWN";
}
