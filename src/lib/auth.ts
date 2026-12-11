import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { findUserById, normalizeEmail, type UserRow } from "./db";

const COOKIE = "smp_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 días

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET debe tener al menos 32 caracteres en producción.");
    }
    return new TextEncoder().encode("dev-only-secret-cambia-esto-en-produccion-0000");
  }
  return new TextEncoder().encode(s);
}

/** Falla pronto si falta configurar SESSION_SECRET. */
export function assertSessionConfigured(): void {
  secret();
}

export function isAdminEmail(email: string): boolean {
  const admins = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((e) => normalizeEmail(e))
    .filter(Boolean);
  return admins.includes(normalizeEmail(email));
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 11);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function startSession(userId: number): Promise<void> {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/** Usuario de la sesión actual, leído fresco de la base de datos (o null). */
export async function currentUser(): Promise<UserRow | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = Number(payload.uid);
    if (!Number.isFinite(uid)) return null;
    return (await findUserById(uid)) ?? null;
  } catch {
    return null;
  }
}

/** Datos del usuario que es seguro enviar al navegador. */
export function publicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    status: u.status,
    role: u.role,
    plan: u.plan,
    plan_expires_at: u.plan_expires_at,
    note: u.note,
    created_at: u.created_at,
    approved_at: u.approved_at,
  };
}
export type PublicUser = ReturnType<typeof publicUser>;
