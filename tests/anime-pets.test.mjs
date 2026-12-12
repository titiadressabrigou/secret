import assert from "node:assert/strict";
import test from "node:test";
import { createProjectRequire } from "../scripts/catalog/ts-runtime.mjs";

const require = createProjectRequire();
const contracts = require("@/src/lib/anime-pets/contracts");
const machine = require("@/src/lib/anime-pets/state-machine");

test("pets preservam limite de três no desktop e um no toque", () => {
  assert.equal(contracts.resolveAnimePetCount(false, { maxDesktop: 3, maxMobile: 1 }), 3);
  assert.equal(contracts.resolveAnimePetCount(false, { maxDesktop: 12, maxMobile: 1 }), 3);
  assert.equal(contracts.resolveAnimePetCount(true, { maxDesktop: 3, maxMobile: 1 }), 1);
});

test("preferências locais são normalizadas sem ids desconhecidos", () => {
  const preferences = contracts.normalizeAnimePetPreferences({ selectedPetIds: ["kira", "unknown", "kira"], size: 999, speed: 0.1 });
  assert.deepEqual(preferences.selectedPetIds, ["kira"]);
  assert.equal(preferences.size, 92);
  assert.equal(preferences.speed, 0.6);
});

test("runtime ativa por feature flag e continua desligável pelo painel", () => {
  assert.equal(contracts.DEFAULT_ANIME_PET_ADMIN_SETTINGS.enabled, false);
  assert.equal(contracts.DEFAULT_ANIME_PET_RUNTIME_SETTINGS.enabled, true);
  assert.equal(contracts.normalizeAnimePetAdminSettings({ ...contracts.DEFAULT_ANIME_PET_RUNTIME_SETTINGS, enabled: false }).enabled, false);
});

test("checkout e formulários críticos sempre escondem os pets", () => {
  assert.equal(contracts.isAnimePetCriticalPath("/checkout"), true);
  assert.equal(contracts.isAnimePetCriticalPath("/catalogo"), false);
  assert.equal(contracts.isAnimePetRouteAllowed("/catalogo/item", ["/catalogo/*"]), true);
  assert.equal(contracts.isAnimePetRouteAllowed("/checkout", ["/checkout", "/catalogo/*"]), false);
});

test("máquina de estados cobre interação, arraste, reação e ocultação", () => {
  assert.equal(machine.nextAnimePetState("IDLE", "CLICK"), "CLICK_REACTION");
  assert.equal(machine.nextAnimePetState("IDLE", "DOUBLE_CLICK"), "SPECIAL_ACTION");
  assert.equal(machine.nextAnimePetState("IDLE", "DRAG_START"), "DRAG");
  assert.equal(machine.nextAnimePetState("DRAG", "DRAG_END"), "LAND");
  assert.equal(machine.nextAnimePetState("IDLE", "INTERACTION"), "INTERACT");
  assert.equal(machine.nextAnimePetState("IDLE", "HIDE"), "HIDDEN");
  assert.equal(machine.nextAnimePetState("JUMP", "TICK"), "FALL");
  assert.equal(machine.nextAnimePetState("FALL", "TICK"), "LAND");
  assert.equal(machine.nextAnimePetState("SLEEP", "TICK"), "IDLE");
  assert.equal(machine.getAnimePetStateDuration("CELEBRATE"), 1100);
});

test("somente ativos aprovados e com direitos válidos podem ser publicados", () => {
  assert.equal(contracts.isPublishableAnimePetAsset({ status: "APPROVED", rightsStatus: "ORIGINAL_MDH" }), true);
  assert.equal(contracts.isPublishableAnimePetAsset({ status: "APPROVED", rightsStatus: "VERIFIED" }), true);
  assert.equal(contracts.isPublishableAnimePetAsset({ status: "APPROVED", rightsStatus: "PENDING_REVIEW" }), false);
  assert.equal(contracts.isPublishableAnimePetAsset({ status: "DRAFT", rightsStatus: "VERIFIED" }), false);
});
