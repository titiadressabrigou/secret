import type { MetadataRoute } from "next";
import { getProductUrl } from "@/lib/catalog";
import { getCatalogSnapshot } from "@/lib/catalog-repository";
import { categoryPageConfigs } from "@/lib/category-pages";
import { getSiteUrl } from "@/lib/env";
import { filterDirectSaleCatalogProducts } from "@/lib/public-catalog";
import { salesLandings } from "@/lib/sales-landings";
import { blogPosts } from "@/lib/blog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const catalog = await getCatalogSnapshot();

  const buildDate = new Date();
  const landingPaths = Object.values(salesLandings).map((landing) => landing.slug);
  const categoryPaths = categoryPageConfigs.map((config) => `/catalogo/categoria/${config.slug}`);

  const staticPages = [
    "",
    "/ofertas",
    "/sob-medida",
    "/orcamento-personalizado",
    "/catalogo",
    "/atendimento",
    "/jogue",
    "/imagem-para-impressao-3d",
    "/projetos",
    "/chaveiros-personalizados",
    "/presentes-ate-50",
    "/organizadores",
    "/setup-gamer",
    "/brindes-e-lotes",
    "/peca-sob-medida",
    ...landingPaths,
    ...categoryPaths,
    "/divulgacao",
    "/politica-de-privacidade",
    "/politica-de-envio",
    "/politica-de-troca",
    "/termos-de-compra",
    "/prazo-de-producao",
    "/comprar-na-mdh3d",
    "/termos",
    "/trocas-e-devolucoes",
    "/entregas",
    "/faq",
    "/indicacao",
    "/como-funciona",
    "/guia-primeira-impressao-3d",
    "/sitemap-products.xml",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: buildDate,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : path === "/catalogo" ? 0.9 : 0.7
  }));

  const productPages = filterDirectSaleCatalogProducts(catalog).slice(0, 1000).map((product) => ({
    url: `${base}${getProductUrl(product)}`,
    lastModified: buildDate,
    changeFrequency: "weekly" as const,
    priority: 0.6
  }));
  const blogPages = blogPosts.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly" as const,
    priority: 0.65,
  }));

  return [...staticPages, ...productPages, ...blogPages];
}
