import { redirect } from "next/navigation";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { isMarketIntelligenceEnabled } from "@/lib/env";
import { AdminMarketIntelligence } from "@/components/admin/admin-market-intelligence";

export const dynamic = "force-dynamic";

export default async function MarketIntelligencePage() {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) redirect("/admin/login");

  return (
    <main className="space-y-8">
      <header className="rounded-[36px] border border-amber-300/20 bg-[radial-gradient(circle_at_top_right,rgba(213,170,88,.18),rgba(5,7,8,.98)_58%)] p-8">
        <p className="text-xs uppercase tracking-[0.22em] text-amber-200">Radar MDH · inteligência comercial</p>
        <h1 className="mt-3 max-w-4xl text-4xl font-black text-white">Evidência de mercado, margem protegida, decisão humana.</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-white/68">O radar não inventa preços nem transforma uma pesquisa em verdade. Cada observação precisa de fonte, vendedor, data, variante comparável e evidência rastreável antes de entrar em um lote.</p>
      </header>
      <AdminMarketIntelligence enabled={isMarketIntelligenceEnabled()} />
      <section className="rounded-[30px] border border-white/10 bg-black/25 p-6">
        <h2 className="text-2xl font-black text-white">Critérios antes da aprovação</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {["Três vendedores independentes comparáveis", "Fonte, data, frete e variante registrados", "Piso PRO acima de qualquer guerra de preço"].map((item) => <article key={item} className="rounded-[22px] border border-white/10 bg-white/5 p-5"><p className="font-bold text-white">{item}</p></article>)}
        </div>
        <p className="mt-5 text-xs leading-6 text-white/45">Nenhuma decisão deste radar publica preço. A aprovação futura continuará sujeita ao Pricing Engine PRO, ao histórico do pedido e à revisão das licenças.</p>
      </section>
    </main>
  );
}

