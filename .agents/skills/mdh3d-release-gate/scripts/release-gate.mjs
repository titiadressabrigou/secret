import fs from "node:fs";

function arg(name, fallback = "") {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] || fallback : fallback;
}

const manifestPath = arg("--manifest");
const expectedSha = arg("--expected-sha");
if (!manifestPath || !expectedSha) {
  console.error("Uso: release-gate.mjs --manifest <arquivo> --expected-sha <sha>");
  process.exit(2);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const observedSha = manifest.observedSha || manifest.publicSha || manifest.release?.release || "";
const checks = {
  statusReady: manifest.status === "READY" || manifest.vercel?.status === "READY",
  shaParity: observedSha === expectedSha,
  zeroRouteFailures: Number(manifest.routeFailures ?? manifest.smoke?.routeFailures ?? 0) === 0,
  smokePassed: manifest.smokePassed === true || manifest.smoke?.passed === true,
  noP0Blocker: Array.isArray(manifest.blockers) ? !manifest.blockers.some((blocker) => blocker.priority === "P0" && blocker.resolved !== true) : true,
};
const result = { checkedAt: new Date().toISOString(), expectedSha, observedSha, checks, ok: Object.values(checks).every(Boolean) };
console.log(JSON.stringify(result));
process.exit(result.ok ? 0 : 1);
