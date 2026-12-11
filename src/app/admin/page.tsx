import { redirect } from "next/navigation";
import { currentUser, publicUser } from "@/lib/auth";
import { listUsers, usageStats } from "@/lib/db";
import { AdminPanel } from "@/components/AdminPanel";

export const metadata = { title: "Administración · Solver Matemático Pro" };

export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  if (user.role !== "admin") redirect("/");
  return <AdminPanel initialUsers={(await listUsers()).map(publicUser)} stats={await usageStats()} selfId={user.id} />;
}
