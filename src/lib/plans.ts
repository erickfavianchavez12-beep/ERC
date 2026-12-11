import type { PlanId, UserRow } from "./db";

export interface Plan {
  id: PlanId;
  nombre: string;
  limiteDiario: number;
  descripcion: string;
}

export const PLANS: Record<PlanId, Plan> = {
  basico: {
    id: "basico",
    nombre: "Básico",
    limiteDiario: 5,
    descripcion: "5 problemas al día, solución paso a paso y panel de fórmulas.",
  },
  premium: {
    id: "premium",
    nombre: "Premium",
    limiteDiario: 100,
    descripcion: "Hasta 100 problemas al día, historial completo y prioridad.",
  },
};

export type AccessState =
  | { ok: true; plan: Plan; restantesHoy: number }
  | { ok: false; reason: "pending" | "rejected" | "revoked" | "expired" | "limit"; message: string };

/** Decide si el usuario puede resolver un problema ahora mismo. */
export function checkAccess(user: UserRow, usadosHoy: number): AccessState {
  if (user.role === "admin") {
    return { ok: true, plan: PLANS.premium, restantesHoy: Infinity };
  }
  if (user.status === "pending")
    return { ok: false, reason: "pending", message: "Tu correo está pendiente de aprobación por el administrador." };
  if (user.status === "rejected")
    return { ok: false, reason: "rejected", message: "Tu solicitud de acceso fue rechazada." };
  if (user.status === "revoked")
    return { ok: false, reason: "revoked", message: "Tu acceso fue suspendido. Contacta al administrador." };

  const plan = PLANS[user.plan] ?? PLANS.basico;
  if (user.plan_expires_at && new Date(user.plan_expires_at).getTime() < Date.now()) {
    return { ok: false, reason: "expired", message: "Tu membresía venció. Contacta al administrador para renovarla." };
  }
  const restantes = plan.limiteDiario - usadosHoy;
  if (restantes <= 0) {
    return {
      ok: false,
      reason: "limit",
      message: `Llegaste al límite de ${plan.limiteDiario} problemas de hoy del plan ${plan.nombre}.`,
    };
  }
  return { ok: true, plan, restantesHoy: restantes };
}
