import { readFile } from "node:fs/promises";
import pg from "pg";

const { Client } = pg;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL belum di-set");
  process.exit(1);
}

const schema = await readFile(
  new URL("./kols-schema.sql", import.meta.url),
  "utf8"
);

const client = new Client({ connectionString: databaseUrl });
await client.connect();
try {
  await client.query("begin");
  await client.query(schema);
  await client.query("commit");
  console.log("schema KOL siap");
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  await client.end();
}
