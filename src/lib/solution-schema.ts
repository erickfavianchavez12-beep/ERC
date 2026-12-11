import { z } from "zod";

export const SolutionSchema = z.object({
  es_problema_matematico: z
    .boolean()
    .describe("false si la imagen no contiene un problema de matemáticas legible"),
  enunciado: z
    .string()
    .describe("Transcripción fiel del problema. Matemáticas en LaTeX entre $...$ o $$...$$"),
  area: z.string().describe("Área, p. ej. 'Cálculo integral', 'Álgebra lineal', 'Ecuaciones diferenciales'"),
  estrategia: z.string().describe("Idea general de la solución en 1 a 3 frases"),
  pasos: z.array(
    z.object({
      titulo: z.string(),
      explicacion: z.string().describe("Explicación en español; matemáticas inline entre $...$"),
      latex: z.string().describe("Desarrollo del paso en LaTeX de bloque, sin delimitadores $$. Vacío si no aplica"),
      referencias: z.array(z.string()).describe("ids de fórmulas o teoremas usados en este paso, p. ej. F1, T2"),
    }),
  ),
  respuesta_final: z.string().describe("Respuesta final en LaTeX de bloque, sin delimitadores $$"),
  formulas: z.array(
    z.object({
      id: z.string().describe("F1, F2, ..."),
      nombre: z.string(),
      latex: z.string().describe("Fórmula general en LaTeX, sin delimitadores"),
      descripcion: z.string().describe("Para qué sirve y cómo se aplicó aquí"),
    }),
  ),
  teoremas: z.array(
    z.object({
      id: z.string().describe("T1, T2, ..."),
      nombre: z.string(),
      enunciado: z.string().describe("Enunciado del teorema; matemáticas inline entre $...$"),
      condiciones: z.string().describe("Hipótesis que se verificaron para poder aplicarlo"),
    }),
  ),
  verificacion: z.string().describe("Comprobación del resultado (sustitución, derivar, etc.)"),
  advertencias: z.string().describe("Partes ilegibles o ambiguas de la imagen y supuestos hechos. Vacío si no hay"),
});

export type Solution = z.infer<typeof SolutionSchema>;
