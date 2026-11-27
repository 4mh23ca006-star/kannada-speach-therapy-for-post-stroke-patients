import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawn } from "child_process";
import { sqlite, initSqliteDatabase, DB_PATH } from "./sqlite-db.ts";

dotenv.config();

// Ensure SQLite database & tables are initialized immediately on boot
initSqliteDatabase();

process.on("uncaughtException", (err) => {
  console.error("⚠️ Process caught uncaughtException:", err.message);
});
process.on("unhandledRejection", (reason: any) => {
  console.error("⚠️ Process caught unhandledRejection:", reason?.message || reason);
});

const app = express();
const PORT = parseInt(process.env.PORT || "3001", 10);
const configuredJwtSecret = process.env.JWT_SECRET?.trim();
if (process.env.NODE_ENV === "production" && !configuredJwtSecret) {
  throw new Error("JWT_SECRET must be set in production.");
}
const JWT_SECRET =
  configuredJwtSecret || "kannada-speak-aid-prod-secret-9b2f6c8e1a4d7e0f2b5a8c1d3e7f9a2b";

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Proxy /vowel-api calls to Python Vowel Service
const VOWEL_SERVICE_URL = process.env.VOWEL_SERVICE_URL || "http://127.0.0.1:8000";
app.use("/vowel-api", async (req, res) => {
  try {
    const targetUrl = `${VOWEL_SERVICE_URL}${req.url}`;
    const headers = { ...req.headers };
    delete headers.host;

    const options: RequestInit = {
      method: req.method,
      headers: headers as Record<string, string>,
    };
    if (["POST", "PUT", "PATCH"].includes(req.method) && req.body) {
      options.body = JSON.stringify(req.body);
    }

    const response = await fetch(targetUrl, options);
    const contentType = response.headers.get("content-type");
    res.status(response.status);
    if (contentType) res.setHeader("content-type", contentType);
    const data = await response.arrayBuffer();
    res.send(Buffer.from(data));
  } catch (err: any) {
    res.status(502).json({ error: "Vowel AI Service unreachable", details: err.message });
  }
});

// ─────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────
const __filename_local = fileURLToPath(import.meta.url);
const __dirname_local = path.dirname(__filename_local);

function parseMeta(raw: any): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return raw;
}

const JSON_FIELDS = new Set([
  "raw_user_meta_data",
  "tips",
  "word_diff",
  "grammar_issues",
  "responses",
  "days",
  "meta",
  "next_steps_en",
  "next_steps_kn",
  "payload",
]);

function formatRow(row: any): any {
  if (!row || typeof row !== "object") return row;
  const out: Record<string, any> = { ...row };
  for (const [key, val] of Object.entries(out)) {
    if (JSON_FIELDS.has(key) && typeof val === "string") {
      try {
        out[key] = JSON.parse(val);
      } catch {}
    } else if (
      (key === "is_correct" ||
        key === "signed" ||
        key === "active" ||
        key.endsWith("_enabled")) &&
      typeof val === "number"
    ) {
      out[key] = Boolean(val);
    }
  }
  return out;
}

function buildUserObj(u: { id: string; email: string; raw_user_meta_data: any; created_at?: string; updated_at?: string }) {
  const metadata = parseMeta(u.raw_user_meta_data);
  return {
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email: u.email,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: metadata,
    created_at: u.created_at || new Date().toISOString(),
    updated_at: u.updated_at || new Date().toISOString(),
  };
}

function buildTokenResponse(userId: string, email: string, role: string, userObj: any) {
  const token = jwt.sign(
    { id: userId, email, role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
  return {
    access_token: token,
    token_type: "bearer",
    expires_in: 604800,
    refresh_token: token,
    user: userObj,
  };
}

function authenticateToken(req: any, res: Response, next: any) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token)
    return res.status(401).json({ error: "Missing authorization token" });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: "Invalid token" });
    req.user = user;
    next();
  });
}

type Role = "patient" | "therapist";

