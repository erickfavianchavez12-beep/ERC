import { createClient, type Client, type InValue } from "@libsql/client";

export type UserStatus = "pending" | "approved" | "rejected" | "revoked";
export type UserRole = "user" | "admin";
export type PlanId = "basico" | "premium";

export interface UserRow {
  id: number;
  email: string;
  name: string;
  password_hash: string;
  status: UserStatus;
  role: UserRole;
  plan: PlanId;
  plan_expires_at: string | null;
  note: string | null;
  created_at: string;
  approved_at: string | null;
}

export interface SolutionRow {
  id: number;
  user_id: number;
  created_at: string;
  area: string;
  enunciado: string;
  result_json: string;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    role TEXT NOT NULL DEFAULT 'user',
    plan TEXT NOT NULL DEFAULT 'basico',
    plan_expires_at TEXT,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    approved_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS solutions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    area TEXT NOT NULL DEFAULT '',
    enunciado TEXT NOT NULL DEFAULT '',
    result_json TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_solutions_user ON solutions(user_id, created_at)`,
];

const g = globalThis as unknown as { __smpClient?: Client; __smpReady?: Promise<void> };

/**
 * Cliente libSQL. En producción (Vercel) apunta a Turso con TURSO_DATABASE_URL + TURSO_AUTH_TOKEN.
 * En local, sin esas variables, usa un archivo SQLite en ./data/solver.db.
 */
async function client(): Promise<Client> {
  if (!g.__smpClient) {
    const url = process.env.TURSO_DATABASE_URL || "file:./data/solver.db";
    if (url.startsWith("file:")) {
      const { mkdirSync } = await import("node:fs");
      const { dirname } = await import("node:path");
      mkdirSync(dirname(url.slice("file:".length)), { recursive: true });
    }
    g.__smpClient = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  const c = g.__smpClient;
  g.__smpReady ??= c.batch(SCHEMA, "write").then(() => undefined);
  try {
    await g.__smpReady;
  } catch (err) {
    g.__smpReady = undefined; // reintentar en la siguiente petición
    throw err;
  }
  return c;
}

async function all<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const rs = await (await client()).execute({ sql, args });
  return rs.rows.map((r) => {
    const o: Record<string, unknown> = {};
    for (const col of rs.columns) {
      const v = r[col];
      o[col] = typeof v === "bigint" ? Number(v) : v;
    }
    return o as T;
  });
}

async function one<T>(sql: string, args: InValue[] = []): Promise<T | undefined> {
  return (await all<T>(sql, args))[0];
}

async function run(sql: string, args: InValue[] = []): Promise<number> {
  const rs = await (await client()).execute({ sql, args });
  return Number(rs.lastInsertRowid ?? 0);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  return one<UserRow>("SELECT * FROM users WHERE email = ?", [normalizeEmail(email)]);
}

export async function findUserById(id: number): Promise<UserRow | undefined> {
  return one<UserRow>("SELECT * FROM users WHERE id = ?", [id]);
}

export async function createUser(input: {
  email: string;
  name: string;
  passwordHash: string;
  status: UserStatus;
  role: UserRole;
}): Promise<UserRow> {
  const id = await run(
    `INSERT INTO users (email, name, password_hash, status, role, approved_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      normalizeEmail(input.email),
      input.name,
      input.passwordHash,
      input.status,
      input.role,
      input.status === "approved" ? new Date().toISOString() : null,
    ],
  );
  return (await findUserById(id))!;
}

export async function listUsers(): Promise<UserRow[]> {
  return all<UserRow>(
    `SELECT * FROM users ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC`,
  );
}

export async function updateUserAccess(
  id: number,
  changes: { status?: UserStatus; plan?: PlanId; plan_expires_at?: string | null; note?: string | null },
): Promise<UserRow | undefined> {
  const current = await findUserById(id);
  if (!current) return undefined;
  const next = { ...current, ...changes };
  const approvedAt =
    changes.status === "approved" && current.status !== "approved" ? new Date().toISOString() : current.approved_at;
  await run(`UPDATE users SET status = ?, plan = ?, plan_expires_at = ?, note = ?, approved_at = ? WHERE id = ?`, [
    next.status,
    next.plan,
    next.plan_expires_at,
    next.note,
    approvedAt,
    id,
  ]);
  return findUserById(id);
}

export async function countSolutionsToday(userId: number): Promise<number> {
  const row = await one<{ n: number }>(
    `SELECT COUNT(*) AS n FROM solutions WHERE user_id = ? AND created_at >= datetime('now', 'start of day')`,
    [userId],
  );
  return row?.n ?? 0;
}

export async function saveSolution(userId: number, area: string, enunciado: string, result: unknown): Promise<number> {
  return run(`INSERT INTO solutions (user_id, area, enunciado, result_json) VALUES (?, ?, ?, ?)`, [
    userId,
    area,
    enunciado,
    JSON.stringify(result),
  ]);
}

export async function listSolutions(userId: number, limit = 50): Promise<Omit<SolutionRow, "result_json">[]> {
  return all(
    `SELECT id, user_id, created_at, area, enunciado FROM solutions WHERE user_id = ? ORDER BY id DESC LIMIT ?`,
    [userId, limit],
  );
}

export async function getSolution(userId: number, id: number): Promise<SolutionRow | undefined> {
  return one<SolutionRow>(`SELECT * FROM solutions WHERE id = ? AND user_id = ?`, [id, userId]);
}

export async function usageStats(): Promise<{
  users: number;
  pending: number;
  approved: number;
  premium: number;
  solutionsToday: number;
}> {
  const row = await one<{ users: number; pending: number; approved: number; premium: number; solutionsToday: number }>(
    `SELECT
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM users WHERE status = 'pending') AS pending,
       (SELECT COUNT(*) FROM users WHERE status = 'approved') AS approved,
       (SELECT COUNT(*) FROM users WHERE status = 'approved' AND plan = 'premium') AS premium,
       (SELECT COUNT(*) FROM solutions WHERE created_at >= datetime('now', 'start of day')) AS solutionsToday`,
  );
  return row!;
}
