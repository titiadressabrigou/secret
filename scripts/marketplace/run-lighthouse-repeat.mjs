#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const count = Number(process.env.MARKETPLACE_REPEAT_COUNT || 5);
const baseUrl = (process.env.MARKETPLACE_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const base = new URL(baseUrl);
const allowedHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const label = (process.env.MARKETPLACE_BENCHMARK_LABEL || `local-${base.port || "80"}`).replace(/[^a-zA-Z0-9_-]/g, "-");

if (!Number.isInteger(count) || count < 5 || count > 10) {
  throw new Error("MARKETPLACE_REPEAT_COUNT must be an integer from 5 through 10.");
}
if (base.protocol !== "http:" || !allowedHosts.has(base.hostname)) {
  throw new Error("Repeated Lighthouse runs are restricted to a local loopback URL.");
}

const reportPath = path.join(root, "reports", "marketplace-lighthouse-summary.json");
const runScript = path.join(root, "scripts", "marketplace", "run-lighthouse.mjs");
const outputDir = path.join(root, "reports", "mdh44", "lighthouse-repeats", label);
mkdirSync(outputDir, { recursive: true });

function median(values) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const runs = [];
for (let index = 1; index <= count; index += 1) {
  console.log(`Lighthouse run ${index}/${count}: ${baseUrl}`);
  const result = spawnSync(process.execPath, [runScript], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, MARKETPLACE_BASE_URL: baseUrl },
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) throw new Error(`Lighthouse run ${index} exited ${result.status ?? "without status"}.`);

  const report = JSON.parse(readFileSync(reportPath, "utf8"));
  const runDir = path.join(outputDir, `run-${String(index).padStart(2, "0")}`);
  mkdirSync(runDir, { recursive: true });
  const pages = report.pages.map((page) => {
    if (!page.ok) throw new Error(`Lighthouse failed on ${page.key}: ${page.warning || page.error || "unknown failure"}`);
    const rawPath = path.resolve(root, page.reportPath);
    const raw = JSON.parse(readFileSync(rawPath, "utf8"));
    const finalUrl = new URL(raw.finalUrl);
    if (finalUrl.hostname !== base.hostname || finalUrl.port !== base.port) {
      throw new Error(`Refusing non-local Lighthouse result for ${page.key}: ${raw.finalUrl}`);
    }
    copyFileSync(rawPath, path.join(runDir, `${page.key}.json`));
    return {
      key: page.key,
      finalUrl: raw.finalUrl,
      performance: page.categories.performance,
      accessibility: page.categories.accessibility,
      bestPractices: page.categories.bestPractices,
      seo: page.categories.seo,
      lcpMs: page.audits?.lcp?.numericValue ?? null,
      cls: page.audits?.cls?.numericValue ?? null,
      tbtMs: page.audits?.tbt?.numericValue ?? null,
    };
  });
  writeFileSync(path.join(runDir, "summary.json"), `${JSON.stringify({ generatedAt: report.generatedAt, pages }, null, 2)}\n`);
  runs.push({ index, generatedAt: report.generatedAt, pages });
}

const routeKeys = runs[0].pages.map((page) => page.key);
const metricsByRoute = Object.fromEntries(routeKeys.map((key) => {
  const routeRuns = runs.map((run) => run.pages.find((page) => page.key === key));
  const metricNames = ["performance", "accessibility", "bestPractices", "seo", "lcpMs", "cls", "tbtMs"];
  const metrics = Object.fromEntries(metricNames.map((name) => {
    const values = routeRuns.map((page) => page[name]).filter((value) => Number.isFinite(value));
    return [name, values.length ? { median: median(values), min: Math.min(...values), max: Math.max(...values), samples: values.length } : null];
  }));
  return [key, metrics];
}));

const summary = { generatedAt: new Date().toISOString(), baseUrl, runCount: runs.length, localOnly: true, runs, metricsByRoute };
writeFileSync(path.join(outputDir, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
const markdown = [
  "# MDH3D — Lighthouse repetido (laboratório)",
  "",
  `- Gerado: ${summary.generatedAt}`,
  `- URL local: ${baseUrl}`,
  `- Rodadas: ${runs.length}`,
  "- Cada resultado foi validado contra o host/porta local; dados de campo (CrUX) não são medidos aqui.",
  "",
  "| Rota | Performance mediana | A11y mediana | SEO mediana | LCP mediano | LCP mín–máx | CLS mediano | TBT mediano |",
  "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ...routeKeys.map((key) => {
    const metrics = metricsByRoute[key];
    const val = (name, digits = 0) => metrics[name] ? Number(metrics[name].median.toFixed(digits)) : "n/d";
    const range = metrics.lcpMs ? `${Math.round(metrics.lcpMs.min)}–${Math.round(metrics.lcpMs.max)} ms` : "n/d";
    return `| ${key} | ${val("performance")} | ${val("accessibility")} | ${val("seo")} | ${val("lcpMs")} ms | ${range} | ${val("cls", 3)} | ${val("tbtMs")} ms |`;
  }),
  "",
  "Relatórios Lighthouse completos por rodada: `reports/mdh44/lighthouse-repeats/run-*/`.",
];
writeFileSync(path.join(outputDir, "summary.md"), `${markdown.join("\n")}\n`);
console.log(`Repeat summary: ${path.join(outputDir, "summary.md")}`);
