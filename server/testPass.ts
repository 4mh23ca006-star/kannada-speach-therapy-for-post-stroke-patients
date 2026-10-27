import { Client } from "pg";

const passwordsToTest = ["postgres", "root", "admin", "1234", "123456", "password", "system", ""];

async function testPasswords() {
  for (const password of passwordsToTest) {
    const client = new Client({
      host: "localhost",
      port: 5432,
      user: "postgres",
      password: password,
      database: "postgres",
    });
    try {
      await client.connect();
      console.log(`FOUND_PASSWORD:${password}`);
      await client.end();
      process.exit(0);
    } catch (e) {
      // ignore
    }
  }
  console.log("NO_PASSWORD_FOUND");
}

testPasswords();
