import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Client } = pg;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL belum di-set");
  process.exit(1);
}

const sourcePath = path.join(process.cwd(), "data", "kols.json");
let raw;
try {
  raw = await readFile(sourcePath, "utf8");
} catch {
  console.log("data/kols.json tidak ada; tidak ada yang diimport");
  process.exit(0);
}

const parsed = JSON.parse(raw);
const items = Array.isArray(parsed?.items) ? parsed.items : [];
if (items.length === 0) {
  console.log("data/kols.json kosong; tidak ada yang diimport");
  process.exit(0);
}

const client = new Client({ connectionString: databaseUrl });
await client.connect();
let imported = 0;
let skipped = 0;
try {
  await client.query("begin");
  for (const item of items) {
    if (
      !item ||
      typeof item.id !== "string" ||
      typeof item.nickname !== "string" ||
      typeof item.category !== "string" ||
      typeof item.passwordHash !== "string" ||
      !Array.isArray(item.socials) ||
      !item.rates ||
      typeof item.rates !== "object"
    ) {
      throw new Error("Format data/kols.json tidak valid");
    }

    const result = await client.query(
      `insert into kol_profiles
         (id, nickname, category, bio, socials, rates, password_hash, created_at, updated_at)
       values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8, $9)
       on conflict (id) do nothing`,
      [
        item.id,
        item.nickname,
        item.category,
        typeof item.bio === "string" ? item.bio : null,
        JSON.stringify(item.socials),
        JSON.stringify(item.rates),
        item.passwordHash,
        item.createdAt ?? new Date().toISOString(),
        item.updatedAt ?? item.createdAt ?? new Date().toISOString(),
      ]
    );
    if (result.rowCount) {
      imported += 1;
      console.log(`imported: ${item.nickname}`);
    } else {
      skipped += 1;
      console.log(`skipped (id sudah ada): ${item.nickname}`);
    }
  }
  await client.query("commit");
  console.log(`selesai: ${imported} diimport, ${skipped} dilewati`);
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  await client.end();
}
