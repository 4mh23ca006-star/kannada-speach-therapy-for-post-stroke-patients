import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const dbHost = process.env.DB_HOST || "localhost";
const dbPort = parseInt(process.env.DB_PORT || "3306", 10);
const dbUser = process.env.DB_USER || "root";
const dbPassword = process.env.DB_PASSWORD || "";
const dbName = process.env.DB_NAME || "kannada_speak_aid";

async function viewDatabase() {
  console.log("\n=======================================================");
  console.log(`🔍 Connecting to MySQL [${dbUser}@${dbHost}:${dbPort}/${dbName}]...`);
  console.log("=======================================================\n");

  try {
    const connection = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      database: dbName,
    });

    const [tableRows]: any = await connection.query("SHOW TABLES");
    const tables = tableRows.map((r: any) => Object.values(r)[0] as string);

    console.log(`📋 Found ${tables.length} tables in '${dbName}':\n`);

    for (const table of tables) {
      const [countRes]: any = await connection.query(`SELECT COUNT(*) as cnt FROM \`${table}\``);
      const count = countRes[0].cnt;
      
      const [rows]: any = await connection.query(`SELECT * FROM \`${table}\` LIMIT 10`);
      
      console.log(`\n📌 Table: \x1b[36m${table}\x1b[0m (Total rows: \x1b[33m${count}\x1b[0m)`);
      if (rows.length > 0) {
        console.table(rows);
      } else {
        console.log("   (empty table)");
      }
    }

    await connection.end();
    console.log("\n✅ Done.");
  } catch (err: any) {
    console.error("❌ Error querying database:", err.message);
  }
}

viewDatabase();
