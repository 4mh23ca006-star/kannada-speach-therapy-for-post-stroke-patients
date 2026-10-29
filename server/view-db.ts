import { sqlite, DB_PATH } from "./sqlite-db.ts";

function viewDatabase() {
  console.log("\n=======================================================");
  console.log(`🔍 Inspecting SQLite Database: ${DB_PATH}`);
  console.log("=======================================================\n");

  try {
    const targetTable = process.argv[2];

    if (targetTable) {
      console.log(`📌 Inspecting Table: \x1b[36m${targetTable}\x1b[0m\n`);
      const countRes: any = sqlite.prepare(`SELECT COUNT(*) as cnt FROM "${targetTable}"`).get();
      const rows = sqlite.prepare(`SELECT * FROM "${targetTable}"`).all();
      console.log(`Total rows: \x1b[33m${countRes?.cnt || 0}\x1b[0m\n`);
      if (rows.length > 0) {
        console.table(rows);
      } else {
        console.log("   (empty table)");
      }
      return;
    }

    const tables: any[] = sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC")
      .all();

    console.log(`📋 Found ${tables.length} tables in database.\n`);
    console.log("💡 Tip: View a specific table with: npm run db:view <table_name>");
    console.log("   Example: npm run db:view patients\n");

    for (const t of tables) {
      const table = t.name;
      const countRes: any = sqlite.prepare(`SELECT COUNT(*) as cnt FROM "${table}"`).get();
      const count = countRes?.cnt || 0;
      const rows = sqlite.prepare(`SELECT * FROM "${table}" LIMIT 5`).all();

      console.log(`\n📌 Table: \x1b[36m${table}\x1b[0m (Total rows: \x1b[33m${count}\x1b[0m)`);
      if (rows.length > 0) {
        console.table(rows);
      } else {
        console.log("   (empty table)");
      }
    }

    console.log("\n✅ Done. You can also view and edit this visually in 'DB Browser for SQLite'.");
  } catch (err: any) {
    console.error("❌ Error querying SQLite database:", err.message);
  }
}

viewDatabase();
