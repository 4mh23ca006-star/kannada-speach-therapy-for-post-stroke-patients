import "dotenv/config";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configuredDbPath = process.env.DB_PATH?.trim();
export const DB_PATH = configuredDbPath
  ? path.resolve(configuredDbPath)
  : path.resolve(__dirname, "..", "..", "database", "local.sqlite");
const LOCAL_STORE_PATH = path.join(__dirname, "local_users.json");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export function initSqliteDatabase() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      encrypted_password TEXT,
      raw_user_meta_data TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(user_id, role),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS therapist_profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT,
      phone TEXT,
      email TEXT,
      hours TEXT,
      bio TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      age INTEGER,
      condition TEXT DEFAULT 'Post-stroke aphasia',
      therapist_notes TEXT,
      avatar_url TEXT,
      phone TEXT,
      gender TEXT,
      preferred_language TEXT DEFAULT 'kn',
      address TEXT,
      medical_history TEXT,
      allergies TEXT,
      treatment_plan TEXT,
      emergency_contact TEXT,
      date_of_birth TEXT,
      assigned_therapist_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS therapist_directory (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT,
      bio TEXT,
      hours TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS therapy_sessions (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      therapist_id TEXT,
      session_date TEXT,
      start_time TEXT DEFAULT (datetime('now')),
      end_time TEXT,
      status TEXT DEFAULT 'active',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS speech_attempts (
      id TEXT PRIMARY KEY,
      session_id TEXT,
      patient_id TEXT NOT NULL,
      exercise_id TEXT,
      exercise_text TEXT,
      category TEXT,
      target_word TEXT,
      spoken_text TEXT,
      accuracy_score REAL,
      is_correct INTEGER DEFAULT 0,
      feedback_text TEXT,
      tips TEXT,
      audio_url TEXT,
      word_diff TEXT,
      grammar_issues TEXT,
      composite_score REAL,
      band TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      therapist_id TEXT NOT NULL,
      title TEXT DEFAULT 'Therapy Session',
      notes TEXT,
      appointment_date TEXT,
      start_time TEXT,
      end_time TEXT,
      mode TEXT DEFAULT 'video',
      status TEXT DEFAULT 'scheduled',
      meeting_room_id TEXT,
      patient_joined_at TEXT,
      therapist_joined_at TEXT,
      reminder_sent_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS soap_notes (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      appointment_id TEXT,
      therapist_id TEXT NOT NULL,
      subjective TEXT,
      objective TEXT,
      assessment TEXT,
      plan TEXT,
      signed INTEGER DEFAULT 0,
      signed_at TEXT,
      signature_name TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS intake_assessments (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      assessment_type TEXT NOT NULL,
      responses TEXT NOT NULL,
      score INTEGER,
      severity TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS secure_messages (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      content TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      receiver_id TEXT NOT NULL,
      content TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS practice_words (
      id TEXT PRIMARY KEY,
      created_by TEXT NOT NULL,
      target_patient_id TEXT,
      word TEXT NOT NULL,
      transliteration TEXT,
      translation TEXT,
      emoji TEXT DEFAULT '📝',
      category TEXT DEFAULT 'words',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS practice_plans (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      therapist_id TEXT NOT NULL,
      title TEXT DEFAULT 'Weekly Plan',
      days TEXT DEFAULT '[]',
      active INTEGER DEFAULT 1,
      source TEXT DEFAULT 'manual',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      kind TEXT DEFAULT 'practice',
      title TEXT NOT NULL,
      body TEXT,
      scheduled_at TEXT NOT NULL,
      sent_at TEXT,
      dismissed_at TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS agent_insights (
      id TEXT PRIMARY KEY,
      patient_id TEXT,
      agent_kind TEXT NOT NULL,
      payload TEXT NOT NULL,
      prompt TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS therapist_assessments (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      therapist_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      score REAL,
      max_score REAL,
      severity TEXT,
      notes TEXT,
      language TEXT DEFAULT 'kn',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      therapist_id TEXT NOT NULL,
      assessment_date TEXT NOT NULL,
      score REAL NOT NULL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      kind TEXT DEFAULT 'message',
      title TEXT NOT NULL,
      body TEXT,
      link TEXT,
      meta TEXT DEFAULT '{}',
      read_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id TEXT PRIMARY KEY,
      messages_enabled INTEGER DEFAULT 1,
      assessments_enabled INTEGER DEFAULT 1,
      reminders_enabled INTEGER DEFAULT 1,
      progress_enabled INTEGER DEFAULT 1,
      in_app_enabled INTEGER DEFAULT 1,
      toast_enabled INTEGER DEFAULT 1,
      email_enabled INTEGER DEFAULT 0,
      whatsapp_enabled INTEGER DEFAULT 0,
      quiet_hours_start INTEGER,
      quiet_hours_end INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notification_templates (
      id TEXT PRIMARY KEY,
      therapist_id TEXT NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      tone_en TEXT,
      tone_kn TEXT,
      next_steps_en TEXT DEFAULT '[]',
      next_steps_kn TEXT DEFAULT '[]',
      closing_en TEXT,
      closing_kn TEXT,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(therapist_id, category, severity)
    );

    CREATE TABLE IF NOT EXISTS auth_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  importFromLocalStore();
  seedTherapists();

  sqlite.transaction(() => {
    sqlite.exec(`
      UPDATE speech_attempts
      SET created_at = strftime('%Y-%m-%dT%H:%M:%fZ', created_at)
      WHERE created_at LIKE '____-__-__ __:__:__'
        AND created_at NOT LIKE '%T%';

      UPDATE speech_attempts
      SET category = 'picture_selection', accuracy_score = NULL, is_correct = NULL
      WHERE category = 'picture_naming'
        AND exercise_id NOT LIKE '%-practice';

      UPDATE speech_attempts
      SET accuracy_score = NULL, is_correct = NULL
      WHERE category IN ('breathing', 'oral_motor');
    `);
  })();
}

function seedTherapists() {
  const sharedEmail = process.env.THERAPIST_SHARED_EMAIL?.trim().toLowerCase();
  const sharedPassword = process.env.THERAPIST_SHARED_PASSWORD;
  if (sharedEmail || sharedPassword) {
    if (!sharedEmail || !sharedPassword) {
      throw new Error("THERAPIST_SHARED_EMAIL and THERAPIST_SHARED_PASSWORD must both be set.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sharedEmail)) {
      throw new Error("THERAPIST_SHARED_EMAIL must be a valid email address.");
    }
    if (sharedPassword.length < 12) {
      throw new Error("THERAPIST_SHARED_PASSWORD must be at least 12 characters.");
    }

    const sharedName = process.env.THERAPIST_SHARED_NAME?.trim() || "Clinic Therapist";
    const existing = sqlite
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(sharedEmail) as { id: string } | undefined;
    const existingTherapistRole = existing
      ? sqlite
          .prepare("SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'therapist'")
          .get(existing.id)
      : null;
    if (
      existing &&
      (sqlite.prepare("SELECT 1 FROM patients WHERE id = ?").get(existing.id) ||
        sqlite
          .prepare("SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'patient'")
          .get(existing.id) ||
        !existingTherapistRole)
    ) {
      throw new Error("THERAPIST_SHARED_EMAIL belongs to a non-therapist account; choose a different email.");
    }

    const userId = existing?.id ?? crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = bcrypt.hashSync(sharedPassword, 10);
    const therapistRole = "Speech-Language Pathologist";
    sqlite.transaction(() => {
      if (existing) {
        sqlite
          .prepare("UPDATE users SET encrypted_password = ?, raw_user_meta_data = ?, updated_at = ? WHERE id = ?")
          .run(passwordHash, JSON.stringify({ name: sharedName, role: "therapist" }), now, userId);
      } else {
        sqlite
          .prepare(`
            INSERT INTO users (id, email, encrypted_password, raw_user_meta_data, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
          `)
          .run(userId, sharedEmail, passwordHash, JSON.stringify({ name: sharedName, role: "therapist" }), now, now);
      }

      sqlite
        .prepare("INSERT OR IGNORE INTO user_roles (user_id, role, created_at) VALUES (?, 'therapist', ?)")
        .run(userId, now);
      sqlite
        .prepare(`
          INSERT INTO therapist_profiles (id, name, role, email, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name, role = excluded.role, email = excluded.email, updated_at = excluded.updated_at
        `)
        .run(userId, sharedName, therapistRole, sharedEmail, now, now);
      sqlite.prepare("DELETE FROM therapist_directory WHERE id != ?").run(userId);
      sqlite
        .prepare(`
          INSERT INTO therapist_directory (id, name, role, updated_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET name = excluded.name, role = excluded.role, updated_at = excluded.updated_at
        `)
        .run(userId, sharedName, therapistRole, now);
      sqlite.prepare("UPDATE patients SET assigned_therapist_id = ?").run(userId);
    })();
    return;
  }

  const therapists = [
    {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Dr. Yashaswini",
      role: "Lead Speech-Language Pathologist · AIISH Mysore",
      phone: "+91 98452 23344",
      email: "yashaswini@aiishmysore.in",
      hours: "Mon–Sat · 10:00 AM – 4:00 PM",
      bio: "Lead SLP specializing in post-stroke aphasia recovery with 20+ years at AIISH Mysore.",
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      name: "Dr. Anitha Rao",
      role: "Senior Speech-Language Pathologist",
      phone: "+91 98450 12345",
      email: "anitha.rao@aiishmysore.in",
      hours: "Mon–Fri · 9:00 AM – 1:00 PM",
      bio: "Senior SLP with 15+ years in Kannada speech rehabilitation and language disorders.",
    },
    {
      id: "00000000-0000-4000-8000-000000000003",
      name: "Dr. Prakash Kumar",
      role: "Clinical Speech Therapist",
      phone: "+91 98861 67890",
      email: "prakash.k@aiishmysore.in",
      hours: "Mon–Sat · 2:00 PM – 6:00 PM",
      bio: "Clinical therapist focused on oral-motor and articulation therapy for stroke patients.",
    },
  ];

  const dummyHash = bcrypt.hashSync("Therapist@123", 10);
  const insertUser = sqlite.prepare(`
    INSERT OR IGNORE INTO users (id, email, encrypted_password, raw_user_meta_data)
    VALUES (?, ?, ?, ?)
  `);
  const insertRole = sqlite.prepare(`
    INSERT OR IGNORE INTO user_roles (user_id, role)
    VALUES (?, 'therapist')
  `);
  const insertProfile = sqlite.prepare(`
    INSERT OR IGNORE INTO therapist_profiles (id, name, role, phone, email, hours, bio)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertDir = sqlite.prepare(`
    INSERT OR IGNORE INTO therapist_directory (id, name, role, bio, hours)
    VALUES (?, ?, ?, ?, ?)
  `);

  const runSeed = sqlite.transaction(() => {
    for (const t of therapists) {
      insertUser.run(t.id, t.email, dummyHash, JSON.stringify({ name: t.name, role: "therapist" }));
      insertRole.run(t.id);
      insertProfile.run(t.id, t.name, t.role, t.phone, t.email, t.hours, t.bio);
      insertDir.run(t.id, t.name, t.role, t.bio, t.hours);
    }
  });

  runSeed();
}

function importFromLocalStore() {
  if (!fs.existsSync(LOCAL_STORE_PATH)) return;
  try {
    sqlite.pragma("foreign_keys = OFF");
    const raw = fs.readFileSync(LOCAL_STORE_PATH, "utf-8");
    const data = JSON.parse(raw);

    // Import users
    if (Array.isArray(data.users)) {
      const stmt = sqlite.prepare(`
        INSERT OR IGNORE INTO users (id, email, encrypted_password, raw_user_meta_data, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const u of data.users) {
        stmt.run(
          u.id,
          u.email,
          u.encrypted_password,
          typeof u.raw_user_meta_data === "object" ? JSON.stringify(u.raw_user_meta_data) : u.raw_user_meta_data,
          u.created_at || new Date().toISOString(),
          u.updated_at || new Date().toISOString()
        );
      }
    }

    // Import user roles
    if (Array.isArray(data.user_roles)) {
      const stmt = sqlite.prepare(`INSERT OR IGNORE INTO user_roles (user_id, role) VALUES (?, ?)`);
      for (const r of data.user_roles) {
        stmt.run(r.user_id, r.role);
      }
    }

    // Import patients
    const patientList = [
      ...(Array.isArray(data.patients) ? data.patients : []),
      ...(Array.isArray(data.tables?.patients) ? data.tables.patients : []),
    ];
    if (patientList.length > 0) {
      const userStmt = sqlite.prepare(`
        INSERT OR IGNORE INTO users (id, email, encrypted_password, raw_user_meta_data)
        VALUES (?, ?, '', ?)
      `);
      const patientStmt = sqlite.prepare(`
        INSERT OR IGNORE INTO patients (id, name, email, age, condition, phone, preferred_language, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of patientList) {
        userStmt.run(p.id, p.email || `${p.id}@local`, JSON.stringify({ name: p.name, role: "patient" }));
        patientStmt.run(
          p.id,
          p.name || "Patient",
          p.email || "",
          p.age ?? null,
          p.condition || "Post-stroke aphasia",
          p.phone ?? null,
          p.preferred_language || "kn",
          p.created_at || new Date().toISOString(),
          p.updated_at || new Date().toISOString()
        );
      }
    }

    // Import speech attempts
    if (Array.isArray(data.tables?.speech_attempts)) {
      const stmt = sqlite.prepare(`
        INSERT OR IGNORE INTO speech_attempts (
          id, session_id, patient_id, exercise_id, exercise_text, category, spoken_text,
          accuracy_score, is_correct, feedback_text, tips, word_diff, grammar_issues,
          composite_score, band, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const s of data.tables.speech_attempts) {
        stmt.run(
          s.id || crypto.randomUUID(),
          s.session_id ?? null,
          s.patient_id,
          s.exercise_id ?? null,
          s.exercise_text ?? null,
          s.category ?? null,
          s.spoken_text ?? null,
          s.accuracy_score ?? 0,
          s.is_correct == null ? null : s.is_correct ? 1 : 0,
          s.feedback_text ?? null,
          s.tips ? JSON.stringify(s.tips) : null,
          s.word_diff ? JSON.stringify(s.word_diff) : null,
          s.grammar_issues ? JSON.stringify(s.grammar_issues) : null,
          s.composite_score ?? 0,
          s.band ?? null,
          s.created_at || new Date().toISOString(),
          s.updated_at || new Date().toISOString()
        );
      }
    }

    // Import intake assessments
    if (Array.isArray(data.tables?.intake_assessments)) {
      const stmt = sqlite.prepare(`
        INSERT OR IGNORE INTO intake_assessments (id, patient_id, assessment_type, score, severity, responses, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const a of data.tables.intake_assessments) {
        stmt.run(
          a.id || crypto.randomUUID(),
          a.patient_id,
          a.assessment_type || "intake",
          a.score ?? null,
          a.severity ?? null,
          typeof a.responses === "object" ? JSON.stringify(a.responses) : String(a.responses || "{}"),
          a.created_at || new Date().toISOString(),
          a.updated_at || new Date().toISOString()
        );
      }
    }
  } catch (err: any) {
    console.warn("⚠️ Note during local store import:", err.message);
  } finally {
    sqlite.pragma("foreign_keys = ON");
  }
}
