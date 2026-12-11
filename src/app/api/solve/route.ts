import { NextResponse } from "next/server";
import Anthropic, { CredentialsError } from "@anthropic-ai/sdk";
import { currentUser } from "@/lib/auth";
import { countSolutionsToday, saveSolution } from "@/lib/db";
import { checkAccess } from "@/lib/plans";
import { SUPPORTED_IMAGE_TYPES, SolverError, solveFromImage, type SupportedImageType } from "@/lib/solver";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para resolver problemas." }, { status: 401 });

  const access = checkAccess(user, await countSolutionsToday(user.id));
  if (!access.ok) return NextResponse.json({ error: access.message, reason: access.reason }, { status: 403 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  const nota = String(form?.get("nota") ?? "").slice(0, 500);
  if (!(file instanceof File)) return NextResponse.json({ error: "Sube una imagen del problema." }, { status: 400 });
  if (!SUPPORTED_IMAGE_TYPES.includes(file.type as SupportedImageType)) {
    return NextResponse.json({ error: "Formato no soportado. Usa PNG, JPG, WEBP o GIF." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "La imagen pesa más de 5 MB." }, { status: 400 });

  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const { solution } = await solveFromImage({ base64, mediaType: file.type as SupportedImageType, nota });
    if (!solution.es_problema_matematico) {
      return NextResponse.json(
        { error: solution.advertencias || "No encontré un problema de matemáticas en la imagen." },
        { status: 422 },
      );
    }
    const id = await saveSolution(user.id, solution.area, solution.enunciado, solution);
    return NextResponse.json({ id, solution });
  } catch (err) {
    if (err instanceof SolverError) return NextResponse.json({ error: err.message }, { status: err.status });
    if (err instanceof CredentialsError || err instanceof Anthropic.AuthenticationError) {
      console.error("[solve] clave de API inválida o ausente");
      return NextResponse.json({ error: "El servicio de resolución no está configurado." }, { status: 503 });
    }
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Hay mucha demanda en este momento. Intenta en un minuto." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("[solve] error de la API", err.status, err.message);
      return NextResponse.json({ error: "El servicio de resolución falló. Intenta de nuevo." }, { status: 502 });
    }
    console.error("[solve]", err);
    return NextResponse.json({ error: "Error inesperado al resolver." }, { status: 500 });
  }
}
