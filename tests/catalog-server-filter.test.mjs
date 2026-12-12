import assert from "node:assert/strict";
import test from "node:test";
import { createProjectRequire } from "../scripts/catalog/ts-runtime.mjs";

const require = createProjectRequire();
const { filterCatalogForParams } = require("@/lib/catalog-server-filter");

const product = (overrides = {}) => ({
  id: "product-1",
  slug: "product-1",
  sku: "SKU-1",
  name: "Suporte de celular",
  category: "Setup & Organização",
  subcategory: "Suportes",
  primaryCategory: "Setup & Organização",
  objectType: "suporte",
  theme: "Casa",
  collection: "Casa",
  colors: ["preto"],
  grams: 100,
  hours: 2,
  complexity: 1,
  featured: false,
  description: "Suporte de celular para mesa",
  tags: ["celular", "mesa"],
  buyingIntents: ["home"],
  printTime: "2h",
  plaWeight: "100g",
  dimensions: "100x50x40mm",
  images: ["/images/product-1.webp"],
  image: "/images/product-1.webp",
  imageAlt: "Suporte de celular",
  pricePix: 29.9,
  priceCard: 31.9,
  availabilityMode: "made-to-order",
  marketplaceSuggested: 29.9,
  productionWindow: "3 a 5 dias",
  imageHint: "Suporte de celular",
  material: "PLA",
  finish: "fosco",
  status: "Sob encomenda",
  stock: 0,
  customizable: false,
  readyToShip: false,
  pricingMode: "fixed",
  ...overrides,
});

test("aplica busca e grupo no servidor antes de limitar o payload", () => {
  const products = [
    product(),
    product({ id: "product-2", slug: "chaveiro-2", name: "Chaveiro personalizado", category: "Presentes Criativos", tags: ["nome"] }),
    product({ id: "product-3", slug: "suporte-3", name: "Suporte notebook", tags: ["notebook"] }),
  ];

  const result = filterCatalogForParams(products, new URLSearchParams("q=notebook"), 36);

  assert.equal(result.total, 1);
  assert.deepEqual(result.items.map((item) => item.id), ["product-3"]);
});

test("respeita a página compartilhada e mantém a ordem estável", () => {
  const products = Array.from({ length: 40 }, (_, index) => product({ id: `product-${String(index + 1).padStart(2, "0")}`, name: `Suporte ${String(index + 1).padStart(2, "0")}` }));
  const result = filterCatalogForParams(products, new URLSearchParams("page=2&sort=Nome"), 18);

  assert.equal(result.total, 40);
  assert.equal(result.items[0].id, "product-19");
  assert.equal(result.items.length, 18);
});

test("limita páginas ao último resultado e retorna somente o lote solicitado", () => {
  const products = Array.from({ length: 40 }, (_, index) => product({ id: `product-${String(index + 1).padStart(2, "0")}`, name: `Suporte ${String(index + 1).padStart(2, "0")}` }));
  const result = filterCatalogForParams(products, new URLSearchParams("page=99&sort=Nome"), 18);

  assert.equal(result.page, 3);
  assert.equal(result.items.length, 4);
  assert.equal(result.items[0].id, "product-37");
});

test("aplica favoritos compartilhados antes de paginar", () => {
  const products = Array.from({ length: 30 }, (_, index) => product({ id: `product-${String(index + 1).padStart(2, "0")}` }));
  const result = filterCatalogForParams(products, new URLSearchParams("favorites=product-02,product-20"), 18);

  assert.equal(result.total, 2);
  assert.deepEqual(result.items.map((item) => item.id), ["product-02", "product-20"]);
});

test("filtra categorias comerciais usando o mesmo contrato do explorador", () => {
  const products = [
    product({ id: "game-1", name: "Miniatura Valorant", category: "Geek & Colecionáveis", collection: "Games", theme: "Valorant", tags: ["valorant"] }),
    product({ id: "home-1", name: "Suporte de mesa", category: "Setup & Organização" }),
  ];

  const result = filterCatalogForParams(products, new URLSearchParams("category=games"), 36);

  assert.equal(result.total, 1);
  assert.equal(result.items[0].id, "game-1");
});
