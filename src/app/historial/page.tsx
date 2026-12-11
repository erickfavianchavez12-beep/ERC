import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { listSolutions } from "@/lib/db";
import { RichText } from "@/components/Math";

export const metadata = { title: "Historial · Solver Matemático Pro" };

export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  if (user.status !== "approved" && user.role !== "admin") redirect("/pendiente");
  const items = await listSolutions(user.id, 100);
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="font-serif text-3xl font-semibold">Historial</h1>
      <p className="text-ink-soft">Tus últimos problemas resueltos.</p>
      {items.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <p className="text-ink-soft">Aún no has resuelto ningún problema.</p>
          <Link href="/solver" className="btn btn-primary mt-4">Resolver el primero</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((s) => (
            <li key={s.id}>
              <Link href={`/historial/${s.id}`} className="card block p-5 transition hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-3 text-xs text-ink-soft">
                  <span className="chip">{s.area}</span>
                  <time>{new Date(s.created_at + "Z").toLocaleString("es-MX")}</time>
                </div>
                <div className="mt-2 line-clamp-2 text-sm">
                  <RichText>{s.enunciado}</RichText>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
