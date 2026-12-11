import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { TeX } from "@/components/Math";

export default async function Home() {
  const user = await currentUser();
  const cta = user ? (user.status === "approved" || user.role === "admin" ? "/solver" : "/pendiente") : "/registro";
  return (
    <div>
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <p className="chip chip-t">Cálculo · Álgebra lineal · EDO · Probabilidad</p>
          <h1 className="mt-4 font-serif text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            Toma una foto.
            <br />
            Entiende <span className="italic text-accent">cada paso</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-soft">
            Sube la imagen de tu problema de matemáticas superiores y recibe la solución desarrollada, con un panel
            lateral que te muestra qué fórmulas y teoremas se aplicaron y en qué paso.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={cta} className="btn btn-accent px-6 py-3 text-base">
              {user ? "Ir al solver" : "Solicitar acceso"}
            </Link>
            {!user && (
              <Link href="/entrar" className="btn btn-ghost px-6 py-3 text-base">Ya tengo cuenta</Link>
            )}
          </div>
        </div>

        <div className="card rotate-[0.6deg] p-6">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Paso 2 · Integración por partes</div>
          <TeX block>{String.raw`\int x e^{x}\,dx = x e^{x} - \int e^{x}\,dx = e^{x}(x-1) + C`}</TeX>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-rule bg-white p-3">
              <span className="chip chip-f">F1</span> <span className="text-sm font-semibold">Por partes</span>
              <TeX block>{String.raw`\int u\,dv = uv - \int v\,du`}</TeX>
            </div>
            <div className="rounded-lg border border-rule bg-white p-3">
              <span className="chip chip-t">T1</span> <span className="text-sm font-semibold">Teorema fundamental</span>
              <TeX block>{String.raw`\tfrac{d}{dx}\!\int_a^x f(t)\,dt = f(x)`}</TeX>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-card/70">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 md:grid-cols-3">
          {[
            ["1. Sube la foto", "Desde el celular, arrastrando el archivo o pegando una captura."],
            ["2. Solución paso a paso", "Explicación clara en español, con el desarrollo en LaTeX y verificación final."],
            ["3. Fórmulas y teoremas", "Un panel lateral con lo aplicado en cada paso y las hipótesis verificadas."],
          ].map(([t, d]) => (
            <div key={t}>
              <h3 className="font-serif text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-ink-soft">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-16">
        <h2 className="text-center font-serif text-3xl font-semibold">Membresías</h2>
        <p className="mt-2 text-center text-ink-soft">
          El acceso se activa cuando el administrador aprueba tu correo.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {Object.values(PLANS).map((p) => (
            <div key={p.id} className={`card p-7 ${p.id === "premium" ? "border-2 !border-ink" : ""}`}>
              <h3 className="font-serif text-2xl font-semibold">{p.nombre}</h3>
              <p className="mt-2 text-ink-soft">{p.descripcion}</p>
              <p className="mt-4 font-mono text-sm">{p.limiteDiario} problemas / día</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
