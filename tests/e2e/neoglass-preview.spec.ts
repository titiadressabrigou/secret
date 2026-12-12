import { expect, test } from "@playwright/test";

const BASE_URL = process.env.SMOKE_BASE_URL || "http://localhost:3000";

test.describe("Preview NeoGlass Commerce OS 2026", () => {
  test("renderiza a prévia isolada com dados reais e WhatsApp oficial", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.removeItem("mdh3d:anime-pets:preferences:v1");
      window.localStorage.setItem("mdh_cookie_consent", "accepted");
    });
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    const response = await page.goto(`${BASE_URL}/preview/neoglass-2026`, { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);

    await expect(page.getByTestId("neoglass-header")).toContainText("Loja");
    await expect(page.getByText("MDH3D Commerce OS 2026")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Impressão 3D sob encomenda com visual de futuro/i })).toBeVisible();
    await expect(page.getByTestId("neoglass-search")).toBeVisible();
    await expect(page.getByTestId("neoglass-catalog-section")).toContainText("Pix");
    await expect(page.getByTestId("neoglass-drops")).toContainText("STLFLIX");
    await expect(page.getByTestId("neoglass-cinematic-product")).toContainText("Product detail simulation");
    await expect(page.getByTestId("neoglass-configurator")).toContainText("3D Lab Configurator");
    await expect(page.getByTestId("neoglass-admin-command")).toContainText("Métricas verificáveis");
    const petEngine = page.getByTestId("anime-pet-engine");
    await expect(petEngine).toBeVisible();
    const mochi = petEngine.getByRole("button", { name: /Mochi/ });
    await expect(mochi).toBeVisible();
    await mochi.click();
    await expect(mochi).toHaveClass(/anime-pet-state-click_reaction/);
    await petEngine.getByRole("button", { name: /Configurar mascotes/ }).click();
    await expect(page.getByRole("dialog", { name: /Preferências dos mascotes/ })).toBeVisible();
    await page.getByRole("button", { name: "Ocultar" }).click();
    await expect(petEngine).toBeHidden();
    await expect(page.getByRole("button", { name: /Mostrar mascotes/ })).toBeVisible();
    await page.getByRole("button", { name: /Mostrar mascotes/ }).click();
    await expect(page.getByTestId("anime-pet-engine")).toBeVisible();
    await expect(page.getByRole("tab", { name: /Neo Glass/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Editorial Industrial/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Anime Studio/ })).toBeVisible();
    await expect(page.getByTestId("neoglass-mobile-preview")).toContainText("Carrinho");
    await expect(page.getByTestId("neoglass-comparison")).toContainText("Antes/depois");

    const whatsappLink = page.locator('.neoglass-preview a[href^="https://wa.me/5521974137662"]').first();
    await expect(whatsappLink).toBeVisible();
    await expect(whatsappLink).toHaveAttribute("rel", /noopener/);

    const criticalErrors = consoleErrors.filter((entry) => !/favicon|Failed to load resource/i.test(entry));
    expect(criticalErrors).toEqual([]);
  });

  test("pausa o movimento, respeita movimento reduzido e retoma após voltar à aba", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.removeItem("mdh3d:anime-pets:preferences:v1");
      window.localStorage.setItem("mdh_cookie_consent", "accepted");
    });
    await page.goto(`${BASE_URL}/preview/neoglass-2026`, { waitUntil: "domcontentloaded" });
    const engine = page.getByTestId("anime-pet-engine");
    const pet = engine.locator(".anime-pet-button").first();
    const petArt = pet.locator(".anime-pet-art");
    const petBody = pet.locator(".anime-pet-art-body");

    await engine.getByRole("button", { name: /Configurar mascotes/ }).click();
    await page.getByRole("button", { name: "Pausar" }).click();
    await expect(engine).toHaveAttribute("data-paused", "true");
    await expect.poll(() => petBody.evaluate((element) => getComputedStyle(element).animationPlayState)).toBe("paused");
    await page.getByRole("button", { name: "Retomar" }).click();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await pet.evaluate((element) => element.classList.add("anime-pet-state-sleep"));
    await expect.poll(() => petArt.evaluate((element) => getComputedStyle(element).animationName)).toBe("none");

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      let visible = true;
      Object.defineProperty(document, "hidden", { configurable: true, get: () => !visible });
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visible ? "visible" : "hidden" });
      (window as Window & { setTestVisibility?: (next: boolean) => void }).setTestVisibility = (next) => {
        visible = next;
        document.dispatchEvent(new Event("visibilitychange"));
      };
    });
    const setVisibility = (visible: boolean) => page.evaluate((next) => {
      (window as Window & { setTestVisibility?: (value: boolean) => void }).setTestVisibility?.(next);
    }, visible);

    await setVisibility(false);
    await expect(engine).toHaveAttribute("data-page-visible", "false");
    const positionWhileHidden = await pet.getAttribute("style");
    await page.waitForTimeout(250);
    await expect(pet).toHaveAttribute("style", positionWhileHidden || "");
    await setVisibility(true);
    await expect(engine).toHaveAttribute("data-page-visible", "true");
    await expect.poll(() => pet.getAttribute("style")).not.toBe(positionWhileHidden);
  });
});
