// Mirrors core tables from Cloud DB to the user's external Postgres
// (connection string in EXTERNAL_DATABASE_URL). Idempotent UPSERTs on id.
// Triggered manually (button on therapist dashboard) or by cron.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import pg from "npm:pg@8.11.5";

const { Client } = pg;

const TABLES = [
  "patients",
  "user_roles",
  "therapy_sessions",
  "speech_attempts",
  "appointments",
  "secure_messages",
  "intake_assessments",
  "soap_notes",
  "practice_words",
  "practice_plans",
  "reminders",
  "agent_insights",
];

// Minimal schema mirror — we recreate tables on the remote side as JSONB blobs
// keyed by id. Lossless and tolerant of source-schema drift.
const ENSURE_SQL = `
  CREATE TABLE IF NOT EXISTS mirror_meta (
    table_name TEXT PRIMARY KEY,
    last_sync_at TIMESTAMPTZ
  );
`;

function tableDDL(name: string) {
  return `CREATE TABLE IF NOT EXISTS mirror_${name} (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const externalUrl = Deno.env.get("EXTERNAL_DATABASE_URL");
    if (!externalUrl) throw new Error("EXTERNAL_DATABASE_URL not configured");
    let externalHost = "";
    try {
      externalHost = new URL(externalUrl).hostname;
    } catch {
      throw new Error("EXTERNAL_DATABASE_URL is not a valid database connection string");
    }
    if (["localhost", "127.0.0.1", "::1"].includes(externalHost)) {
      throw new Error(
        "External database URL points to localhost. Add the public pooled connection string to EXTERNAL_DATABASE_URL."
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(supabaseUrl, anon, {
      global: { headers: { Authorization: authHeader } },
    });
    const admin = createClient(supabaseUrl, service);

    const token = authHeader.replace("Bearer ", "");
    const { data: claims } = await userClient.auth.getClaims(token);
    if (!claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: role } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", claims.claims.sub)
      .maybeSingle();
    if (role?.role !== "therapist") {
      return new Response(JSON.stringify({ error: "Therapist only" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const pg = new Client({
      connectionString: externalUrl,
      ssl: externalUrl.includes("sslmode=") ? undefined : { rejectUnauthorized: false },
    });
    await pg.connect();
    await pg.query(ENSURE_SQL);

    const report: Record<string, number> = {};
    for (const table of TABLES) {
      await pg.query(tableDDL(table));
      const { data: rows, error } = await admin.from(table).select("*").limit(10000);
      if (error || !rows) {
        report[table] = -1;
        continue;
      }
      // Batched upsert
      for (let i = 0; i < rows.length; i += 200) {
        const chunk = rows.slice(i, i + 200);
        const values: any[] = [];
        const placeholders: string[] = [];
        chunk.forEach((r: any, idx) => {
          const base = idx * 2;
          placeholders.push(`($${base + 1}, $${base + 2}::jsonb)`);
          values.push(String(r.id), JSON.stringify(r));
        });
        await pg.query(
          `INSERT INTO mirror_${table}(id, data) VALUES ${placeholders.join(",")}
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, synced_at = now()`,
          values
        );
      }
      report[table] = rows.length;
      await pg.query(
        `INSERT INTO mirror_meta(table_name, last_sync_at) VALUES ($1, now())
         ON CONFLICT (table_name) DO UPDATE SET last_sync_at = now()`,
        [table]
      );
    }
    await pg.end();

    return new Response(
      JSON.stringify({ ok: true, report, syncedAt: new Date().toISOString() }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("mirror-external-db error:", e);
    const message = e instanceof Error && e.message ? e.message : "External database sync failed";
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: message.includes("localhost") || message.includes("connection string") ? 400 : 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
