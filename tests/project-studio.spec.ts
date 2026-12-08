import { expect, test } from "@playwright/test";
import {
  canTransitionProjectStatus,
  getProjectPublicationDecision,
} from "../src/lib/project-studio/contracts";
import { buildProjectImportPreview } from "../src/lib/project-studio/import";

test("blocks project publication until license, media, cost and manufacturing are verified", () => {
  const decision = getProjectPublicationDecision({
    licenseStatus: "REVIEW_REQUIRED",
    commercialPhysicalUse: true,
    commercialDigitalUse: false,
    imageUseApproved: true,
    hasPrimaryMedia: true,
    hasProductionCost: false,
    hasDescription: true,
    hasManufacturingValidation: false,
  });

  expect(decision.publishable).toBe(false);
  expect(decision.reasons).toEqual(["licença não verificada", "custo de produção ausente", "validação de fabricação ausente"]);
});

test("allows only explicit project status transitions", () => {
  expect(canTransitionProjectStatus("DRAFT", "VALIDATING")).toBe(true);
  expect(canTransitionProjectStatus("DRAFT", "PUBLISHED")).toBe(false);
  expect(canTransitionProjectStatus("READY", "PUBLISHED")).toBe(true);
});

test("previews CSV rows, exact BRL cents, duplicates and license review", () => {
  const preview = buildProjectImportPreview([
    "SKU,Título,Preço Pix,Licença,URL origem",
    'ABC-1,Suporte celular,"R$ 94,90",verified,https://example.com/a',
    "ABC-1,Duplicado,100,verified,https://example.com/b",
    'DEF-2,Projeto sem licença,"14,90",review,https://example.com/c',
  ].join("\n"));

  expect(preview.rows[0]).toMatchObject({ sku: "ABC-1", pricePixCents: 9_490, status: "REJECTED" });
  expect(preview.rows[1]?.errors).toContain("SKU duplicado no arquivo");
  expect(preview.rows[2]).toMatchObject({ sku: "DEF-2", pricePixCents: 1_490, status: "REVIEW" });
  expect(preview.acceptedRows).toBe(0);
  expect(preview.reviewRows).toBe(1);
  expect(preview.rejectedRows).toBe(2);
});
