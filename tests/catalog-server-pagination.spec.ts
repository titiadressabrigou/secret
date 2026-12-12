import { expect, test } from "@playwright/test";

test("catálogo pagina no servidor sem baixar o JSON completo", async ({ page }) => {
  const productIds: string[][] = [];
  const catalogJsonRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("catalog-data.json")) catalogJsonRequests.push(request.url());
  });

  await page.goto("/catalogo", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-catalog-load-state='ready']")).toBeVisible();
  await expect(page.locator("[data-catalog-results]")).toHaveAttribute("data-catalog-results", /\d+/);
  productIds.push(await page.locator("[data-product-card]").evaluateAll((cards) => cards.map((card) => card.getAttribute("data-product-card") || "")));
  expect(productIds[0]).toHaveLength(18);
  expect(catalogJsonRequests).toHaveLength(0);

  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator("[data-product-card]")).toHaveCount(18);
  productIds.push(await page.locator("[data-product-card]").evaluateAll((cards) => cards.map((card) => card.getAttribute("data-product-card") || "")));
  expect(productIds[1]).not.toEqual(productIds[0]);
  expect(productIds[1].some((id) => productIds[0].includes(id))).toBe(false);
  expect(catalogJsonRequests).toHaveLength(0);
});

test("visualização rápida mantém preço, dimensões e ações do produto", async ({ page }) => {
  await page.goto("/catalogo", { waitUntil: "domcontentloaded" });
  const quickView = page.getByRole("button", { name: /^Visualização rápida:/ }).first();
  await quickView.click();

  const dialog = page.locator(".experience-quick-view-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Material", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Dimensões", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Personalizar e ver produto" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Fechar visualização rápida" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.locator("a, button:not([disabled])").last()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Fechar visualização rápida" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(quickView).toBeFocused();
});

test("PDP não serializa custo, margem ou benchmark interno ao navegador", async ({ request }) => {
  const response = await request.get("/catalogo/mdh-013-suporte-de-mesa-para-headphone");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  for (const internalField of ["marketplaceSuggested", "baseCost", "estimatedUnitCost", "estimatedUnitProfit", "profitTargetPercent", "pricingNarrative", "marketBenchmark"]) {
    expect(html).not.toContain(internalField);
  }
  expect(html).not.toContain("Faixa observada no mercado");
});
