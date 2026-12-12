import fs from "node:fs";
import path from "node:path";

function readArg(name, fallback = "") {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] || fallback : fallback;
}

const baseUrl = readArg("--base-url", process.env.MDH_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const expectedSha = readArg("--expected-sha", "");
const output = readArg("--output", "");
const routes = [
  "/",
  "/catalogo",
  "/busca?q=suporte",
  "/catalogo/real-001-grinder-3-partes-premium",
  "/carrinho",
  "/checkout",
  "/login",
  "/rastrear",
];

async function getJson(pathname) {
  const response = await fetch(`${baseUrl}${pathname}`, { redirect: "manual" });
  let body = null;
  try {
    body = await response.json();
  } catch {}
  return { status: response.status, body };
}

async function checkRoute(pathname) {
  const response = await fetch(`${baseUrl}${pathname}`, { redirect: "manual" });
  return { route: pathname, status: response.status, ok: response.status >= 200 && response.status < 400 };
}

const release = await getJson("/api/release");
const health = await getJson("/api/catalog/health");
const routeChecks = [];
for (const route of routes) routeChecks.push(await checkRoute(route));

const checks = {
  releaseEndpoint: release.status === 200,
  expectedSha: !expectedSha || release.body?.release === expectedSha,
  healthEndpoint: health.status === 200 && health.body?.ok === true,
  publicRoutes: routeChecks.every((check) => check.ok),
};
const result = {
  checkedAt: new Date().toISOString(),
  baseUrl,
  expectedSha: expectedSha || null,
  observedSha: release.body?.release || null,
  release,
  health,
  routeChecks,
  checks,
  ok: Object.values(checks).every(Boolean),
};

if (output) {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`, "utf8");
}

console.log(JSON.stringify({ ok: result.ok, baseUrl, observedSha: result.observedSha, routeFailures: routeChecks.filter((check) => !check.ok).length }));
process.exit(result.ok ? 0 : 1);
