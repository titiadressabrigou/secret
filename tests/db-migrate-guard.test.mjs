import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const wrapper = fileURLToPath(new URL("../scripts/db-migrate.mjs", import.meta.url));

function run(args, env = {}) {
  return spawnSync(process.execPath, [wrapper, ...args], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, DATABASE_URL: "", DIRECT_URL: "", MDH_ALLOW_LOCAL_MIGRATIONS: "", ...env },
  });
}

test("não executa migração quando não há ação explícita", () => {
  const result = run([]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Nenhuma operação de migração é executada por padrão/);
});

test("recusa endereço remoto mesmo com a flag de migração local", () => {
  const result = run(["dev", "--name", "local_test"], {
    DATABASE_URL: "postgresql://db.example.test:5432/store",
    MDH_ALLOW_LOCAL_MIGRATIONS: "1",
  });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /URLs remotas nunca são aceitas/);
});

test("recusa migração local sem autorização explícita", () => {
  const result = run(["dev", "--name", "local_test"], {
    DATABASE_URL: "postgresql://127.0.0.1:5432/store",
  });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Migração bloqueada/);
});

test("status sem banco configurado para antes de chamar o Prisma", () => {
  const result = run(["status"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /DATABASE_URL não configurada/);
});
