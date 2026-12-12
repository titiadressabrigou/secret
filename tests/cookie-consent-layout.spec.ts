import { expect, test } from "@playwright/test";

test("cookie consent stays in document flow and never covers shopping content", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.removeItem("mdh_cookie_consent"));
  await page.goto("/catalogo");

  const notice = page.getByRole("region", { name: "Aviso de uso de cookies" });
  await expect(notice).toBeVisible();
  const noticeBottom = await notice.evaluate((element) => element.getBoundingClientRect().bottom);
  const contentTop = await page.locator("#main-content").evaluate((element) => element.getBoundingClientRect().top);
  expect(noticeBottom).toBeLessThanOrEqual(contentTop);
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(notice.getByRole("button", { name: "Aceitar cookies e continuar navegando" })).toBeVisible();
  }

  await notice.getByRole("button", { name: "Recusar cookies não essenciais" }).click();
  await expect(notice).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("mdh_cookie_consent"))).toBe("rejected");
});

test("saved consent is applied before the storefront becomes visible", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mdh_cookie_consent", "accepted"));
  await page.goto("/catalogo");

  await expect(page.getByRole("region", { name: "Aviso de uso de cookies" })).toBeHidden();
  await expect(page.locator("#main-content")).toBeVisible();
});
