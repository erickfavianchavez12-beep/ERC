import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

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

const globalForDb = globalThis as unknown as { __smpDb?: Database.Database };

function open(): Database.Database {
  const file = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "solver.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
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
    );
    CREATE TABLE IF NOT EXISTS solutions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      area TEXT NOT NULL DEFAULT '',
      enunciado TEXT NOT NULL DEFAULT '',
      result_json TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_solutions_user ON solutions(user_id, created_at);
  `);
  return db;
}

export function db(): Database.Database {
  if (!globalForDb.__smpDb) globalForDb.__smpDb = open();
  return globalForDb.__smpDb;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function findUserByEmail(email: string): UserRow | undefined {
  return db().prepare("SELECT * FROM users WHERE email = ?").get(normalizeEmail(email)) as UserRow | undefined;
}

export function findUserById(id: number): UserRow | undefined {
  return db().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
}

export function createUser(input: {
  email: string;
  name: string;
  passwordHash: string;
  status: UserStatus;
  role: UserRole;
}): UserRow {
  const info = db()
    .prepare(
      `INSERT INTO users (email, name, password_hash, status, role, approved_at)
       VALUES (?, ?, ?, ?, ?, CASE WHEN ? = 'approved' THEN datetime('now') END)`,
    )
    .run(normalizeEmail(input.email), input.name, input.passwordHash, input.status, input.role, input.status);
  return findUserById(Number(info.lastInsertRowid))!;
}

export function listUsers(): UserRow[] {
  return db()
    .prepare(
      `SELECT * FROM users ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC`,
    )
    .all() as UserRow[];
}

export function updateUserAccess(
  id: number,
  changes: { status?: UserStatus; plan?: PlanId; plan_expires_at?: string | null; note?: string | null },
): UserRow | undefined {
  const current = findUserById(id);
  if (!current) return undefined;
  const next = { ...current, ...changes };
  const approvedAt =
    changes.status === "approved" && current.status !== "approved"
      ? new Date().toISOString()
      : current.approved_at;
  db()
    .prepare(
      `UPDATE users SET status = ?, plan = ?, plan_expires_at = ?, note = ?, approved_at = ? WHERE id = ?`,
    )
    .run(next.status, next.plan, next.plan_expires_at, next.note, approvedAt, id);
  return findUserById(id);
}

export function countSolutionsToday(userId: number): number {
  const row = db()
    .prepare(`SELECT COUNT(*) AS n FROM solutions WHERE user_id = ? AND created_at >= datetime('now', 'start of day')`)
    .get(userId) as { n: number };
  return row.n;
}

export function saveSolution(userId: number, area: string, enunciado: string, result: unknown): number {
  const info = db()
    .prepare(`INSERT INTO solutions (user_id, area, enunciado, result_json) VALUES (?, ?, ?, ?)`)
    .run(userId, area, enunciado, JSON.stringify(result));
  return Number(info.lastInsertRowid);
}

export function listSolutions(userId: number, limit = 50): Omit<SolutionRow, "result_json">[] {
  return db()
    .prepare(`SELECT id, user_id, created_at, area, enunciado FROM solutions WHERE user_id = ? ORDER BY id DESC LIMIT ?`)
    .all(userId, limit) as Omit<SolutionRow, "result_json">[];
}

export function getSolution(userId: number, id: number): SolutionRow | undefined {
  return db().prepare(`SELECT * FROM solutions WHERE id = ? AND user_id = ?`).get(id, userId) as SolutionRow | undefined;
}

export function usageStats(): { users: number; pending: number; approved: number; premium: number; solutionsToday: number } {
  const d = db();
  const n = (sql: string) => (d.prepare(sql).get() as { n: number }).n;
  return {
    users: n(`SELECT COUNT(*) AS n FROM users`),
    pending: n(`SELECT COUNT(*) AS n FROM users WHERE status = 'pending'`),
    approved: n(`SELECT COUNT(*) AS n FROM users WHERE status = 'approved'`),
    premium: n(`SELECT COUNT(*) AS n FROM users WHERE status = 'approved' AND plan = 'premium'`),
    solutionsToday: n(`SELECT COUNT(*) AS n FROM solutions WHERE created_at >= datetime('now', 'start of day')`),
  };
}
