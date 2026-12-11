import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { countSolutionsToday } from "@/lib/db";
import { checkAccess } from "@/lib/plans";
import { SolverClient } from "@/components/SolverClient";

export const metadata = { title: "Resolver · Solver Matemático Pro" };

export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  const access = checkAccess(user, await countSolutionsToday(user.id));
  if (!access.ok && access.reason !== "limit") redirect("/pendiente");
  const restantes = access.ok ? (Number.isFinite(access.restantesHoy) ? access.restantesHoy : null) : 0;
  return <SolverClient restantesIniciales={restantes} plan={access.ok ? access.plan.nombre : user.plan} />;
}
