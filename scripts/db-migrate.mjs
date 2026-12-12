import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const env = { ...process.env };
const root = process.cwd();

for (const fileName of [".env.local", ".env", ".env.vercel.pull"]) {
  const filePath = path.join(root, fileName);
  if (!fs.existsSync(filePath)) continue;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(DATABASE_URL|DIRECT_URL)\s*=\s*(.*?)\s*$/);
    if (match && !env[match[1]]) env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
}

const [action, ...args] = process.argv.slice(2);
if (!action || !["status", "dev"].includes(action)) {
  console.error("Uso: npm run db:migrate -- status | dev --name <migration> (dev exige banco loopback e MDH_ALLOW_LOCAL_MIGRATIONS=1).\nNenhuma operação de migração é executada por padrão.");
  process.exit(2);
}

if (action === "dev") {
  const migrationNameIndex = args.indexOf("--name");
  const migrationName = migrationNameIndex >= 0 ? args[migrationNameIndex + 1] : "";
  let host = "";
  try {
    host = new URL(env.DATABASE_URL || "").hostname.toLowerCase();
  } catch {}
  const isLoopback = ["localhost", "127.0.0.1", "::1"].includes(host);
  if (env.MDH_ALLOW_LOCAL_MIGRATIONS !== "1" || !isLoopback || !migrationName || migrationName.startsWith("-") || args.length !== 2) {
    console.error("Migração bloqueada: exige MDH_ALLOW_LOCAL_MIGRATIONS=1, DATABASE_URL loopback e nome explícito. URLs remotas nunca são aceitas por este wrapper.");
    process.exit(2);
  }
  args.splice(0, args.length, "--name", migrationName);
}

const prismaWrapper = path.join(root, "scripts", "prisma-local-cli.mjs");
const prismaArgs = action === "status" ? ["migrate", "status"] : ["migrate", "dev", ...args];
const result = spawnSync(process.execPath, [prismaWrapper, ...prismaArgs], {
  cwd: root,
  env,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
