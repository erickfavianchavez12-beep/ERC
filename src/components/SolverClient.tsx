"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Solution } from "@/lib/solution-schema";
import { SolutionView } from "./SolutionView";

const MAX_SIDE = 2000;

/** Reduce la imagen en el navegador para subir rápido y no pasar de 5 MB. */
async function prepareImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen"));
      el.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale === 1 && file.size < 3.5 * 1024 * 1024 && file.type !== "image/heic") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.9));
  } finally {
    URL.revokeObjectURL(url);
  }
}

const LOADING_LINES = [
  "Leyendo la imagen…",
  "Transcribiendo el enunciado…",
  "Eligiendo la estrategia…",
  "Desarrollando los pasos…",
  "Revisando las hipótesis de los teoremas…",
  "Verificando el resultado…",
];

export function SolverClient({ restantesIniciales, plan }: { restantesIniciales: number | null; plan: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [nota, setNota] = useState("");
  const [loading, setLoading] = useState(false);
  const [line, setLine] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [solution, setSolution] = useState<Solution | null>(null);
  const [restantes, setRestantes] = useState(restantesIniciales);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = useCallback((f: File | undefined | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("Ese archivo no es una imagen.");
    setError(null);
    setSolution(null);
    setFile(f);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
  }, []);

  // Pegar una captura con Ctrl+V
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (item) pick(item.getAsFile());
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [pick]);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setLine((l) => (l + 1) % LOADING_LINES.length), 4000);
    return () => clearInterval(t);
  }, [loading]);

  async function solve() {
    if (!file) return;
    setLoading(true);
    setLine(0);
    setError(null);
    setSolution(null);
    try {
      const blob = await prepareImage(file);
      const form = new FormData();
      form.append("image", blob, file.name || "problema.jpg");
      form.append("nota", nota);
      const res = await fetch("/api/solve", { method: "POST", body: form });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "No se pudo resolver el problema.");
      setSolution(json.solution);
      if (restantes !== null) setRestantes(Math.max(0, restantes - 1));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Resolver un problema</h1>
          <p className="text-ink-soft">Sube una foto, arrástrala aquí o pégala con Ctrl+V.</p>
        </div>
        <div className="text-right text-sm text-ink-soft">
          Plan <strong className="text-ink">{plan}</strong>
          {restantes !== null && (
            <>
              {" · "}
              <strong className={restantes === 0 ? "text-accent" : "text-ink"}>{restantes}</strong> restantes hoy
            </>
          )}
        </div>
      </div>

      <div className="card grid gap-5 p-5 md:grid-cols-[1fr_320px]">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
          className={`grid min-h-56 cursor-pointer place-items-center rounded-xl border-2 border-dashed p-4 text-center transition ${
            dragging ? "border-accent bg-accent-soft/40" : "border-rule hover:bg-paper-2/60"
          }`}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Vista previa" className="max-h-80 rounded-lg object-contain" />
          ) : (
            <div>
              <div className="font-serif text-5xl text-ink/30">∑ ∫ ∂</div>
              <p className="mt-3 font-semibold">Toca para elegir una imagen o tomar una foto</p>
              <p className="text-sm text-ink-soft">PNG, JPG, WEBP · un problema por imagen funciona mejor</p>
            </div>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            capture="environment"
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </div>
        <div className="flex flex-col gap-3">
          <label className="label" htmlFor="nota">Indicación opcional</label>
          <textarea
            id="nota"
            className="input min-h-28 resize-y"
            placeholder="Ej.: resuelve solo el inciso b) usando integración por partes"
            maxLength={500}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
          <button className="btn btn-accent mt-auto w-full py-3 text-base" disabled={!file || loading || restantes === 0} onClick={solve}>
            {loading ? "Resolviendo…" : "Resolver paso a paso"}
          </button>
          {file && !loading && (
            <button className="text-sm text-ink-soft underline" onClick={() => { setFile(null); setPreview(null); setSolution(null); }}>
              Quitar imagen
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-5 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-accent">{error}</p>}

      {loading && (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-4">
            <p className="font-serif text-lg italic text-ink-soft">{LOADING_LINES[line]}</p>
            {[0, 1, 2].map((i) => (
              <div key={i} className="shimmer h-28" />
            ))}
          </div>
          <div className="shimmer h-80" />
        </div>
      )}

      {solution && (
        <div className="mt-8">
          <SolutionView solution={solution} imageUrl={preview} />
        </div>
      )}
    </div>
  );
}