function currentRole(userId: string): Role {
  const row: any = sqlite.prepare("SELECT role FROM user_roles WHERE user_id = ? LIMIT 1").get(userId);
  return row?.role === "therapist" ? "therapist" : "patient";
}

function canAccessPatient(patientId: string, userId: string, role: Role): boolean {
  if (role === "patient") return patientId === userId;
  const row = sqlite.prepare("SELECT id FROM patients WHERE id = ? AND assigned_therapist_id = ?").get(patientId, userId);
  return !!row;
}

// ─────────────────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────────────────
app.all("/health", (_req: Request, res: Response) => {
  const countRow: any = sqlite.prepare("SELECT COUNT(*) as cnt FROM users").get();
  res.json({
    status: "ok",
    database: "connected",
    storage: "sqlite",
    database_file: DB_PATH,
    users_stored: countRow?.cnt || 0,
    timestamp: new Date().toISOString(),
  });
});

// ─────────────────────────────────────────────────────────
// AUTH: Sign Up  →  POST /auth/v1/signup
// ─────────────────────────────────────────────────────────
app.post("/auth/v1/signup", async (req: Request, res: Response) => {
  const { email, password, data } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: { message: "Email and password are required" } });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const requestedRole = data?.role === "therapist" ? "therapist" : "patient";
  if (requestedRole === "therapist" && process.env.THERAPIST_SIGNUP_ENABLED === "false") {
    return res.status(403).json({ error: { message: "Therapist registration is invitation-only. Ask an administrator for an account." } });
  }
  const role = requestedRole;
  const name = data?.name || email.split("@")[0];
  const userId = crypto.randomUUID();
  const now = new Date().toISOString();

  const existing = sqlite.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);
  if (existing) {
    return res.status(400).json({ error: { message: "User already registered" } });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const metaJson = JSON.stringify({ name, role });

  const signupTx = sqlite.transaction(() => {
    sqlite.prepare(`
      INSERT INTO users (id, email, encrypted_password, raw_user_meta_data, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, normalizedEmail, hashedPassword, metaJson, now, now);

    sqlite.prepare(`
      INSERT OR IGNORE INTO user_roles (user_id, role, created_at)
      VALUES (?, ?, ?)
    `).run(userId, role, now);

    if (role === "patient") {
      sqlite.prepare(`
        INSERT OR IGNORE INTO patients (id, name, email, condition, preferred_language, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'kn', ?, ?)
      `).run(userId, name, normalizedEmail, "Post-stroke aphasia", now, now);
    } else if (role === "therapist") {
      sqlite.prepare(`
        INSERT OR IGNORE INTO therapist_profiles (id, name, email, role, created_at, updated_at)
        VALUES (?, ?, ?, 'Speech-Language Pathologist', ?, ?)
      `).run(userId, name, normalizedEmail, now, now);
      sqlite.prepare(`
        INSERT OR IGNORE INTO therapist_directory (id, name, role, updated_at)
        VALUES (?, ?, 'Speech-Language Pathologist', ?)
      `).run(userId, name, now);
    }

    sqlite.prepare(`
      INSERT INTO auth_events (id, user_id, event_type, created_at)
      VALUES (?, ?, 'signup', ?)
    `).run(crypto.randomUUID(), userId, now);
  });

  signupTx();

  console.log(`[auth] User registered: ${normalizedEmail} (${role})`);
  const userObj = buildUserObj({ id: userId, email: normalizedEmail, raw_user_meta_data: { name, role }, created_at: now, updated_at: now });
  return res.json(buildTokenResponse(userId, normalizedEmail, role, userObj));
});

// ─────────────────────────────────────────────────────────
// AUTH: Login / Token refresh  →  POST /auth/v1/token
// ─────────────────────────────────────────────────────────
app.post("/auth/v1/token", async (req: Request, res: Response) => {
  const grantType = (req.query.grant_type as string) || req.body.grant_type || "password";

  // ── Handle refresh_token grant ──
  if (grantType === "refresh_token") {
    const refreshToken = req.body.refresh_token;
    if (!refreshToken) {
      return res.status(400).json({ error: { message: "Refresh token is required" } });
    }
    try {
      const decoded: any = jwt.verify(refreshToken, JWT_SECRET);
      const u: any = sqlite.prepare("SELECT id, email, raw_user_meta_data, created_at, updated_at FROM users WHERE id = ?").get(decoded.id);

      if (!u) {
        return res.status(400).json({ error: { message: "User not found" } });
      }

      const metadata = parseMeta(u.raw_user_meta_data);
      const role = (metadata as any).role || "patient";
      const userObj = buildUserObj(u);
      return res.json(buildTokenResponse(u.id, u.email, role, userObj));
    } catch {
      return res.status(401).json({ error: { message: "Invalid or expired refresh token" } });
    }
  }

  // ── Handle password grant (normal login) ──
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: { message: "Email and password are required" } });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const user: any = sqlite.prepare("SELECT * FROM users WHERE email = ?").get(normalizedEmail);

  if (!user || !user.encrypted_password) {
    return res.status(400).json({ error: { message: "Invalid login credentials" } });
  }

  const valid = await bcrypt.compare(password, user.encrypted_password);
  if (!valid) {
    return res.status(400).json({ error: { message: "Invalid login credentials" } });
  }

  const metadata = parseMeta(user.raw_user_meta_data);
  const role = (metadata as any).role || "patient";

  try {
    sqlite.prepare("INSERT INTO auth_events (id, user_id, event_type) VALUES (?, ?, 'login')").run(crypto.randomUUID(), user.id);
  } catch {}

  console.log(`[auth] User logged in: ${normalizedEmail}`);
  const userObj = buildUserObj(user);
  return res.json(buildTokenResponse(user.id, user.email, role, userObj));
});

// ─────────────────────────────────────────────────────────
// AUTH: Get current user  →  GET /auth/v1/user
// ─────────────────────────────────────────────────────────
app.get("/auth/v1/user", authenticateToken, (req: any, res: Response) => {
  const userRes: any = sqlite.prepare("SELECT id, email, raw_user_meta_data, created_at, updated_at FROM users WHERE id = ?").get(req.user.id);
  if (userRes) {
    return res.json(buildUserObj(userRes));
  }
  return res.json({
    id: req.user.id,
    aud: "authenticated",
    role: "authenticated",
    email: req.user.email,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: { name: req.user.email?.split("@")[0] || "User", role: req.user.role || "patient" },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
});

// ─────────────────────────────────────────────────────────
// AUTH: Update user metadata  →  PUT /auth/v1/user
// ─────────────────────────────────────────────────────────
app.put("/auth/v1/user", authenticateToken, async (req: any, res: Response) => {
  const { data, password } = req.body;

  if (password !== undefined && (typeof password !== "string" || password.length < 8)) {
    return res.status(400).json({ error: { message: "Password must be at least 8 characters." } });
  }

  const existing: any = sqlite.prepare("SELECT raw_user_meta_data FROM users WHERE id = ?").get(req.user.id);
  if (existing) {
    const current = parseMeta(existing.raw_user_meta_data);
    const merged = { ...current, ...(data || {}) };
    const now = new Date().toISOString();

    if (password) {
      const encryptedPassword = await bcrypt.hash(password, 10);
      sqlite.prepare("UPDATE users SET raw_user_meta_data = ?, encrypted_password = ?, updated_at = ? WHERE id = ?")
        .run(JSON.stringify(merged), encryptedPassword, now, req.user.id);
    } else {
      sqlite.prepare("UPDATE users SET raw_user_meta_data = ?, updated_at = ? WHERE id = ?")
        .run(JSON.stringify(merged), now, req.user.id);
    }

    const updated: any = sqlite.prepare("SELECT id, email, raw_user_meta_data, created_at, updated_at FROM users WHERE id = ?").get(req.user.id);
    return res.json(buildUserObj(updated));
  }

  return res.status(404).json({ error: "User not found" });
});

// ─────────────────────────────────────────────────────────
// AUTH: Sign out  →  POST /auth/v1/logout
// ─────────────────────────────────────────────────────────
app.post("/auth/v1/logout", (_req: Request, res: Response) => {
  res.json({ message: "Logged out" });
});

// ─────────────────────────────────────────────────────────
// AUTH: Password recovery / direct reset  →  POST /auth/v1/recover
// ─────────────────────────────────────────────────────────
app.post("/auth/v1/recover", async (req: Request, res: Response) => {
  const { email, password, newPassword } = req.body;
  if (!email) {
    return res.status(400).json({ error: { message: "Email is required" } });
  }
  const normalizedEmail = email.toLowerCase().trim();
  const targetPassword = password || newPassword;

  const user: any = sqlite.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);

  if (targetPassword) {
    if (typeof targetPassword !== "string" || targetPassword.length < 6) {
      return res.status(400).json({ error: { message: "Password must be at least 6 characters long." } });
    }

    if (!user) {
      return res.status(404).json({
        error: { message: "No account found with this email address. Please check your spelling or sign up." },
      });
    }

    const hashedPassword = await bcrypt.hash(targetPassword, 10);
    sqlite.prepare("UPDATE users SET encrypted_password = ?, updated_at = ? WHERE email = ?")
      .run(hashedPassword, new Date().toISOString(), normalizedEmail);

    console.log(`[auth] Password reset successfully for ${normalizedEmail}`);
    return res.json({
      ok: true,
      message: "Password reset successfully! You can now log in with your new password.",
      email: normalizedEmail,
    });
  }

  if (!user) {
    return res.status(404).json({ error: { message: "No account found with this email address." } });
  }

  return res.json({
    ok: true,
    exists: true,
    message: "Account verified. Please enter your new password.",
  });
});

// ─────────────────────────────────────────────────────────
// RPC: ensure_patient_profile  →  POST /rest/v1/rpc/ensure_patient_profile
// ─────────────────────────────────────────────────────────
app.post(
  "/rest/v1/rpc/ensure_patient_profile",
  authenticateToken,
  (req: any, res: Response) => {
    try {
      const userId = req.user.id;
      const name = req.body._name || req.user.email?.split("@")[0] || "User";

      sqlite.prepare("INSERT OR IGNORE INTO user_roles (user_id, role) VALUES (?, 'patient')").run(userId);

      const existingUser: any = sqlite.prepare("SELECT email FROM users WHERE id = ?").get(userId);
      const email = existingUser?.email || "";
      const now = new Date().toISOString();

      sqlite.prepare(`
        INSERT INTO patients (id, name, email, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = COALESCE(NULLIF(excluded.name, ''), patients.name),
          email = COALESCE(NULLIF(excluded.email, ''), patients.email),
          updated_at = excluded.updated_at
      `).run(userId, name, email, now);

      return res.json(null);
    } catch (err: any) {
      console.error("ensure_patient_profile error:", err);
      return res.status(500).json({ error: err.message });
    }
  }
);

// ─────────────────────────────────────────────────────────
// Public: Therapist Directory  →  GET /rest/v1/therapist_directory
// ─────────────────────────────────────────────────────────
app.get("/rest/v1/therapist_directory", (_req: Request, res: Response) => {
  const rows = sqlite.prepare("SELECT * FROM therapist_directory ORDER BY name ASC").all();
  return res.json(rows.map(formatRow));
});

// ─────────────────────────────────────────────────────────
// Generic REST API  →  /rest/v1/:table
// Supports GET (with query filters), POST, PATCH, DELETE
// ─────────────────────────────────────────────────────────
const ALLOWED_TABLES = new Set([
  "user_roles",
  "patients",
  "therapy_sessions",
  "speech_attempts",
  "therapist_profiles",
  "therapist_directory",
  "appointments",
  "secure_messages",
  "messages",
  "soap_notes",
  "intake_assessments",
  "practice_words",
  "practice_plans",
  "reminders",
  "agent_insights",
  "therapist_assessments",
  "assessments",
  "notifications",
  "notification_preferences",
  "notification_templates",
]);

const FILTER_COLUMNS: Record<string, string[]> = {
  patients: ["id", "email", "assigned_therapist_id"],
  therapy_sessions: ["patient_id", "therapist_id", "status", "id"],
  speech_attempts: ["patient_id", "session_id", "exercise_id", "id"],
  appointments: ["patient_id", "therapist_id", "status", "id"],
  soap_notes: ["patient_id", "therapist_id", "appointment_id", "id"],
  intake_assessments: ["patient_id", "assessment_type", "id"],
  secure_messages: ["patient_id", "sender_id", "id"],
  messages: ["sender_id", "receiver_id", "id"],
  practice_words: ["created_by", "target_patient_id", "id"],
  practice_plans: ["patient_id", "therapist_id", "active", "id"],
  reminders: ["patient_id", "kind", "id"],
  agent_insights: ["patient_id", "agent_kind", "id"],
  therapist_assessments: ["patient_id", "therapist_id", "id"],
  assessments: ["patient_id", "therapist_id", "id"],
  notifications: ["user_id", "kind", "id"],
  notification_preferences: ["user_id"],
  notification_templates: ["therapist_id", "category", "severity", "id"],
  therapist_profiles: ["id", "email"],
  user_roles: ["user_id", "role"],
};

function scopeFor(table: string, userId: string, role: Role) {
  if (table === "therapist_directory") return { sql: "1 = 1", values: [] as string[] };
  if (table === "user_roles") return { sql: 'user_id = ?', values: [userId] };
  if (table === "notifications" || table === "notification_preferences") {
    return { sql: 'user_id = ?', values: [userId] };
  }
  if (table === "messages") {
    return { sql: '(sender_id = ? OR receiver_id = ?)', values: [userId, userId] };
  }
  if (role === "patient") {
    if (table === "patients") return { sql: 'id = ?', values: [userId] };
    if (table === "therapist_profiles") {
      return { sql: 'id = (SELECT assigned_therapist_id FROM patients WHERE id = ?)', values: [userId] };
    }
    if (table === "practice_words") return { sql: '(created_by = ? OR target_patient_id = ?)', values: [userId, userId] };
    if (table === "notification_templates") return { sql: "1 = 0", values: [] as string[] };
    return { sql: 'patient_id = ?', values: [userId] };
  }

  if (table === "patients") return { sql: 'assigned_therapist_id = ?', values: [userId] };
  if (table === "therapist_profiles") return { sql: 'id = ?', values: [userId] };
  if (table === "notification_templates") return { sql: 'therapist_id = ?', values: [userId] };
  if (table === "practice_words") {
    return {
      sql: '(created_by = ? OR target_patient_id IN (SELECT id FROM patients WHERE assigned_therapist_id = ?))',
      values: [userId, userId],
    };
  }
  return {
    sql: 'patient_id IN (SELECT id FROM patients WHERE assigned_therapist_id = ?)',
    values: [userId],
  };
}

function addFilter(conditions: string[], values: unknown[], key: string, raw: unknown) {
  if (typeof raw !== "string") return;
  const [operator, value] = raw.split(".", 2);
  if (operator === "eq") {
    conditions.push(`"${key}" = ?`);
    values.push(value);
  } else if (operator === "gte" || operator === "gt" || operator === "lte" || operator === "lt") {
    const op = { gte: ">=", gt: ">", lte: "<=", lt: "<" }[operator];
    conditions.push(`"${key}" ${op} ?`);
    values.push(value);
  } else if (operator === "in" && raw.startsWith("in.(") && raw.endsWith(")")) {
    const items = raw.slice(4, -1).split(",").filter(Boolean);
    if (items.length) {
      conditions.push(`"${key}" IN (${items.map(() => "?").join(", ")})`);
      values.push(...items);
    }
  } else if (!raw.includes(".")) {
    conditions.push(`"${key}" = ?`);
    values.push(raw);
  }
}

function validateInsert(table: string, body: Record<string, unknown>, userId: string, role: Role) {
  if (table === "therapist_directory" || table === "user_roles") throw new Error("This resource is read-only");
  if (table === "patients") {
    if (role !== "patient" || (body.id && body.id !== userId)) throw new Error("Not allowed to create this patient profile");
    body.id = userId;
    return;
  }
  if (table === "notifications" || table === "notification_preferences") {
    if (body.user_id && body.user_id !== userId) throw new Error("Not allowed to create notifications for another user");
    body.user_id = userId;
    return;
  }
  if (table === "messages") {
    if (body.sender_id && body.sender_id !== userId) throw new Error("Sender must match the signed-in user");
    body.sender_id = userId;
    return;
  }
  if (table === "therapist_profiles" || table === "notification_templates") {
    if (role !== "therapist") throw new Error("Therapist access is required");
    const key = table === "therapist_profiles" ? "id" : "therapist_id";
    if (body[key] && body[key] !== userId) throw new Error("Not allowed to write another therapist's data");
    body[key] = userId;
    return;
  }
  if (table === "practice_words" && body.created_by && body.created_by !== userId) throw new Error("Creator must match the signed-in user");
  if (table === "practice_words") body.created_by = userId;
  const patientId = body.patient_id || (table === "practice_words" ? body.target_patient_id : undefined);
  if (!patientId && role === "patient") {
    if (table === "practice_words") body.target_patient_id = userId;
    else body.patient_id = userId;
  }
  const effectivePatientId = String(patientId || body.patient_id || "");
  if (!effectivePatientId || !canAccessPatient(effectivePatientId, userId, role)) throw new Error("Not allowed to access this patient's data");
  if (role === "therapist" && "therapist_id" in body) body.therapist_id = userId;
}

app.all("/rest/v1/:table", authenticateToken, (req: any, res: Response) => {
  const table = req.params.table;
  const method = req.method;

  if (!ALLOWED_TABLES.has(table)) {
    return res.status(400).json({ error: `Table '${table}' not exposed` });
  }

  const role = currentRole(req.user.id);

  try {
    const scope = scopeFor(table, req.user.id, role);

    // ── GET ──────────────────────────────────────────────
    if (method === "GET") {
      const allowedFilters = FILTER_COLUMNS[table] || [];
      const conditions: string[] = [];
      const values: any[] = [];

      for (const [key, val] of Object.entries(req.query)) {
        if (allowedFilters.includes(key) && val !== undefined) {
          addFilter(conditions, values, key, val);
        }
      }

      const requestedLimit = req.query.limit ? parseInt(req.query.limit as string, 10) : 200;
      const limitParam = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 500) : 200;
      const orderParam = req.query.order as string | undefined;
      let orderClause = "created_at DESC";
      if (orderParam) {
        const [col, dir] = orderParam.split(".");
        const safeDir = dir?.toLowerCase() === "asc" ? "ASC" : "DESC";
        if (/^[a-z_]+$/i.test(col)) {
          orderClause = `"${col}" ${safeDir}`;
        }
      }

      conditions.push(scope.sql);
      values.push(...scope.values);
      const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const query = `SELECT * FROM "${table}" ${whereClause} ORDER BY ${orderClause} LIMIT ?`;
      values.push(limitParam);

      const rows: any[] = sqlite.prepare(query).all(values);
      return res.json(rows.map(formatRow));
    }

    // ── POST ─────────────────────────────────────────────
    if (method === "POST") {
      const body = { ...req.body };
      validateInsert(table, body, req.user.id, role);

      if (!body.id) {
        body.id = crypto.randomUUID();
      }
      if (!body.created_at) {
        body.created_at = new Date().toISOString();
      }
      body.updated_at = new Date().toISOString();

      const keys = Object.keys(body);
      if (keys.length === 0 || keys.some((key) => !/^[a-z_]+$/i.test(key))) {
        return res.status(400).json({ error: "Invalid request fields" });
      }

      const values = Object.values(body).map((v) => {
        if (typeof v === "object" && v !== null) return JSON.stringify(v);
        if (typeof v === "boolean") return v ? 1 : 0;
        return v;
      });

      const cols = keys.map((k) => `"${k}"`).join(", ");
      const placeholders = keys.map(() => "?").join(", ");

      const isUpsert = String(req.headers.prefer || "").includes("resolution=merge-duplicates");

      if (isUpsert && body.id) {
        const updateKeys = keys.filter((k) => k !== "id");
        const updateClause = updateKeys.map((k) => `"${k}" = excluded."${k}"`).join(", ");
        const upsertQuery = `
          INSERT INTO "${table}" (${cols}) VALUES (${placeholders})
          ON CONFLICT(id) DO UPDATE SET ${updateClause}
        `;
        sqlite.prepare(upsertQuery).run(values);
      } else {
        const insertQuery = `INSERT INTO "${table}" (${cols}) VALUES (${placeholders})`;
        sqlite.prepare(insertQuery).run(values);
      }

      const inserted: any = sqlite.prepare(`SELECT * FROM "${table}" WHERE id = ?`).get(body.id);
      return res.status(201).json(formatRow(inserted) || body);
    }

    // ── PATCH ─────────────────────────────────────────────
    if (method === "PATCH") {
      const body = req.body;
      if (role === "patient" && ((body.patient_id && body.patient_id !== req.user.id) || (body.user_id && body.user_id !== req.user.id))) {
        return res.status(403).json({ error: "Not allowed to transfer another user's data" });
      }
      if (role === "therapist" && body.therapist_id && body.therapist_id !== req.user.id) {
        return res.status(403).json({ error: "Not allowed to transfer another therapist's data" });
      }
      const allowedFilters = FILTER_COLUMNS[table] || ["id"];
      const conditions: string[] = [];
      const whereValues: any[] = [];

      for (const [key, val] of Object.entries(req.query)) {
        if (allowedFilters.includes(key) && val !== undefined) {
          addFilter(conditions, whereValues, key, val);
        }
      }

      if (conditions.length === 0) {
        return res.status(400).json({ error: "PATCH requires at least one filter in query string" });
      }

      const updateData = { ...body, updated_at: new Date().toISOString() };
      const setKeys = Object.keys(updateData);
      if (setKeys.length === 0 || setKeys.some((key) => !/^[a-z_]+$/i.test(key))) {
        return res.status(400).json({ error: "Invalid request fields" });
      }
      const setValues = Object.values(updateData).map((v) => {
        if (typeof v === "object" && v !== null) return JSON.stringify(v);
        if (typeof v === "boolean") return v ? 1 : 0;
        return v;
      });
      const setClause = setKeys.map((k) => `"${k}" = ?`).join(", ");

      const updateQuery = `UPDATE "${table}" SET ${setClause} WHERE ${[...conditions, scope.sql].join(" AND ")}`;
      sqlite.prepare(updateQuery).run([...setValues, ...whereValues, ...scope.values]);

      const updatedRows: any[] = sqlite.prepare(`SELECT * FROM "${table}" WHERE ${[...conditions, scope.sql].join(" AND ")}`).all([...whereValues, ...scope.values]);
      return res.json(updatedRows.map(formatRow));
    }

    // ── DELETE ────────────────────────────────────────────
    if (method === "DELETE") {
      const allowedFilters = FILTER_COLUMNS[table] || ["id"];
      const conditions: string[] = [];
      const whereValues: any[] = [];

      for (const [key, val] of Object.entries(req.query)) {
        if (allowedFilters.includes(key) && val !== undefined) {
          addFilter(conditions, whereValues, key, val);
        }
      }

      if (conditions.length === 0) {
        return res.status(400).json({ error: "DELETE requires at least one filter in query string" });
      }

      const deleteQuery = `DELETE FROM "${table}" WHERE ${[...conditions, scope.sql].join(" AND ")}`;
      sqlite.prepare(deleteQuery).run([...whereValues, ...scope.values]);
      return res.json({ message: "Deleted successfully" });
    }

    return res.status(405).json({ error: `Method ${method} not implemented` });
  } catch (err: any) {
    console.error(`Error on /rest/v1/${table} [${method}]:`, err);
    return res.status(500).json({ error: err.message });
  }
});

async function ensurePythonVowelService() {
  try {
    const res = await fetch("http://127.0.0.1:8000/health", { signal: AbortSignal.timeout(1000) });
    if (res.ok) {
      console.log("║   Vowel AI:   Python service running on :8000 ✓  ║");
      return;
    }
  } catch {}

  const projectRootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const vowelDir = path.resolve(projectRootDir, "src/components/vowel-service");
  const modelPath = path.join(vowelDir, "vowel_model.joblib");
  const venvWin = path.join(projectRootDir, ".venv", "Scripts", "python.exe");
  const venvLinux = path.join(projectRootDir, ".venv", "bin", "python");
  const optVenv = "/opt/venv/bin/python";

  if (!fs.existsSync(modelPath)) {
    console.warn("⚠️ Vowel AI model not found; using the built-in browser acoustic engine.");
    return;
  }

  let pythonBin: string | null = null;
  if (process.env.PYTHON_BIN && fs.existsSync(process.env.PYTHON_BIN)) pythonBin = process.env.PYTHON_BIN;
  else if (fs.existsSync(venvWin)) pythonBin = venvWin;
  else if (fs.existsSync(venvLinux)) pythonBin = venvLinux;
  else if (fs.existsSync(optVenv)) pythonBin = optVenv;

  if (!pythonBin || !fs.existsSync(vowelDir)) {
    console.log("║   Vowel AI:   Using browser acoustic formant engine (built-in).  ║");
    return;
  }

  console.log("║   Vowel AI:   Starting Python service on :8000... ║");
  try {
    const pyProcess = spawn(pythonBin, ["-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", "8000"], {
      cwd: vowelDir,
      stdio: "inherit",
    });
    pyProcess.on("error", (err) => {
      console.warn("⚠️ Vowel AI background service skipped:", err.message);
    });
    pyProcess.on("exit", (code, signal) => {
      if (code !== 0) {
        console.warn(`⚠️ Vowel AI service exited (code=${code}, signal=${signal}).`);
      }
    });
    pyProcess.unref();
  } catch (err: any) {
    console.warn("⚠️ Could not spawn vowel service automatically:", err.message);
  }
}

// ─────────────────────────────────────────────────────────
// Serve static frontend files if built (e.g. dist/)
// ─────────────────────────────────────────────────────────
const distPath = path.join(__dirname_local, "..", "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/vowel") || req.path.startsWith("/auth") || req.path.startsWith("/rest")) {
      return next();
    }
    res.sendFile(path.join(distPath, "index.html"));
  });
}

// ─────────────────────────────────────────────────────────
// Start server
// ─────────────────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", async () => {
  await ensurePythonVowelService();
  console.log("");
  console.log("╔═══════════════════════════════════════════════════════════════╗");
  console.log("║   🏥  Kannada Speak Aid — Local Confidential Backend          ║");
  console.log(`║   Running on: http://localhost:${PORT}                           ║`);
  console.log("║   Storage:    SQLite (100% Private, Local Hospital Storage)  ║");
  console.log(`║   DB File:    ${DB_PATH.length > 45 ? '...' + DB_PATH.slice(-42) : DB_PATH.padEnd(45)} ║`);
  console.log("╚═══════════════════════════════════════════════════════════════╝");
  console.log("");
  console.log("✨ All data is stored locally and securely in database.sqlite.");
  console.log("📊 To view all tables and records visually:");
  console.log("   Open 'database.sqlite' in 'DB Browser for SQLite'");
  console.log("   OR run: npm run db:view in your terminal.");
  console.log("");
});
