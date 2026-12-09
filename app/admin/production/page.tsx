import { redirect } from "next/navigation";
import { ProductionBoard } from "@/components/admin/production-board";
import { canConnectToDatabase } from "@/lib/prisma";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";
import { listProductionJobs } from "@/src/lib/production/workflow";

export const dynamic = "force-dynamic";

export default async function AdminProductionPage() {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) redirect("/admin/login");
  const available = await canConnectToDatabase();
  const jobs = available ? await listProductionJobs() : [];
  return (
    <section>
      <div className="mb-8">
        <p className="section-kicker">MDH Production</p>
        <h2 className="section-title">Fila de fabricação</h2>
        <p className="section-copy">Cada pedido confirmado ganha um trabalho rastreável, com transições e eventos de qualidade. Nenhuma impressora é acionada automaticamente.</p>
      </div>
      {!available && <p className="mb-5 rounded-2xl border border-amber-200/20 bg-amber-200/10 p-4 text-sm text-amber-100">Banco operacional indisponível neste ambiente; a fila não usa dados fictícios.</p>}
      <ProductionBoard initialJobs={jobs} />
    </section>
  );
}
