import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const dbHost = process.env.DB_HOST || "localhost";
const dbPort = parseInt(process.env.DB_PORT || "3306", 10);
const dbUser = process.env.DB_USER || "root";
const dbPassword = process.env.DB_PASSWORD || "";
const dbName = process.env.DB_NAME || "kannada_speak_aid";

async function runMigration() {
  console.log(`🔌 Connecting to local MySQL at ${dbHost}:${dbPort}...`);

  // Step 1: Connect without a database and ensure the application database
  // exists.  Never destroy user data during a normal migration; set
  // RESET_DATABASE=true only for an intentional local development reset.
  const rootConnection = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
  });

  try {
    if (process.env.RESET_DATABASE === "true") {
      await rootConnection.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
      console.log(`🗑️ Resetting database '${dbName}'...`);
    }
    await rootConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`📦 Database '${dbName}' is ready.`);
  } catch (err: any) {
    if (err.code === "ER_DBACCESS_DENIED_ERROR" && process.env.RESET_DATABASE !== "true") {
      console.log(`ℹ️ No database-create permission; using existing '${dbName}' database.`);
    } else {
      console.error("⚠️ Database setup error:", err.message);
      process.exit(1);
    }
  } finally {
    await rootConnection.end();
  }

  // Step 2: Connect to the new database
  const client = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    database: dbName,
    multipleStatements: true,
  });

  console.log(`🚀 Connected to '${dbName}'. Applying schema...`);

  // MySQL versions before 8.0.29 do not support CREATE INDEX IF NOT EXISTS.
  // Treat an existing index as success so this migration is repeatable.
  async function createIndexIfMissing(name: string, table: string, columns: string) {
    try {
      await client.query(`CREATE INDEX \`${name}\` ON \`${table}\` (${columns})`);
    } catch (err: any) {
      if (err.code !== "ER_DUP_KEYNAME") throw err;
    }
  }

  // ─────────────────────────────────────────────
  // TABLE 1: users (auth base table)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            VARCHAR(36)   PRIMARY KEY,
      email         VARCHAR(255)  UNIQUE NOT NULL,
      encrypted_password VARCHAR(255),
      raw_user_meta_data JSON,
      created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ users");

  // ─────────────────────────────────────────────
  // TABLE 2: user_roles
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS user_roles (
      id         INT           AUTO_INCREMENT PRIMARY KEY,
      user_id    VARCHAR(36)   NOT NULL,
      role       ENUM('patient','therapist') NOT NULL,
      created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_user_role (user_id, role),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ user_roles");

  // ─────────────────────────────────────────────
  // TABLE 3: therapist_profiles (must exist before patients FK)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS therapist_profiles (
      id         VARCHAR(36)   PRIMARY KEY,
      name       VARCHAR(255)  NOT NULL,
      role       VARCHAR(255),
      phone      VARCHAR(50),
      email      VARCHAR(255),
      hours      VARCHAR(255),
      bio        TEXT,
      created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ therapist_profiles");

  // ─────────────────────────────────────────────
  // TABLE 4: patients (full schema from all migrations)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS patients (
      id                    VARCHAR(36)   PRIMARY KEY,
      name                  VARCHAR(255)  NOT NULL,
      email                 VARCHAR(255)  NOT NULL,
      age                   INT,
      \`condition\`           VARCHAR(255)  DEFAULT 'Post-stroke aphasia',
      therapist_notes       TEXT,
      avatar_url            TEXT,
      phone                 VARCHAR(50),
      gender                VARCHAR(50),
      preferred_language    VARCHAR(20)   DEFAULT 'en',
      address               TEXT,
      medical_history       TEXT,
      allergies             TEXT,
      treatment_plan        TEXT,
      emergency_contact     VARCHAR(255),
      date_of_birth         DATE,
      assigned_therapist_id VARCHAR(36),
      created_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_therapist_id) REFERENCES therapist_profiles(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ patients");

  // ─────────────────────────────────────────────
  // TABLE 5: therapist_directory (public read-only mirror)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS therapist_directory (
      id         VARCHAR(36)   PRIMARY KEY,
      name       VARCHAR(255)  NOT NULL,
      role       VARCHAR(255),
      bio        TEXT,
      hours      VARCHAR(255),
      updated_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ therapist_directory");

  // ─────────────────────────────────────────────
  // TABLE 6: therapy_sessions (full schema)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS therapy_sessions (
      id           VARCHAR(36)   PRIMARY KEY,
      patient_id   VARCHAR(36)   NOT NULL,
      therapist_id VARCHAR(36),
      session_date DATETIME,
      start_time   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
      end_time     DATETIME,
      status       VARCHAR(50)   NOT NULL DEFAULT 'active',
      notes        TEXT,
      created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ therapy_sessions");

  // ─────────────────────────────────────────────
  // Helper for adding missing columns safely
  // ─────────────────────────────────────────────
  async function addColumnIfMissing(table: string, column: string, definition: string) {
    try {
      await client.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    } catch (err: any) {
      if (err.code !== "ER_DUP_FIELDNAME") throw err;
    }
  }

  // ─────────────────────────────────────────────
  // TABLE 7: speech_attempts (full schema)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS speech_attempts (
      id             VARCHAR(36)   PRIMARY KEY,
      session_id     VARCHAR(36),
      patient_id     VARCHAR(36)   NOT NULL,
      exercise_id    VARCHAR(255),
      exercise_text  TEXT,
      category       VARCHAR(255),
      target_word    VARCHAR(255),
      spoken_text    TEXT,
      accuracy_score FLOAT,
      is_correct     BOOLEAN       NOT NULL DEFAULT FALSE,
      feedback_text  TEXT,
      tips           JSON,
      audio_url      VARCHAR(500),
      word_diff      JSON,
      grammar_issues JSON,
      composite_score FLOAT,
      band           VARCHAR(50),
      created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await addColumnIfMissing("speech_attempts", "word_diff", "JSON");
  await addColumnIfMissing("speech_attempts", "grammar_issues", "JSON");
  await addColumnIfMissing("speech_attempts", "composite_score", "FLOAT");
  await addColumnIfMissing("speech_attempts", "band", "VARCHAR(50)");
  console.log("  ✔ speech_attempts");

  // ─────────────────────────────────────────────
  // TABLE 8: appointments (full schema)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS appointments (
      id                   VARCHAR(36)   PRIMARY KEY,
      patient_id           VARCHAR(36)   NOT NULL,
      therapist_id         VARCHAR(36)   NOT NULL,
      title                VARCHAR(255)  NOT NULL DEFAULT 'Therapy Session',
      notes                TEXT,
      appointment_date     DATETIME,
      start_time           DATETIME,
      end_time             DATETIME,
      mode                 ENUM('video','in_person','phone') NOT NULL DEFAULT 'video',
      status               VARCHAR(50)   NOT NULL DEFAULT 'scheduled',
      meeting_room_id      VARCHAR(255),
      patient_joined_at    DATETIME,
      therapist_joined_at  DATETIME,
      reminder_sent_at     DATETIME,
      created_at           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_appointments_patient", "appointments", "patient_id");
  await createIndexIfMissing("idx_appointments_start", "appointments", "start_time");
  console.log("  ✔ appointments");

  // ─────────────────────────────────────────────
  // TABLE 9: soap_notes
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS soap_notes (
      id               VARCHAR(36)   PRIMARY KEY,
      patient_id       VARCHAR(36)   NOT NULL,
      appointment_id   VARCHAR(36),
      therapist_id     VARCHAR(36)   NOT NULL,
      subjective       TEXT,
      objective        TEXT,
      assessment       TEXT,
      plan             TEXT,
      signed           BOOLEAN       NOT NULL DEFAULT FALSE,
      signed_at        DATETIME,
      signature_name   VARCHAR(255),
      created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_soap_patient", "soap_notes", "patient_id");
  console.log("  ✔ soap_notes");

  // ─────────────────────────────────────────────
  // TABLE 10: intake_assessments
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS intake_assessments (
      id               VARCHAR(36)   PRIMARY KEY,
      patient_id       VARCHAR(36)   NOT NULL,
      assessment_type  ENUM('PHQ9','GAD7','intake') NOT NULL,
      responses        JSON          NOT NULL,
      score            INT,
      severity         VARCHAR(100),
      created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_intake_patient", "intake_assessments", "patient_id");
  console.log("  ✔ intake_assessments");

  // ─────────────────────────────────────────────
  // TABLE 11: secure_messages
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS secure_messages (
      id          VARCHAR(36)   PRIMARY KEY,
      patient_id  VARCHAR(36)   NOT NULL,
      sender_id   VARCHAR(36)   NOT NULL,
      sender_role ENUM('patient','therapist') NOT NULL,
      content     TEXT          NOT NULL,
      read_at     DATETIME,
      created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_messages_patient", "secure_messages", "patient_id, created_at");
  console.log("  ✔ secure_messages");

  // ─────────────────────────────────────────────
  // TABLE 12: practice_words
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS practice_words (
      id                VARCHAR(36)   PRIMARY KEY,
      created_by        VARCHAR(36)   NOT NULL,
      target_patient_id VARCHAR(36),
      word              TEXT          NOT NULL,
      transliteration   TEXT,
      translation       TEXT,
      emoji             VARCHAR(10)   DEFAULT '📝',
      category          VARCHAR(100)  DEFAULT 'words',
      notes             TEXT,
      created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_practice_words_target", "practice_words", "target_patient_id");
  console.log("  ✔ practice_words");

  // ─────────────────────────────────────────────
  // TABLE 13: practice_plans
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS practice_plans (
      id           VARCHAR(36)   PRIMARY KEY,
      patient_id   VARCHAR(36)   NOT NULL,
      therapist_id VARCHAR(36)   NOT NULL,
      title        VARCHAR(255)  NOT NULL DEFAULT 'Weekly Plan',
      days         JSON          NOT NULL DEFAULT ('[]'),
      active       BOOLEAN       NOT NULL DEFAULT TRUE,
      source       VARCHAR(50)   NOT NULL DEFAULT 'manual',
      created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_practice_plans_patient", "practice_plans", "patient_id, active");
  console.log("  ✔ practice_plans");

  // ─────────────────────────────────────────────
  // TABLE 14: reminders
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS reminders (
      id           VARCHAR(36)   PRIMARY KEY,
      patient_id   VARCHAR(36)   NOT NULL,
      kind         VARCHAR(50)   NOT NULL DEFAULT 'practice',
      title        VARCHAR(255)  NOT NULL,
      body         TEXT,
      scheduled_at DATETIME      NOT NULL,
      sent_at      DATETIME,
      dismissed_at DATETIME,
      created_by   VARCHAR(36),
      created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_reminders_patient", "reminders", "patient_id, scheduled_at");
  console.log("  ✔ reminders");

  // ─────────────────────────────────────────────
  // TABLE 15: agent_insights
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS agent_insights (
      id         VARCHAR(36)   PRIMARY KEY,
      patient_id VARCHAR(36),
      agent_kind VARCHAR(100)  NOT NULL,
      payload    JSON          NOT NULL,
      prompt     TEXT,
      created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_agent_insights", "agent_insights", "patient_id, agent_kind, created_at");
  console.log("  ✔ agent_insights");

  // ─────────────────────────────────────────────
  // TABLE 16: therapist_assessments
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS therapist_assessments (
      id           VARCHAR(36)   PRIMARY KEY,
      patient_id   VARCHAR(36)   NOT NULL,
      therapist_id VARCHAR(36)   NOT NULL,
      title        VARCHAR(255)  NOT NULL,
      category     VARCHAR(100)  NOT NULL DEFAULT 'general',
      score        DECIMAL(10,2),
      max_score    DECIMAL(10,2),
      severity     VARCHAR(100),
      notes        TEXT,
      language     VARCHAR(10)   NOT NULL DEFAULT 'en',
      created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_therapist_assessments_patient", "therapist_assessments", "patient_id");
  await createIndexIfMissing("idx_therapist_assessments_therapist", "therapist_assessments", "therapist_id");
  console.log("  ✔ therapist_assessments");

  // ─────────────────────────────────────────────
  // TABLE 17: assessments (legacy)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS assessments (
      id              VARCHAR(36)   PRIMARY KEY,
      patient_id      VARCHAR(36)   NOT NULL,
      therapist_id    VARCHAR(36)   NOT NULL,
      assessment_date DATETIME      NOT NULL,
      score           FLOAT         NOT NULL,
      notes           TEXT,
      created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ assessments");

  // ─────────────────────────────────────────────
  // TABLE 18: notifications
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id         VARCHAR(36)   PRIMARY KEY,
      user_id    VARCHAR(36)   NOT NULL,
      kind       VARCHAR(50)   NOT NULL DEFAULT 'message',
      title      VARCHAR(255)  NOT NULL,
      body       TEXT,
      link       VARCHAR(500),
      meta       JSON          NOT NULL DEFAULT ('{}'),
      read_at    DATETIME,
      created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  await createIndexIfMissing("idx_notifications_user", "notifications", "user_id, created_at");
  console.log("  ✔ notifications");

  // ─────────────────────────────────────────────
  // TABLE 19: notification_preferences
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id              VARCHAR(36)   NOT NULL PRIMARY KEY,
      messages_enabled     BOOLEAN       NOT NULL DEFAULT TRUE,
      assessments_enabled  BOOLEAN       NOT NULL DEFAULT TRUE,
      reminders_enabled    BOOLEAN       NOT NULL DEFAULT TRUE,
      progress_enabled     BOOLEAN       NOT NULL DEFAULT TRUE,
      in_app_enabled       BOOLEAN       NOT NULL DEFAULT TRUE,
      toast_enabled        BOOLEAN       NOT NULL DEFAULT TRUE,
      email_enabled        BOOLEAN       NOT NULL DEFAULT FALSE,
      whatsapp_enabled     BOOLEAN       NOT NULL DEFAULT FALSE,
      quiet_hours_start    SMALLINT,
      quiet_hours_end      SMALLINT,
      created_at           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ notification_preferences");

  // ─────────────────────────────────────────────
  // TABLE 20: notification_templates
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS notification_templates (
      id            VARCHAR(36)   PRIMARY KEY,
      therapist_id  VARCHAR(36)   NOT NULL,
      category      VARCHAR(100)  NOT NULL,
      severity      VARCHAR(100)  NOT NULL,
      tone_en       TEXT,
      tone_kn       TEXT,
      next_steps_en JSON          NOT NULL DEFAULT ('[]'),
      next_steps_kn JSON          NOT NULL DEFAULT ('[]'),
      closing_en    TEXT,
      closing_kn    TEXT,
      active        BOOLEAN       NOT NULL DEFAULT TRUE,
      created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_therapist_category_severity (therapist_id, category, severity)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ notification_templates");

  // ─────────────────────────────────────────────
  // TABLE 21: auth_events (security and login audit trail)
  // ─────────────────────────────────────────────
  await client.query(`
    CREATE TABLE IF NOT EXISTS auth_events (
      id         VARCHAR(36) PRIMARY KEY,
      user_id    VARCHAR(36) NOT NULL,
      event_type VARCHAR(50) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_auth_events_user_created (user_id, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("  ✔ auth_events");

  // ─────────────────────────────────────────────
  // SEED DATA: 3 default therapists
  // ─────────────────────────────────────────────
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

  // Create dummy auth users for the seeded therapists
  const bcrypt = (await import("bcryptjs")).default;
  const dummyHash = await bcrypt.hash("Therapist@123", 10);

  for (const t of therapists) {
    // Insert into users table
    await client.query(
      `INSERT IGNORE INTO users (id, email, encrypted_password, raw_user_meta_data)
       VALUES (?, ?, ?, ?)`,
      [t.id, t.email, dummyHash, JSON.stringify({ name: t.name, role: "therapist" })]
    );

    // Insert into user_roles
    await client.query(
      `INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, 'therapist')`,
      [t.id]
    );

    // Insert into therapist_profiles
    await client.query(
      `INSERT IGNORE INTO therapist_profiles (id, name, role, phone, email, hours, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [t.id, t.name, t.role, t.phone, t.email, t.hours, t.bio]
    );

    // Insert into therapist_directory (public mirror)
    await client.query(
      `INSERT IGNORE INTO therapist_directory (id, name, role, bio, hours)
       VALUES (?, ?, ?, ?, ?)`,
      [t.id, t.name, t.role, t.bio, t.hours]
    );
  }

  console.log("  ✔ Seeded 3 default therapists");
  console.log("");
  console.log("🎉 All application tables created and seeded successfully in MySQL!");
  console.log(`📊 Database: '${dbName}' on ${dbHost}:${dbPort}`);
  console.log("");
  console.log("🚀 Next step: run the server with:");
  console.log("   npm run server:start");
  console.log("");
  console.log("🔑 Default therapist login password: Therapist@123");

  await client.end();
}

runMigration().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
