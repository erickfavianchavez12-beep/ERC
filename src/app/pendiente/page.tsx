import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { countSolutionsToday } from "@/lib/db";
import { checkAccess } from "@/lib/plans";

export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  const access = checkAccess(user, await countSolutionsToday(user.id));
  if (access.ok) redirect("/solver");

  const titles: Record<string, string> = {
    pending: "Tu solicitud está en revisión",
    rejected: "Solicitud rechazada",
    revoked: "Acceso suspendido",
    expired: "Tu membresía venció",
    limit: "Llegaste al límite de hoy",
  };
  return (
    <div className="mx-auto max-w-lg px-5 py-20 text-center">
      <div className="card p-10">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-accent-soft font-serif text-2xl text-accent">
          {access.reason === "pending" ? "⏳" : "!"}
        </div>
        <h1 className="font-serif text-2xl font-semibold">{titles[access.reason]}</h1>
        <p className="mt-3 text-ink-soft">{access.message}</p>
        <p className="mt-2 text-sm text-ink-soft">
          Correo registrado: <strong className="text-ink">{user.email}</strong>
        </p>
        {user.note && <p className="mt-4 rounded-lg bg-paper-2 p-3 text-sm">Nota del administrador: {user.note}</p>}
        {access.reason === "limit" && (
          <Link href="/historial" className="btn btn-ghost mt-6">Ver mi historial</Link>
        )}
      </div>
    </div>
  );
}
