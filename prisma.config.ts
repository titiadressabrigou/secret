import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "prisma/config";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
function unquoteEnvValue(value: string) {
  return value.trim().replace(/^['"]|['"]$/g, "");
}

function loadEnvFile(fileName: string) {
  const filePath = path.join(projectRoot, fileName);
  if (!fs.existsSync(filePath)) return;

  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (!match) continue;

    const [, key, rawValue] = match;
    if (!process.env[key]) {
      process.env[key] = unquoteEnvValue(rawValue);
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const configuredDatabaseUrl = process.env.DATABASE_URL?.trim();
const configuredDirectUrl = process.env.DIRECT_URL?.trim();
const offlineSchemaUrl = "postgresql://offline.invalid:5432/offline?schema=public";

export default defineConfig({
  schema: "prisma/schema.prisma",
  engine: "classic",
  datasource: {
    url: configuredDatabaseUrl || offlineSchemaUrl,
    directUrl: configuredDirectUrl || offlineSchemaUrl,
  },
});
