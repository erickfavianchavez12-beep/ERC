# Solver Matemático Pro

Plataforma web que resuelve problemas de matemáticas superiores a partir de una foto:

- **Solución paso a paso** generada por Claude (`claude-opus-5-5`), con LaTeX renderizado con KaTeX.
- **Panel lateral de fórmulas y teoremas** aplicados; cada paso marca cuáles usa (F1, T2…) y al pasar el cursor se resaltan.
- **Acceso por correo aprobado por el administrador**: quien se registra queda *pendiente* hasta que el admin lo aprueba.
- **Membresías**: plan Básico (5 problemas/día) y Premium (100/día), con fecha de vencimiento opcional por usuario.
- **Historial** de problemas resueltos por usuario.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · SQLite (`better-sqlite3`) · Anthropic SDK · KaTeX · sesiones JWT en cookie httpOnly (`jose`) · contraseñas con `bcryptjs`.

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # y llena los valores
npm run dev                  # http://localhost:3000
```

Variables en `.env.local`:

| Variable | Para qué |
|---|---|
| `ANTHROPIC_API_KEY` | Clave de la API de Anthropic (console.anthropic.com). |
| `ADMIN_EMAIL` | Correo(s) del administrador, separados por coma. Al registrarse con él queda aprobado como admin. |
| `SESSION_SECRET` | Cadena aleatoria de 32+ caracteres para firmar sesiones (obligatoria en producción). |
| `CLAUDE_MODEL` | Opcional. Por defecto `claude-opus-5-5`. |
| `DATABASE_PATH` | Opcional. Por defecto `./data/solver.db`. |

Genera un secreto con: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`

## Cómo funciona el acceso

1. El estudiante entra a **Solicitar acceso** y se registra con su correo → estado *Pendiente*.
2. El admin entra a **/admin**, ve la lista de pendientes y pulsa **Aprobar** (o Rechazar).
3. El admin elige el plan (Básico/Premium) y, si quiere, una fecha de vencimiento (+30d, +90d, +365d).
4. Si la membresía vence o se suspende, el usuario ve un aviso y no puede resolver hasta que se renueve.

El cobro (transferencia, PayPal, Stripe, etc.) queda fuera de la app por ahora: el admin aprueba cuando recibe el pago.

## Estructura

```
src/lib/db.ts               SQLite: usuarios, soluciones, consultas
src/lib/auth.ts             sesiones, contraseñas, admin
src/lib/plans.ts            planes y reglas de acceso
src/lib/solver.ts           llamada a Claude con salida estructurada
src/lib/solution-schema.ts  esquema de la solución (pasos, fórmulas, teoremas)
src/app/api/solve           subir imagen → solución
src/app/api/admin/users     listar / aprobar / cambiar plan
src/components/             SolverClient, SolutionView, AdminPanel, Math (KaTeX)
```

## Despliegue

SQLite necesita disco persistente: funciona en un VPS, Railway, Render o Fly.io con volumen. En Vercel (sin disco persistente) habría que cambiar a Postgres (p. ej. Neon o Supabase).
