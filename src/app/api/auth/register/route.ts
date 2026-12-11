import { NextResponse } from "next/server";
import { z } from "zod";
import { createUser, findUserByEmail } from "@/lib/db";
import { assertSessionConfigured, hashPassword, isAdminEmail, startSession } from "@/lib/auth";

const Body = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre").max(80),
  email: z.string().trim().email("Correo no válido").max(160),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(200),
});

export async function POST(req: Request) {
  assertSessionConfigured();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos no válidos" }, { status: 400 });
  }
  const { name, email, password } = parsed.data;
  if (await findUserByEmail(email)) {
    return NextResponse.json({ error: "Ese correo ya está registrado. Inicia sesión." }, { status: 409 });
  }
  const admin = isAdminEmail(email);
  const user = await createUser({
    name,
    email,
    passwordHash: await hashPassword(password),
    status: admin ? "approved" : "pending",
    role: admin ? "admin" : "user",
  });
  await startSession(user.id);
  return NextResponse.json({ status: user.status, role: user.role });
}
