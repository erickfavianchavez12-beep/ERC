"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setError(json.error ?? "Algo salió mal");
    router.push(json.role === "admin" ? "/admin" : json.status === "approved" ? "/solver" : "/pendiente");
    router.refresh();
  }

  const isLogin = mode === "login";
  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <div className="card p-8">
        <h1 className="font-serif text-3xl font-semibold">{isLogin ? "Entrar" : "Solicitar acceso"}</h1>
        <p className="mt-2 text-sm text-ink-soft">
          {isLogin
            ? "Usa el correo con el que solicitaste acceso."
            : "Crea tu cuenta. El administrador revisará tu correo y activará tu membresía."}
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {!isLogin && (
            <div>
              <label className="label" htmlFor="name">Nombre</label>
              <input className="input" id="name" name="name" required minLength={2} autoComplete="name" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Correo</label>
            <input className="input" id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Contraseña</label>
            <input
              className="input"
              id="password"
              name="password"
              type="password"
              required
              minLength={isLogin ? 1 : 8}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </div>
          {error && <p className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">{error}</p>}
          <button className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Un momento…" : isLogin ? "Entrar" : "Enviar solicitud"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-ink-soft">
          {isLogin ? (
            <>¿No tienes cuenta? <Link className="font-semibold text-ink underline" href="/registro">Solicita acceso</Link></>
          ) : (
            <>¿Ya tienes cuenta? <Link className="font-semibold text-ink underline" href="/entrar">Entra</Link></>
          )}
        </p>
      </div>
    </div>
  );
}
