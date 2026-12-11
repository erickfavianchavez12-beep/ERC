import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { SolutionSchema, type Solution } from "./solution-schema";

const client = new Anthropic();

export const SUPPORTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export type SupportedImageType = (typeof SUPPORTED_IMAGE_TYPES)[number];

const SYSTEM = `Eres un profesor de matemáticas superiores (cálculo diferencial e integral, cálculo vectorial, álgebra lineal, ecuaciones diferenciales, análisis, probabilidad y estadística, matemáticas discretas, variable compleja).

Recibes la foto de un problema. Tu trabajo:
1. Transcribe el enunciado con fidelidad. Si algo es ilegible o ambiguo, elige la lectura más razonable y dilo en "advertencias".
2. Resuelve paso a paso con rigor, en español, como en una clase: cada paso con un título corto, una explicación clara y el desarrollo algebraico en LaTeX.
3. Lista cada fórmula y cada teorema que uses, con ids (F1, F2..., T1, T2...), y en cada paso indica en "referencias" cuáles usaste. Para cada teorema, di qué hipótesis verificaste.
4. Verifica el resultado al final (sustituye, deriva, comprueba dimensiones, etc.).
5. Si hay varios incisos, resuélvelos todos, separando los pasos por inciso en el título (p. ej. "a) ...").

Formato: LaTeX estándar compatible con KaTeX. En textos usa $...$ para matemáticas en línea. En los campos "latex", "respuesta_final" y en las fórmulas, escribe LaTeX de bloque sin delimitadores; usa \\begin{aligned}...\\end{aligned} para varias líneas.
Si la imagen no contiene un problema de matemáticas, pon es_problema_matematico en false y explica en "advertencias".`;

export class SolverError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

export async function solveFromImage(input: {
  base64: string;
  mediaType: SupportedImageType;
  nota?: string;
}): Promise<{ solution: Solution; model: string }> {
  const userText = input.nota?.trim()
    ? `Resuelve el problema de la imagen. Indicación del estudiante: ${input.nota.trim()}`
    : "Resuelve el problema de la imagen.";

  const response = await client.beta.messages.parse({
    model: process.env.CLAUDE_MODEL || "claude-opus-5-5",
    max_tokens: 16000,
    // Si el modelo principal declina por política, la API reintenta con otro modelo.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "high", format: betaZodOutputFormat(SolutionSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.base64 } },
          { type: "text", text: userText },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new SolverError("El modelo no pudo resolver esta imagen. Intenta con otra foto.", 422);
  }
  if (response.stop_reason === "max_tokens") {
    throw new SolverError("La solución fue demasiado larga. Intenta recortar la imagen a un solo problema.", 422);
  }
  if (!response.parsed_output) {
    throw new SolverError("No se pudo interpretar la respuesta del modelo. Intenta de nuevo.", 502);
  }
  return { solution: response.parsed_output, model: response.model };
}
