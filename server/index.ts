import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import mysql from "mysql2/promise";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawn } from "child_process";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET =
  process.env.JWT_SECRET || "kannada-speak-aid-local-secret-key-2026";

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be configured in production");
}

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:8080")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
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
// MySQL pool (may or may not be reachable)
// ─────────────────────────────────────────────────────────
const dbUrl = process.env.MYSQL_URL || process.env.MYSQLURL || process.env.DATABASE_URL;
const pool = dbUrl
  ? mysql.createPool(dbUrl)
  : mysql.createPool({
      host: process.env.MYSQLHOST || process.env.DB_HOST || "localhost",
      port: parseInt(process.env.MYSQLPORT || process.env.DB_PORT || "3306", 10),
      user: process.env.MYSQLUSER || process.env.DB_USER || "root",
      password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQLDATABASE || process.env.DB_NAME || "kannada_speak_aid",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

// ─────────────────────────────────────────────────────────
// In-memory user store with JSON file persistence
// Works as a fallback when MySQL is not running
// ─────────────────────────────────────────────────────────
const __filename_local = fileURLToPath(import.meta.url);
const __dirname_local = path.dirname(__filename_local);
const LOCAL_STORE_PATH = path.join(__dirname_local, "local_users.json");

interface LocalUser {
  id: string;
  email: string;
  encrypted_password: string;
  raw_user_meta_data: { name: string; role: string; [key: string]: any };
  created_at: string;
  updated_at: string;
}

interface LocalStore {
  users: LocalUser[];
  user_roles: { user_id: string; role: string }[];
  patients: Record<string, any>[];
  therapist_profiles: Record<string, any>[];
  auth_events: { id: string; user_id: string; event_type: string }[];
  tables: Record<string, Record<string, any>[]>;
}

function loadLocalStore(): LocalStore {
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      const raw = fs.readFileSync(LOCAL_STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (!parsed.tables) parsed.tables = {};
      return parsed;
    }
  } catch (e) {
    console.warn("⚠️ Could not load local store, starting fresh:", (e as Error).message);
  }
  return { users: [], user_roles: [], patients: [], therapist_profiles: [], auth_events: [], tables: {} };
}

function saveLocalStore(store: LocalStore) {
  try {
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch (e) {
    console.error("⚠️ Could not save local store:", (e as Error).message);
  }
}

const localStore: LocalStore = loadLocalStore();

/** Check if MySQL is reachable (cached for 10 seconds to avoid hammering) */
let _dbAvailable: boolean | null = null;
let _dbCheckTime = 0;
const DB_CHECK_TTL = 10_000; // 10 seconds

async function isDbAvailable(): Promise<boolean> {
  const now = Date.now();
  if (_dbAvailable !== null && (now - _dbCheckTime) < DB_CHECK_TTL) {
    return _dbAvailable;
  }
  try {
    await pool.query("SELECT 1");
    _dbAvailable = true;
  } catch {
    _dbAvailable = false;
  }
  _dbCheckTime = now;
  return _dbAvailable;
}

/** Force recheck on next call */
function invalidateDbCache() {
  _dbAvailable = null;
  _dbCheckTime = 0;
}

// ─────────────────────────────────────────────────────────
// Helper: JWT authentication middleware
// ─────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────
// Helper: parse safe metadata JSON
// ─────────────────────────────────────────────────────────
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

function databaseErrorMessage(err: unknown) {
  const code = typeof err === "object" && err !== null && "code" in err
    ? String((err as { code?: unknown }).code)
    : "";
  const nestedCodes = typeof err === "object" && err !== null && "errors" in err
    ? ((err as { errors?: Array<{ code?: unknown }> }).errors || []).map((entry) => String(entry.code || ""))
    : [];
  if (code === "ER_ACCESS_DENIED_ERROR") {
    return "Database login failed. Check DB_USER, DB_PASSWORD, and MySQL permissions in the server configuration.";
  }
  if (["ECONNREFUSED", "PROTOCOL_CONNECTION_LOST", "ER_CON_COUNT_ERROR"].includes(code) || nestedCodes.includes("ECONNREFUSED")) {
    return "Database is unavailable. Start MySQL and verify the database settings.";
  }
  const message = err instanceof Error ? err.message : "";
  return message || "Database request failed. Check the server log.";
}

// ─────────────────────────────────────────────────────────
// Helper: build user response object
// ─────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────────────────
app.get("/health", async (_req: Request, res: Response) => {
  const dbUp = await isDbAvailable();
  if (dbUp) {
    try {
      const [rows]: any = await pool.query("SELECT NOW() as now");
      return res.json({ status: "ok", database: "connected", storage: "mysql", timestamp: rows[0].now });
    } catch (err: any) {
      invalidateDbCache();
    }
  }
  res.json({
    status: "ok",
    database: "offline",
    storage: "local-json",
    users_stored: localStore.users.length,
    message: "Running with local file storage. MySQL is not required.",
  });
});

// ─────────────────────────────────────────────────────────
// AUTH: Sign Up  →  POST /auth/v1/signup
// ─────────────────────────────────────────────────────────
app.post("/auth/v1/signup", async (req: Request, res: Response) => {
  const { email, password, data } = req.body;
  if (!email || !password) {
    return res
      .status(400)
      .json({ error: { message: "Email and password are required" } });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const requestedRole = data?.role === "therapist" ? "therapist" : "patient";
  if (requestedRole === "therapist" && process.env.THERAPIST_SIGNUP_ENABLED !== "true") {
    return res.status(403).json({ error: { message: "Therapist registration is invitation-only. Ask an administrator for an account." } });
  }
  const role = requestedRole;
  const name = data?.name || email.split("@")[0];
  const userId = crypto.randomUUID();
  const now = new Date().toISOString();

  const dbUp = await isDbAvailable();

  if (dbUp) {
    try {
      const [existing]: any = await pool.query(
        "SELECT id FROM users WHERE email = ?",
        [normalizedEmail]
      );
      if (existing.length > 0) {
        return res
          .status(400)
          .json({ error: { message: "User already registered" } });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await pool.query(
        `INSERT INTO users (id, email, encrypted_password, raw_user_meta_data)
         VALUES (?, ?, ?, ?)`,
        [userId, normalizedEmail, hashedPassword, JSON.stringify({ name, role })]
      );

      await pool.query(
        `INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, ?)`,
        [userId, role]
      );

      if (role === "patient") {
        await pool.query(
          `INSERT IGNORE INTO patients (id, name, email, \`condition\`) VALUES (?, ?, ?, ?)`,
          [userId, name, normalizedEmail, "Post-stroke aphasia"]
        );
      } else if (role === "therapist") {
        await pool.query(
          `INSERT IGNORE INTO therapist_profiles (id, name, email, role) VALUES (?, ?, ?, ?)`,
          [userId, name, normalizedEmail, "Speech-Language Pathologist"]
        );
        await pool.query(
          `INSERT IGNORE INTO therapist_directory (id, name, role) VALUES (?, ?, ?)`,
          [userId, name, "Speech-Language Pathologist"]
        );
      }

      await pool.query(
        "INSERT INTO auth_events (id, user_id, event_type) VALUES (?, ?, 'signup')",
        [crypto.randomUUID(), userId]
      );

      const userObj = buildUserObj({ id: userId, email: normalizedEmail, raw_user_meta_data: { name, role }, created_at: now, updated_at: now });
      return res.json(buildTokenResponse(userId, normalizedEmail, role, userObj));
    } catch (err: any) {
      console.error("Signup error (MySQL), falling back to local store:", err.message);
      invalidateDbCache();
      // Fall through to local store
    }
  }

  // ── Local store fallback ──
  const existingLocal = localStore.users.find(u => u.email === normalizedEmail);
  if (existingLocal) {
    return res
      .status(400)
      .json({ error: { message: "User already registered" } });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const localUser: LocalUser = {
    id: userId,
    email: normalizedEmail,
    encrypted_password: hashedPassword,
    raw_user_meta_data: { name, role },
    created_at: now,
    updated_at: now,
  };
  localStore.users.push(localUser);
  localStore.user_roles.push({ user_id: userId, role });

  if (role === "patient") {
    localStore.patients.push({ id: userId, name, email: normalizedEmail, condition: "Post-stroke aphasia", created_at: now, updated_at: now });
  } else if (role === "therapist") {
    localStore.therapist_profiles.push({ id: userId, name, email: normalizedEmail, role: "Speech-Language Pathologist", created_at: now, updated_at: now });
  }

  localStore.auth_events.push({ id: crypto.randomUUID(), user_id: userId, event_type: "signup" });
  saveLocalStore(localStore);

  console.log(`[local-store] User signed up: ${normalizedEmail} (${role})`);
  const userObj = buildUserObj(localUser);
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

      // Try MySQL first
      const dbUp = await isDbAvailable();
      let u: any = null;

      if (dbUp) {
        try {
          const [userRes]: any = await pool.query(
            "SELECT id, email, raw_user_meta_data, created_at, updated_at FROM users WHERE id = ?",
            [decoded.id]
          );
          if (userRes.length > 0) u = userRes[0];
        } catch {
          invalidateDbCache();
        }
      }

      // Fallback to local store
      if (!u) {
        const localUser = localStore.users.find(usr => usr.id === decoded.id);
        if (localUser) u = localUser;
      }

      if (!u) {
        return res.status(400).json({ error: { message: "User not found" } });
      }

      const metadata = parseMeta(u.raw_user_meta_data);
      const role = (metadata as any).role || "patient";
      const userObj = buildUserObj(u);
      return res.json(buildTokenResponse(u.id, u.email, role, userObj));
    } catch (err: any) {
      return res.status(401).json({ error: { message: "Invalid or expired refresh token" } });
    }
  }

  // ── Handle password grant (normal login) ──
  const { email, password } = req.body;
  if (!email || !password) {
    return res
      .status(400)
      .json({ error: { message: "Email and password are required" } });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const dbUp = await isDbAvailable();

  if (dbUp) {
    try {
      const [userRes]: any = await pool.query(
        "SELECT * FROM users WHERE email = ?",
        [normalizedEmail]
      );
      if (userRes.length > 0) {
        const user = userRes[0];
        const valid = await bcrypt.compare(password, user.encrypted_password);
        if (!valid) {
          return res
            .status(400)
            .json({ error: { message: "Invalid login credentials" } });
        }

        const metadata = parseMeta(user.raw_user_meta_data);
        const role = (metadata as any).role || "patient";
        try {
          await pool.query(
            "INSERT INTO auth_events (id, user_id, event_type) VALUES (?, ?, 'login')",
            [crypto.randomUUID(), user.id]
          );
        } catch { /* non-critical */ }

        const userObj = buildUserObj(user);
        return res.json(buildTokenResponse(user.id, user.email, role, userObj));
      }
      // User not found in MySQL, check local store before failing
    } catch (err: any) {
      console.error("Login error (MySQL), falling back to local store:", err.message);
      invalidateDbCache();
      // Fall through to local store
    }
  }

  // ── Local store fallback ──
  const localUser = localStore.users.find(u => u.email === normalizedEmail);
  if (!localUser) {
    return res
      .status(400)
      .json({ error: { message: "Invalid login credentials" } });
  }

  const valid = await bcrypt.compare(password, localUser.encrypted_password);
  if (!valid) {
    return res
      .status(400)
      .json({ error: { message: "Invalid login credentials" } });
  }

  const metadata = parseMeta(localUser.raw_user_meta_data);
  const role = (metadata as any).role || "patient";
  localStore.auth_events.push({ id: crypto.randomUUID(), user_id: localUser.id, event_type: "login" });
  saveLocalStore(localStore);

  console.log(`[local-store] User logged in: ${normalizedEmail}`);
  const userObj = buildUserObj(localUser);
  return res.json(buildTokenResponse(localUser.id, localUser.email, role, userObj));
});

// ─────────────────────────────────────────────────────────
// AUTH: Get current user  →  GET /auth/v1/user
// ─────────────────────────────────────────────────────────
app.get("/auth/v1/user", authenticateToken, async (req: any, res: Response) => {
  const dbUp = await isDbAvailable();

  if (dbUp) {
    try {
      const [userRes]: any = await pool.query(
        "SELECT id, email, raw_user_meta_data, created_at, updated_at FROM users WHERE id = ?",
        [req.user.id]
      );
      if (userRes.length > 0) {
        return res.json(buildUserObj(userRes[0]));
      }
    } catch {
      invalidateDbCache();
    }
  }

  // Fallback to local store
  const localUser = localStore.users.find(u => u.id === req.user.id);
  if (localUser) {
    return res.json(buildUserObj(localUser));
  }

  // Fallback to JWT payload (user info is in the token)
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

  const dbUp = await isDbAvailable();

  if (dbUp) {
    try {
      const [existing]: any = await pool.query(
        "SELECT raw_user_meta_data FROM users WHERE id = ?",
        [req.user.id]
      );
      if (existing.length > 0) {
        const current = parseMeta(existing[0]?.raw_user_meta_data);
        const merged = { ...current, ...(data || {}) };
        const encryptedPassword = password ? await bcrypt.hash(password, 10) : null;

        await pool.query(
          "UPDATE users SET raw_user_meta_data = ?, encrypted_password = COALESCE(?, encrypted_password) WHERE id = ?",
          [JSON.stringify(merged), encryptedPassword, req.user.id]
        );

        const [updated]: any = await pool.query(
          "SELECT id, email, raw_user_meta_data, created_at, updated_at FROM users WHERE id = ?",
          [req.user.id]
        );
        return res.json(buildUserObj(updated[0]));
      }
    } catch {
      invalidateDbCache();
    }
  }

  // Fallback to local store
  const localUser = localStore.users.find(u => u.id === req.user.id);
  if (localUser) {
    const current = parseMeta(localUser.raw_user_meta_data);
    localUser.raw_user_meta_data = { ...current, ...(data || {}) } as any;
    if (password) {
      localUser.encrypted_password = await bcrypt.hash(password, 10);
    }
    localUser.updated_at = new Date().toISOString();
    saveLocalStore(localStore);
    return res.json(buildUserObj(localUser));
  }

  return res.status(404).json({ error: "User not found" });
});

// ─────────────────────────────────────────────────────────
// AUTH: Sign out  →  POST /auth/v1/logout
// ─────────────────────────────────────────────────────────
app.post("/auth/v1/logout", (_req: Request, res: Response) => {
  // JWT is stateless; client just drops the token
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

  // Direct password reset when new password is supplied
  if (targetPassword) {
    if (typeof targetPassword !== "string" || targetPassword.length < 6) {
      return res.status(400).json({ error: { message: "Password must be at least 6 characters long." } });
    }

    const hashedPassword = await bcrypt.hash(targetPassword, 10);
    let updated = false;

    // Check & update MySQL
    const dbUp = await isDbAvailable();
    if (dbUp) {
      try {
        const [userRes]: any = await pool.query(
          "SELECT id FROM users WHERE email = ?",
          [normalizedEmail]
        );
        if (userRes.length > 0) {
          await pool.query(
            "UPDATE users SET encrypted_password = ?, updated_at = NOW() WHERE email = ?",
            [hashedPassword, normalizedEmail]
          );
          console.log(`[recover] Password successfully reset in MySQL for ${normalizedEmail}`);
          updated = true;
        }
      } catch (e: any) {
        console.error(`[recover] DB update error:`, e.message);
        invalidateDbCache();
      }
    }

    // Also update localStore
    const localUser = localStore.users.find((u) => u.email === normalizedEmail);
    if (localUser) {
      localUser.encrypted_password = hashedPassword;
      localUser.updated_at = new Date().toISOString();
      saveLocalStore(localStore);
      console.log(`[recover/local] Password successfully reset in local store for ${normalizedEmail}`);
      updated = true;
    }

    if (!updated) {
      return res.status(404).json({
        error: { message: "No account found with this email address. Please check your spelling or sign up." },
      });
    }

    return res.json({
      ok: true,
      message: "Password reset successfully! You can now log in with your new password.",
      email: normalizedEmail,
    });
  }

  // Pre-check if email exists
  const dbUp = await isDbAvailable();
  let found = false;
  if (dbUp) {
    try {
      const [userRes]: any = await pool.query(
        "SELECT id FROM users WHERE email = ?",
        [normalizedEmail]
      );
      if (userRes.length > 0) found = true;
    } catch {
      invalidateDbCache();
    }
  }
  if (!found) {
    const localUser = localStore.users.find((u) => u.email === normalizedEmail);
    if (localUser) found = true;
  }

  if (!found) {
    return res.status(404).json({ error: { message: "No account found with this email address." } });
  }

  return res.json({
    ok: true,
    exists: true,
    message: "Account verified. Please enter your new password.",
  });
});

// ─────────────────────────────────────────────────────────
// AUTH: Verify OTP / token (stub for supabase-js calls)
// ─────────────────────────────────────────────────────────
app.post("/auth/v1/verify", (_req: Request, res: Response) => {
  res.status(400).json({ error: { message: "OTP verification not supported in local mode." } });
});

// ─────────────────────────────────────────────────────────
// RPC: ensure_patient_profile  →  POST /rest/v1/rpc/ensure_patient_profile
// ─────────────────────────────────────────────────────────
app.post(
  "/rest/v1/rpc/ensure_patient_profile",
  authenticateToken,
  async (req: any, res: Response) => {
    try {
      const userId = req.user.id;
      const name = req.body._name || req.user.email?.split("@")[0] || "User";

      const dbUp = await isDbAvailable();

      if (dbUp) {
        try {
          // Ensure user_role exists
          await pool.query(
            `INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, 'patient')`,
            [userId]
          );

          // Upsert patient profile
          const [existingUser]: any = await pool.query(
            "SELECT email FROM users WHERE id = ?",
            [userId]
          );
          const email = existingUser[0]?.email || "";

          await pool.query(
            `INSERT INTO patients (id, name, email)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
               name = COALESCE(NULLIF(name, ''), VALUES(name)),
               email = COALESCE(NULLIF(email, ''), VALUES(email)),
               updated_at = CURRENT_TIMESTAMP`,
            [userId, name, email]
          );

          return res.json(null);
        } catch (err: any) {
          console.error("ensure_patient_profile MySQL error, using local store:", err.message);
          invalidateDbCache();
        }
      }

      // Local store fallback
      const existingRole = localStore.user_roles.find(r => r.user_id === userId);
      if (!existingRole) {
        localStore.user_roles.push({ user_id: userId, role: "patient" });
      }

      const existingPatient = localStore.patients.find(p => p.id === userId);
      if (!existingPatient) {
        const localUser = localStore.users.find(u => u.id === userId);
        localStore.patients.push({
          id: userId,
          name,
          email: localUser?.email || req.user.email || "",
          condition: "Post-stroke aphasia",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
      saveLocalStore(localStore);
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
app.get("/rest/v1/therapist_directory", async (_req: Request, res: Response) => {
  const dbUp = await isDbAvailable();
  if (dbUp) {
    try {
      const [rows]: any = await pool.query(
        "SELECT * FROM therapist_directory ORDER BY name ASC"
      );
      return res.json(rows);
    } catch {
      invalidateDbCache();
    }
  }
  // Return local therapist profiles as fallback
  return res.json(localStore.therapist_profiles);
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

// Known filter columns per table for safe WHERE clause building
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

type Role = "patient" | "therapist";

/**
 * Promote a user created during a temporary MySQL outage into MySQL as soon
 * as the database returns. This keeps an existing login session, onboarding,
 * and subsequent dashboard reads on the same durable data store.
 */
async function syncLocalUserToDatabase(userId: string) {
  if (!(await isDbAvailable())) return;
  const localUser = localStore.users.find((user) => user.id === userId);
  if (!localUser) return;

  try {
    const [existing]: any = await pool.query("SELECT id FROM users WHERE id = ? LIMIT 1", [userId]);
    if (existing.length > 0) return;

    const metadata = parseMeta(localUser.raw_user_meta_data);
    const role: Role = metadata.role === "therapist" ? "therapist" : "patient";
    await pool.query(
      `INSERT IGNORE INTO users (id, email, encrypted_password, raw_user_meta_data, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        localUser.id,
        localUser.email,
        localUser.encrypted_password,
        JSON.stringify(metadata),
        new Date(localUser.created_at).toISOString().slice(0, 19).replace("T", " "),
        new Date(localUser.updated_at).toISOString().slice(0, 19).replace("T", " "),
      ]
    );
    await pool.query("INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, ?)", [userId, role]);

    if (role === "patient") {
      const localProfile = localStore.tables.patients?.find((row) => row.id === userId)
        || localStore.patients.find((row) => row.id === userId);
      await pool.query(
        `INSERT IGNORE INTO patients (id, name, email, \`condition\`, age, phone, preferred_language)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          localProfile?.name || metadata.name || localUser.email.split("@")[0],
          localUser.email,
          localProfile?.condition || "Post-stroke aphasia",
          localProfile?.age ?? null,
          localProfile?.phone ?? null,
          localProfile?.preferred_language || "en",
        ]
      );
    }
    console.log(`[local-store] Synced user to MySQL: ${localUser.email}`);
  } catch (err: any) {
    // Keep the local store authoritative for this request; the next request
    // will retry the promotion once MySQL is available again.
    console.warn(`[local-store] MySQL sync deferred for ${userId}: ${err.message}`);
    invalidateDbCache();
  }
}

async function currentRole(userId: string): Promise<Role> {
  const dbUp = await isDbAvailable();
  if (dbUp) {
    await syncLocalUserToDatabase(userId);
    try {
      const [rows]: any = await pool.query(
        "SELECT role FROM user_roles WHERE user_id = ? LIMIT 1",
        [userId]
      );
      if (rows.length > 0) return rows[0]?.role === "therapist" ? "therapist" : "patient";
    } catch {
      invalidateDbCache();
    }
  }
  // Fallback to local store
  const localRole = localStore.user_roles.find(r => r.user_id === userId);
  return localRole?.role === "therapist" ? "therapist" : "patient";
}

function scopeFor(table: string, userId: string, role: Role) {
  if (table === "therapist_directory") return { sql: "1 = 1", values: [] as string[] };
  if (table === "user_roles") return { sql: "`user_id` = ?", values: [userId] };
  if (table === "notifications" || table === "notification_preferences") {
    return { sql: "`user_id` = ?", values: [userId] };
  }
  if (table === "messages") {
    return { sql: "(`sender_id` = ? OR `receiver_id` = ?)", values: [userId, userId] };
  }
  if (role === "patient") {
    if (table === "patients") return { sql: "`id` = ?", values: [userId] };
    if (table === "therapist_profiles") {
      return { sql: "`id` = (SELECT assigned_therapist_id FROM patients WHERE id = ?)", values: [userId] };
    }
    if (table === "practice_words") return { sql: "(`created_by` = ? OR `target_patient_id` = ?)", values: [userId, userId] };
    if (table === "notification_templates") return { sql: "1 = 0", values: [] as string[] };
    return { sql: "`patient_id` = ?", values: [userId] };
  }

  if (table === "patients") return { sql: "`assigned_therapist_id` = ?", values: [userId] };
  if (table === "therapist_profiles") return { sql: "`id` = ?", values: [userId] };
  if (table === "notification_templates") return { sql: "`therapist_id` = ?", values: [userId] };
  if (table === "practice_words") {
    return {
      sql: "(`created_by` = ? OR `target_patient_id` IN (SELECT id FROM patients WHERE assigned_therapist_id = ?))",
      values: [userId, userId],
    };
  }
  return {
    sql: "`patient_id` IN (SELECT id FROM patients WHERE assigned_therapist_id = ?)",
    values: [userId],
  };
}

function addFilter(conditions: string[], values: unknown[], key: string, raw: unknown) {
  if (typeof raw !== "string") return;
  const [operator, value] = raw.split(".", 2);
  if (operator === "eq") {
    conditions.push(`\`${key}\` = ?`);
    values.push(value);
  } else if (operator === "gte" || operator === "gt" || operator === "lte" || operator === "lt") {
    const op = { gte: ">=", gt: ">", lte: "<=", lt: "<" }[operator];
    conditions.push(`\`${key}\` ${op} ?`);
    values.push(value);
  } else if (operator === "in" && raw.startsWith("in.(") && raw.endsWith(")")) {
    const items = raw.slice(4, -1).split(",").filter(Boolean);
    if (items.length) {
      conditions.push(`\`${key}\` IN (${items.map(() => "?").join(", ")})`);
      values.push(...items);
    }
  } else if (!raw.includes(".")) {
    conditions.push(`\`${key}\` = ?`);
    values.push(raw);
  }
}

async function canAccessPatient(patientId: string, userId: string, role: Role) {
  if (role === "patient") return patientId === userId;
  const dbUp = await isDbAvailable();
  if (dbUp) {
    try {
      const [rows]: any = await pool.query(
        "SELECT id FROM patients WHERE id = ? AND assigned_therapist_id = ?",
        [patientId, userId]
      );
      return rows.length > 0;
    } catch {
      invalidateDbCache();
    }
  }
  // Local store fallback
  const localPatient = localStore.patients.find(p => p.id === patientId && p.assigned_therapist_id === userId);
  return !!localPatient;
}

async function validateInsert(table: string, body: Record<string, unknown>, userId: string, role: Role) {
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
  if (!effectivePatientId || !(await canAccessPatient(effectivePatientId, userId, role))) throw new Error("Not allowed to access this patient's data");
  if (role === "therapist" && "therapist_id" in body) body.therapist_id = userId;
}

// ─────────────────────────────────────────────────────────
// Local REST fallback handler (when MySQL is offline)
// ─────────────────────────────────────────────────────────
function handleLocalRest(table: string, method: string, req: any, res: Response, role: Role) {
  if (!localStore.tables[table]) {
    localStore.tables[table] = [];
  }
  let tableData = localStore.tables[table];

  // Also include preset items from localStore if table is patients or therapist_profiles
  if (table === "patients" && localStore.patients.length > 0) {
    localStore.patients.forEach((p) => {
      if (!tableData.some((r) => r.id === p.id)) tableData.push(p);
    });
  } else if (table === "therapist_profiles" && localStore.therapist_profiles.length > 0) {
    localStore.therapist_profiles.forEach((tp) => {
      if (!tableData.some((r) => r.id === tp.id)) tableData.push(tp);
    });
  }

  if (method === "GET") {
    let rows = [...tableData];
    // Filter by role/ownership
    if (role === "patient") {
      if (table === "patients") {
        rows = rows.filter((r) => r.id === req.user.id);
      } else if (table === "user_roles") {
        rows = rows.filter((r) => r.user_id === req.user.id);
      } else if (table === "notifications" || table === "notification_preferences") {
        rows = rows.filter((r) => r.user_id === req.user.id);
      } else if (table === "messages") {
        rows = rows.filter((r) => r.sender_id === req.user.id || r.receiver_id === req.user.id);
      } else {
        rows = rows.filter((r) => !("patient_id" in r) || r.patient_id === req.user.id);
      }
    }
    // Apply query filters
    for (const [key, val] of Object.entries(req.query)) {
      if (typeof val === "string" && key !== "order" && key !== "limit" && key !== "select") {
        const [op, v] = val.includes(".") ? val.split(".", 2) : ["eq", val];
        if (op === "eq") rows = rows.filter((r) => String(r[key]) === String(v));
      }
    }
    return res.json(rows);
  }

  if (method === "POST") {
    const body = { ...req.body };
    if (!body.id) body.id = crypto.randomUUID();
    if (!body.created_at) body.created_at = new Date().toISOString();
    body.updated_at = new Date().toISOString();

    const idx = tableData.findIndex((r) => r.id === body.id);
    if (idx >= 0) {
      tableData[idx] = { ...tableData[idx], ...body };
    } else {
      tableData.push(body);
    }
    saveLocalStore(localStore);
    return res.status(201).json(body);
  }

  if (method === "PATCH") {
    const body = req.body;
    let targetIds: string[] = [];
    for (const [key, val] of Object.entries(req.query)) {
      if (key === "id" && typeof val === "string") {
        const idVal = val.startsWith("eq.") ? val.slice(3) : val;
        targetIds.push(idVal);
      }
    }
    let updated: any[] = [];
    tableData.forEach((r, idx) => {
      if (targetIds.length === 0 || targetIds.includes(r.id)) {
        tableData[idx] = { ...r, ...body, updated_at: new Date().toISOString() };
        updated.push(tableData[idx]);
      }
    });
    saveLocalStore(localStore);
    return res.json(updated);
  }

  if (method === "DELETE") {
    let targetIds: string[] = [];
    for (const [key, val] of Object.entries(req.query)) {
      if (key === "id" && typeof val === "string") {
        const idVal = val.startsWith("eq.") ? val.slice(3) : val;
        targetIds.push(idVal);
      }
    }
    localStore.tables[table] = tableData.filter((r) => !targetIds.includes(r.id));
    saveLocalStore(localStore);
    return res.json({ message: "Deleted successfully" });
  }

  return res.status(405).json({ error: `Method ${method} not implemented` });
}

app.all("/rest/v1/:table", authenticateToken, async (req: any, res: Response) => {
  const table = req.params.table;
  const method = req.method;

  if (!ALLOWED_TABLES.has(table)) {
    return res.status(400).json({ error: `Table '${table}' not exposed` });
  }

  const role = await currentRole(req.user.id);
  const dbUp = await isDbAvailable();

  if (!dbUp) {
    return handleLocalRest(table, method, req, res, role);
  }

  try {
    const scope = scopeFor(table, req.user.id, role);
    // ── GET ──────────────────────────────────────────────
    if (method === "GET") {
      const allowedFilters = FILTER_COLUMNS[table] || [];
      const conditions: string[] = [];
      const values: any[] = [];

      // Parse query string for filters like ?patient_id=xxx&status=active
      for (const [key, val] of Object.entries(req.query)) {
        if (allowedFilters.includes(key) && val !== undefined) {
          addFilter(conditions, values, key, val);
        }
      }

      // PostgREST-style eq filter: ?column=eq.value
      // Also handle order and limit
      const requestedLimit = req.query.limit ? parseInt(req.query.limit as string, 10) : 200;
      const limitParam = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 500) : 200;
      const orderParam = req.query.order as string | undefined;
      let orderClause = "created_at DESC";
      if (orderParam) {
        const [col, dir] = orderParam.split(".");
        const safeDir = dir?.toLowerCase() === "asc" ? "ASC" : "DESC";
        // Only allow safe column names
        if (/^[a-z_]+$/i.test(col)) {
          orderClause = `\`${col}\` ${safeDir}`;
        }
      }

      conditions.push(scope.sql);
      values.push(...scope.values);
      const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";
      const query = `SELECT * FROM \`${table}\` ${whereClause} ORDER BY ${orderClause} LIMIT ?`;
      values.push(limitParam);

      const [rows]: any = await pool.query(query, values);
      return res.json(rows);
    }

    // ── POST ─────────────────────────────────────────────
    if (method === "POST") {
      const body = { ...req.body };

      await validateInsert(table, body, req.user.id, role);

      if (!body.id) {
        body.id = crypto.randomUUID();
      }

      const keys = Object.keys(body);
      if (keys.length === 0 || keys.some((key) => !/^[a-z_]+$/i.test(key))) {
        return res.status(400).json({ error: "Invalid request fields" });
      }
      const values = Object.values(body).map((v) => {
        if (typeof v === "object" && v !== null) return JSON.stringify(v);
        if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(v)) {
          return v.slice(0, 19).replace("T", " ");
        }
        return v;
      });
      const cols = keys.map((k) => `\`${k}\``).join(", ");
      const placeholders = keys.map(() => "?").join(", ");

      const isUpsert = String(req.headers.prefer || "").includes("resolution=merge-duplicates");
      if (isUpsert && body.id) {
        const [existing]: any = await pool.query(
          `SELECT id FROM \`${table}\` WHERE id = ? LIMIT 1`,
          [body.id]
        );
        if (existing.length > 0) {
          const updateKeys = keys.filter((key) => key !== "id");
          if (updateKeys.length > 0) {
            const updateClause = updateKeys.map((key) => `\`${key}\` = ?`).join(", ");
            const updateValues = updateKeys.map((key) => values[keys.indexOf(key)]);
            await pool.query(
              `UPDATE \`${table}\` SET ${updateClause} WHERE id = ? AND ${scope.sql}`,
              [...updateValues, body.id, ...scope.values]
            );
          }
          const [updated]: any = await pool.query(
            `SELECT * FROM \`${table}\` WHERE id = ?`,
            [body.id]
          );
          return res.json(updated[0] || body);
        }
      }
      const updates = keys.filter((key) => key !== "id").map((key) => `\`${key}\` = VALUES(\`${key}\`)`).join(", ");
      await pool.query(
        `INSERT INTO \`${table}\` (${cols}) VALUES (${placeholders})${isUpsert && updates ? ` ON DUPLICATE KEY UPDATE ${updates}` : ""}`,
        values
      );

      const [inserted]: any = await pool.query(
        `SELECT * FROM \`${table}\` WHERE id = ?`,
        [body.id]
      );
      return res.status(201).json(inserted[0] || body);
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
        return res
          .status(400)
          .json({ error: "PATCH requires at least one filter in query string" });
      }

      const setKeys = Object.keys(body);
      if (setKeys.length === 0 || setKeys.some((key) => !/^[a-z_]+$/i.test(key))) {
        return res.status(400).json({ error: "Invalid request fields" });
      }
      const setValues = Object.values(body).map((v) => {
        if (typeof v === "object" && v !== null) return JSON.stringify(v);
        if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(v)) {
          return v.slice(0, 19).replace("T", " ");
        }
        return v;
      });
      const setClause = setKeys.map((k) => `\`${k}\` = ?`).join(", ");

      await pool.query(
        `UPDATE \`${table}\` SET ${setClause} WHERE ${[...conditions, scope.sql].join(" AND ")}`,
        [...setValues, ...whereValues, ...scope.values]
      );

      const [updated]: any = await pool.query(
        `SELECT * FROM \`${table}\` WHERE ${[...conditions, scope.sql].join(" AND ")}`,
        [...whereValues, ...scope.values]
      );
      return res.json(updated);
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
        return res
          .status(400)
          .json({ error: "DELETE requires at least one filter in query string" });
      }

      await pool.query(
        `DELETE FROM \`${table}\` WHERE ${[...conditions, scope.sql].join(" AND ")}`,
        [...whereValues, ...scope.values]
      );
      return res.json({ message: "Deleted successfully" });
    }

    return res.status(405).json({ error: `Method ${method} not implemented` });
  } catch (err: any) {
    console.error(`Error on /rest/v1/${table} [${method}]:`, err);
    invalidateDbCache();
    return handleLocalRest(table, method, req, res, role);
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

  console.log("║   Vowel AI:   Starting Python service on :8000... ║");
  const projectRootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const vowelDir = path.resolve(projectRootDir, "src/components/vowel-service");
  const venvPython = path.join(projectRootDir, ".venv", "Scripts", "python.exe");
  const pythonBin = fs.existsSync(venvPython) ? venvPython : "python";

  const pyProcess = spawn(pythonBin, ["-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", "8000"], {
    cwd: vowelDir,
    stdio: "ignore",
    shell: !fs.existsSync(venvPython),
  });
  pyProcess.unref();
}

// ─────────────────────────────────────────────────────────
// Serve static frontend files if built (e.g. dist/)
// ─────────────────────────────────────────────────────────
const distPath = path.join(__dirname_local, "..", "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/vowel")) {
      return next();
    }
    res.sendFile(path.join(distPath, "index.html"));
  });
}

// ─────────────────────────────────────────────────────────
// Start server
// ─────────────────────────────────────────────────────────
app.listen(PORT, async () => {
  const dbUp = await isDbAvailable();
  await ensurePythonVowelService();
  console.log("");
  console.log("╔══════════════════════════════════════════════════╗");
  console.log("║   🌐  Kannada Speak Aid — Local Backend          ║");
  console.log(`║   Running on: http://localhost:${PORT}              ║`);
  if (dbUp) {
    console.log(`║   Database:   MySQL connected ✓                  ║`);
  } else {
    console.log(`║   Database:   MySQL offline (using local store)  ║`);
  }
  console.log(`║   Local store: ${LOCAL_STORE_PATH.length > 35 ? '...' + LOCAL_STORE_PATH.slice(-32) : LOCAL_STORE_PATH.padEnd(35)} ║`);
  console.log("╚══════════════════════════════════════════════════╝");
  console.log("");
  if (!dbUp) {
    console.log("💡 MySQL is not running. Auth (signup/login) will work using");
    console.log(`   local JSON file: ${LOCAL_STORE_PATH}`);
    console.log("   Start MySQL and run migrations for full REST API support.");
    console.log("");
  }
});
