#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const baseUrl = (process.env.MDH_CAPTURE_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const label = (process.env.MDH_CAPTURE_LABEL || "candidate").replace(/[^a-zA-Z0-9_-]/g, "-");
const base = new URL(baseUrl);
if (base.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) {
  throw new Error("Captures are restricted to a local loopback URL.");
}

const viewports = [
  { key: "1920x1080", width: 1920, height: 1080 },
  { key: "1440x900", width: 1440, height: 900 },
  { key: "768x1024", width: 768, height: 1024 },
  { key: "390x844", width: 390, height: 844 },
  { key: "360x800", width: 360, height: 800 },
];
const routes = [
  { key: "home", path: "/" },
  { key: "catalog", path: "/catalogo" },
  { key: "search", path: "/busca?q=suporte" },
  { key: "collection", path: "/setup-gamer" },
  { key: "product", path: "/catalogo/mdh-016-chaveiro-3d-personalizado-com-nome-ou-logo" },
  { key: "cart", path: "/carrinho" },
  { key: "checkout", path: "/checkout" },
  { key: "support", path: "/atendimento" },
];
const outputDir = path.join(root, "reports", "mdh44", "visual", label);
mkdirSync(outputDir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];

try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: "reduce" });
    for (const route of routes) {
      const page = await context.newPage();
      const url = `${baseUrl}${route.path}`;
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForTimeout(350);
      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let offset = 0; offset < pageHeight; offset += Math.max(500, Math.floor(viewport.height * 0.8))) {
        await page.evaluate((top) => window.scrollTo(0, top), offset);
        await page.waitForTimeout(120);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      await page.waitForFunction(
        () => [...document.images].filter((image) => image.loading !== "lazy" || image.getBoundingClientRect().top < window.innerHeight * 1.5).every((image) => image.complete),
        { timeout: 10000 },
      ).catch(() => {});
      const finalUrl = new URL(page.url());
      if (finalUrl.hostname !== base.hostname || finalUrl.port !== base.port) {
        throw new Error(`Unexpected non-local navigation: ${url} -> ${page.url()}`);
      }
      const fileName = `${route.key}-${viewport.key}.png`;
      const screenshotPath = path.join(outputDir, fileName);
      const viewportScreenshotPath = path.join(outputDir, `${route.key}-${viewport.key}-viewport.png`);
      await page.screenshot({ path: viewportScreenshotPath, fullPage: false, animations: "disabled" });
      await page.screenshot({ path: screenshotPath, fullPage: true, animations: "disabled" });
      const imageAudit = await page.locator("img").evaluateAll((images) => ({
        total: images.length,
        broken: images.filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.currentSrc || image.src),
        pending: images.filter((image) => !image.complete).map((image) => image.currentSrc || image.src),
      }));
      results.push({ route: route.key, path: route.path, viewport: viewport.key, status: response?.status() ?? null, finalUrl: page.url(), screenshot: path.relative(root, screenshotPath).replaceAll("\\", "/"), viewportScreenshot: path.relative(root, viewportScreenshotPath).replaceAll("\\", "/"), imageAudit });
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
}

const manifest = { generatedAt: new Date().toISOString(), label, baseUrl, routeCount: routes.length, viewportCount: viewports.length, screenshots: results };
writeFileSync(path.join(outputDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ label, baseUrl, count: results.length, non200: results.filter((item) => item.status !== 200), manifest: path.join(outputDir, "manifest.json") }, null, 2));
