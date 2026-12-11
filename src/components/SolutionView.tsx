"use client";
import { useState } from "react";
import type { Solution } from "@/lib/solution-schema";
import { RichText, TeX } from "./Math";

function RefChip({ id, onClick }: { id: string; onClick: () => void }) {
  const isT = id.toUpperCase().startsWith("T");
  return (
    <button type="button" onClick={onClick} className={`chip ${isT ? "chip-t" : "chip-f"} hover:brightness-95`}>
      {id}
    </button>
  );
}

export function SolutionView({ solution, imageUrl }: { solution: Solution; imageUrl?: string | null }) {
  const [active, setActive] = useState<string[]>([]);

  function focusRef(id: string) {
    setActive([id]);
    document.getElementById(`ref-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Solución */}
      <article className="space-y-5">
        <section className="card p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip">{solution.area}</span>
          </div>
          <h2 className="mt-3 font-serif text-xl font-semibold">Enunciado</h2>
          <div className="mt-2 flex flex-col gap-4 md:flex-row">
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="Problema subido" className="max-h-48 rounded-lg border border-rule object-contain md:w-56" />
            )}
            <div className="leading-relaxed">
              <RichText>{solution.enunciado}</RichText>
            </div>
          </div>
          {solution.estrategia && (
            <p className="mt-4 border-l-4 border-accent bg-accent-soft/40 py-2 pl-4 text-sm">
              <strong>Estrategia: </strong>
              <RichText>{solution.estrategia}</RichText>
            </p>
          )}
          {solution.advertencias && (
            <p className="mt-3 rounded-lg bg-paper-2 px-3 py-2 text-xs text-ink-soft">
              ⚠ <RichText>{solution.advertencias}</RichText>
            </p>
          )}
        </section>

        <ol className="space-y-4">
          {solution.pasos.map((paso, i) => (
            <li
              key={i}
              className="card p-6 transition-shadow hover:shadow-lg"
              onMouseEnter={() => setActive(paso.referencias)}
              onMouseLeave={() => setActive([])}
            >
              <div className="flex items-start gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-mono text-sm text-paper">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold">
                      <RichText>{paso.titulo}</RichText>
                    </h3>
                    <div className="flex flex-wrap gap-1">
                      {paso.referencias.map((r) => (
                        <RefChip key={r} id={r} onClick={() => focusRef(r)} />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 leading-relaxed text-ink/90">
                    <RichText>{paso.explicacion}</RichText>
                  </p>
                  {paso.latex.trim() && (
                    <div className="mt-3 rounded-lg bg-paper px-4 py-1">
                      <TeX block>{paso.latex}</TeX>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <section className="card border-2 !border-ink p-6">
          <h2 className="font-serif text-xl font-semibold">Respuesta final</h2>
          <div className="mt-2 text-lg">
            <TeX block>{solution.respuesta_final}</TeX>
          </div>
          {solution.verificacion && (
            <p className="mt-3 text-sm text-ink-soft">
              <strong className="text-ok">✓ Verificación: </strong>
              <RichText>{solution.verificacion}</RichText>
            </p>
          )}
        </section>
      </article>

      {/* Panel lateral */}
      <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
        <div className="card p-5">
          <h2 className="font-serif text-lg font-semibold">Fórmulas aplicadas</h2>
          <p className="text-xs text-ink-soft">Pasa el cursor por un paso para ver lo que usa.</p>
          <ul className="mt-3 space-y-3">
            {solution.formulas.length === 0 && <li className="text-sm text-ink-soft">Ninguna fórmula especial.</li>}
            {solution.formulas.map((f) => (
              <li
                key={f.id}
                id={`ref-${f.id}`}
                className={`rounded-lg border border-rule bg-white p-3 transition ${active.includes(f.id) ? "ref-active" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span className="chip chip-f">{f.id}</span>
                  <span className="text-sm font-semibold">{f.nombre}</span>
                </div>
                <TeX block>{f.latex}</TeX>
                <p className="text-xs leading-relaxed text-ink-soft">
                  <RichText>{f.descripcion}</RichText>
                </p>
              </li>
            ))}
          </ul>

          <h2 className="mt-6 font-serif text-lg font-semibold">Teoremas aplicados</h2>
          <ul className="mt-3 space-y-3">
            {solution.teoremas.length === 0 && <li className="text-sm text-ink-soft">No se usaron teoremas con nombre.</li>}
            {solution.teoremas.map((t) => (
              <li
                key={t.id}
                id={`ref-${t.id}`}
                className={`rounded-lg border border-rule bg-white p-3 transition ${active.includes(t.id) ? "ref-active" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span className="chip chip-t">{t.id}</span>
                  <span className="text-sm font-semibold">{t.nombre}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed">
                  <RichText>{t.enunciado}</RichText>
                </p>
                {t.condiciones && (
                  <p className="mt-2 text-xs text-ink-soft">
                    <strong>Hipótesis verificadas: </strong>
                    <RichText>{t.condiciones}</RichText>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
