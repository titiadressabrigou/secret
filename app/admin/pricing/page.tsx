import { redirect } from "next/navigation";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { isPricingV2Enabled } from "@/lib/env";
import { AdminPricingConsole } from "@/components/admin/admin-pricing-console";
import { AdminPricingBatches } from "@/components/admin/admin-pricing-batches";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) redirect("/admin/login");

  return (
    <section>
      <div className="mb-6">
        <p className="section-kicker">Governança comercial</p>
        <h2 className="section-title">Pricing Engine PRO</h2>
        <p className="section-copy">Simule custo, piso e preço comercial em centavos. Nenhuma simulação publica ou altera um produto.</p>
      </div>
      <AdminPricingConsole enabled={isPricingV2Enabled()} />
      <AdminPricingBatches enabled={isPricingV2Enabled()} />
    </section>
  );
}
