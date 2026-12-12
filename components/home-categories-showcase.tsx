import Link from "next/link";
import { ArrowUpRight, Gamepad2, Home, KeyRound, PenLine, Sparkles } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { CATALOG_DIRECTORIES, getCatalogDirectoryCounts } from "@/lib/catalog-directories";

const icons = { chibis: Sparkles, games: Gamepad2, chaveiros: KeyRound, casa: Home };

export function HomeCategoriesShowcase({ products }: { products: Product[] }) {
  const counts = getCatalogDirectoryCounts(products);
  const categories = [
    ...CATALOG_DIRECTORIES.map((directory) => ({
      icon: icons[directory.id],
      title: directory.title,
      description: directory.description,
      href: directory.href,
      count: counts[directory.id],
      countLabel: "itens",
    })),
    {
      icon: PenLine,
      title: "Sob medida",
      description: "Envie sua ideia, referência ou arquivo para receber uma proposta clara.",
      href: "/sob-medida",
      count: null,
      countLabel: "orçamento",
    },
  ];

  return (
    <section id="categorias" className="experience-container py-12 lg:py-16" aria-labelledby="intent-grid-title">
      <div className="experience-section-heading">
        <div><p className="section-kicker">Escolha pela intenção</p><h2 id="intent-grid-title">Encontre mais rápido o que procura.</h2></div>
        <Link href="/catalogo" className="experience-gold-link text-sm font-semibold">Ver catálogo completo <ArrowUpRight className="inline h-4 w-4" aria-hidden="true" /></Link>
      </div>
      <div className="experience-collection-grid experience-intent-grid">
        {categories.map(({ icon: Icon, title, description, href, count, countLabel }) => (
          <Link href={href} key={href} className="experience-collection" data-commercial-intent={title}>
            <Icon size={25} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{description}</p>
            <span className="experience-collection-meta">
              {count === null ? "Falar com a equipe" : `${count.toLocaleString("pt-BR")} ${countLabel}`}
              <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
