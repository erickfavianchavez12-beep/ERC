"use client";
import { useMemo, useState } from "react";
import type { PublicUser } from "@/lib/auth";

type Filter = "pending" | "approved" | "all" | "blocked";

const STATUS_LABEL: Record<PublicUser["status"], string> = {
  pending: "Pendiente",
  approved: "Aprobado",
  rejected: "Rechazado",
  revoked: "Suspendido",
};
const STATUS_STYLE: Record<PublicUser["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  revoked: "bg-zinc-200 text-zinc-700",
};

function addDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function AdminPanel({
  initialUsers,
  stats,
  selfId,
}: {
  initialUsers: PublicUser[];
  stats: { users: number; pending: number; approved: number; premium: number; solutionsToday: number };
  selfId: number;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [filter, setFilter] = useState<Filter>(stats.pending > 0 ? "pending" : "all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const visible = useMemo(
    () =>
      users.filter((u) => {
        if (q && !`${u.email} ${u.name}`.toLowerCase().includes(q.toLowerCase())) return false;
        if (filter === "pending") return u.status === "pending";
        if (filter === "approved") return u.status === "approved";
        if (filter === "blocked") return u.status === "rejected" || u.status === "revoked";
        return true;
      }),
    [users, filter, q],
  );

  async function update(id: number, changes: Partial<Pick<PublicUser, "status" | "plan" | "plan_expires_at" | "note">>) {
    setBusy(id);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, ...changes }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setError(json.error ?? "No se pudo guardar");
    setUsers((list) => list.map((u) => (u.id === id ? json.user : u)));
  }

  const pendingCount = users.filter((u) => u.status === "pending").length;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <h1 className="font-serif text-3xl font-semibold">Administración de accesos</h1>
      <p className="text-ink-soft">Aprueba correos, asigna planes y define cuándo vence cada membresía.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ["Usuarios", stats.users],
          ["Pendientes", pendingCount],
          ["Aprobados", stats.approved],
          ["Premium", stats.premium],
          ["Problemas hoy", stats.solutionsToday],
        ].map(([label, n]) => (
          <div key={label} className="card p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</div>
            <div className="font-serif text-3xl font-semibold">{n}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {(
          [
            ["pending", `Pendientes (${pendingCount})`],
            ["approved", "Aprobados"],
            ["blocked", "Rechazados / suspendidos"],
            ["all", "Todos"],
          ] as [Filter, string][]
        ).map(([f, label]) => (
          <button key={f} onClick={() => setFilter(f)} className={`btn !py-1.5 text-sm ${filter === f ? "btn-primary" : "btn-ghost"}`}>
            {label}
          </button>
        ))}
        <input className="input ml-auto !w-64" placeholder="Buscar correo o nombre" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <p className="mt-4 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">{error}</p>}

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-rule text-left text-xs uppercase tracking-wide text-ink-soft">
            <tr>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Vence</th>
              <th className="px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-soft">No hay usuarios en esta vista.</td>
              </tr>
            )}
            {visible.map((u) => {
              const expired = u.plan_expires_at && new Date(u.plan_expires_at).getTime() < now;
              return (
                <tr key={u.id} className={`border-b border-rule/60 last:border-0 ${busy === u.id ? "opacity-50" : ""}`}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">
                      {u.name || "—"} {u.role === "admin" && <span className="chip chip-t ml-1">admin</span>}
                    </div>
                    <div className="text-ink-soft">{u.email}</div>
                    <div className="text-xs text-ink-soft">Solicitó: {new Date(u.created_at + "Z").toLocaleDateString("es-MX")}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[u.status]}`}>{STATUS_LABEL[u.status]}</span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      className="input !w-32 !py-1.5"
                      value={u.plan}
                      disabled={u.role === "admin"}
                      onChange={(e) => update(u.id, { plan: e.target.value as PublicUser["plan"] })}
                    >
                      <option value="basico">Básico</option>
                      <option value="premium">Premium</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="date"
                      className={`input !w-40 !py-1.5 ${expired ? "!border-accent text-accent" : ""}`}
                      value={u.plan_expires_at ? u.plan_expires_at.slice(0, 10) : ""}
                      disabled={u.role === "admin"}
                      onChange={(e) =>
                        update(u.id, {
                          plan_expires_at: e.target.value ? new Date(e.target.value + "T23:59:59").toISOString() : null,
                        })
                      }
                    />
                    <div className="mt-1 flex gap-1 text-xs">
                      {u.role !== "admin" &&
                        [30, 90, 365].map((d) => (
                          <button key={d} className="text-ink-soft underline" onClick={() => update(u.id, { plan_expires_at: addDays(d) })}>
                            +{d}d
                          </button>
                        ))}
                      {u.plan_expires_at && u.role !== "admin" && (
                        <button className="text-ink-soft underline" onClick={() => update(u.id, { plan_expires_at: null })}>
                          sin vencimiento
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {u.id === selfId ? (
                      <span className="text-xs text-ink-soft">Tu cuenta</span>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {u.status !== "approved" && (
                          <button className="btn btn-primary !px-3 !py-1.5 text-xs" onClick={() => update(u.id, { status: "approved" })}>
                            Aprobar
                          </button>
                        )}
                        {u.status === "pending" && (
                          <button className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => update(u.id, { status: "rejected" })}>
                            Rechazar
                          </button>
                        )}
                        {u.status === "approved" && (
                          <button className="btn btn-ghost !px-3 !py-1.5 text-xs" onClick={() => update(u.id, { status: "revoked" })}>
                            Suspender
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
