# Solver Matemático Pro

Plataforma web que resuelve problemas de matemáticas superiores a partir de una foto:

- **Solución paso a paso** generada por Claude (`claude-opus-5-5`), con LaTeX renderizado con KaTeX.
- **Panel lateral de fórmulas y teoremas** aplicados; cada paso marca cuáles usa (F1, T2…) y al pasar el cursor se resaltan.
- **Acceso por correo aprobado por el administrador**: quien se registra queda *pendiente* hasta que el admin lo aprueba.
- **Membresías**: plan Básico (5 problemas/día) y Premium (100/día), con fecha de vencimiento opcional por usuario.
- **Historial** de problemas resueltos por usuario.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Turso / libSQL (SQLite en la nube; archivo local en desarrollo) · Anthropic SDK · KaTeX · sesiones JWT en cookie httpOnly (`jose`) · contraseñas con `bcryptjs`.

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
| `TURSO_DATABASE_URL` | URL de la base Turso (`libsql://...`). Vacía en local: usa `./data/solver.db`. |
| `TURSO_AUTH_TOKEN` | Token de la base Turso. |

Genera un secreto con: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`

## Cómo funciona el acceso

1. El estudiante entra a **Solicitar acceso** y se registra con su correo → estado *Pendiente*.
2. El admin entra a **/admin**, ve la lista de pendientes y pulsa **Aprobar** (o Rechazar).
3. El admin elige el plan (Básico/Premium) y, si quiere, una fecha de vencimiento (+30d, +90d, +365d).
4. Si la membresía vence o se suspende, el usuario ve un aviso y no puede resolver hasta que se renueve.

El cobro (transferencia, PayPal, Stripe, etc.) queda fuera de la app por ahora: el admin aprueba cuando recibe el pago.

## Estructura

```
src/lib/db.ts               Turso/libSQL: usuarios, soluciones, consultas
src/lib/auth.ts             sesiones, contraseñas, admin
src/lib/plans.ts            planes y reglas de acceso
src/lib/solver.ts           llamada a Claude con salida estructurada
src/lib/solution-schema.ts  esquema de la solución (pasos, fórmulas, teoremas)
src/app/api/solve           subir imagen → solución
src/app/api/admin/users     listar / aprobar / cambiar plan
src/components/             SolverClient, SolutionView, AdminPanel, Math (KaTeX)
```

## Despliegue en Vercel

Vercel no guarda archivos entre reinicios, así que en producción la base vive en **Turso** (plan gratuito suficiente para empezar). Las tablas se crean solas en la primera petición.

1. **Crea la base en Turso.** Entra a [turso.tech](https://turso.tech), crea una base (p. ej. `solver-matematico`) y copia su URL (`libsql://...`). En la pestaña de la base genera un token. Con la CLI sería:
   ```bash
   turso db create solver-matematico
   turso db show solver-matematico --url
   turso db tokens create solver-matematico
   ```
2. **Importa el repo en Vercel.** En [vercel.com/new](https://vercel.com/new) elige este repositorio. Vercel detecta Next.js solo.
3. **Agrega las variables de entorno** (Settings → Environment Variables): `ANTHROPIC_API_KEY`, `ADMIN_EMAIL`, `SESSION_SECRET`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`.
4. **Despliega.** Luego entra a tu dominio, ve a **Solicitar acceso** y regístrate con el correo de `ADMIN_EMAIL`: quedas como administrador.
5. **Tiempo de respuesta:** resolver un problema puede tardar 30–90 s. La ruta `/api/solve` pide hasta 300 s (`maxDuration`); el plan Hobby de Vercel lo permite con Fluid Compute activado (el valor por defecto en proyectos nuevos). Si ves cortes por tiempo, revisa ese ajuste en Settings → Functions.

También funciona en cualquier servidor Node (VPS, Railway, Render, Fly.io) con las mismas variables.
