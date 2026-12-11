import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser, publicUser } from "@/lib/auth";
import { listUsers, updateUserAccess } from "@/lib/db";

async function requireAdmin() {
  const user = await currentUser();
  return user && user.role === "admin" ? user : null;
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Solo administradores" }, { status: 403 });
  return NextResponse.json({ users: (await listUsers()).map(publicUser) });
}

const Patch = z.object({
  id: z.number().int().positive(),
  status: z.enum(["pending", "approved", "rejected", "revoked"]).optional(),
  plan: z.enum(["basico", "premium"]).optional(),
  plan_expires_at: z.string().datetime().nullable().optional(),
  note: z.string().max(300).nullable().optional(),
});

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Solo administradores" }, { status: 403 });
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  const { id, ...changes } = parsed.data;
  if (id === admin.id && changes.status && changes.status !== "approved") {
    return NextResponse.json({ error: "No puedes quitarte el acceso a ti mismo." }, { status: 400 });
  }
  const updated = await updateUserAccess(id, changes);
  if (!updated) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  return NextResponse.json({ user: publicUser(updated) });
}
