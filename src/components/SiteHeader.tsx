import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { LogoutButton } from "./LogoutButton";

export async function SiteHeader() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink font-serif text-lg text-paper">∫</span>
          <span className="font-serif text-lg font-semibold tracking-tight">
            Solver Matemático <span className="text-accent">Pro</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {user ? (
            <>
              {user.status === "approved" || user.role === "admin" ? (
                <>
                  <Link className="rounded-lg px-3 py-2 hover:bg-paper-2" href="/solver">Resolver</Link>
                  <Link className="rounded-lg px-3 py-2 hover:bg-paper-2" href="/historial">Historial</Link>
                </>
              ) : (
                <Link className="rounded-lg px-3 py-2 hover:bg-paper-2" href="/pendiente">Mi acceso</Link>
              )}
              {user.role === "admin" && (
                <Link className="rounded-lg px-3 py-2 font-semibold text-accent hover:bg-paper-2" href="/admin">Admin</Link>
              )}
              <span className="hidden px-2 text-ink-soft md:inline">{user.email}</span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link className="rounded-lg px-3 py-2 hover:bg-paper-2" href="/entrar">Entrar</Link>
              <Link className="btn btn-primary !py-2" href="/registro">Solicitar acceso</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
