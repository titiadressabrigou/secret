import { redirect } from "next/navigation";
import { AdminAnimePets } from "@/components/admin/admin-anime-pets";
import { isAnimePetsEnabled } from "@/lib/env";
import { getServerSessionUser, isAdminSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminAnimePetsPage() {
  const user = await getServerSessionUser();
  if (!isAdminSession(user)) redirect("/admin/login");
  return <AdminAnimePets featureEnabled={isAnimePetsEnabled()} />;
}
