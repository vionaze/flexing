import { Pool } from "pg";

/**
 * Pool Postgres dipakai bersama oleh data KOL dan rate limiter.
 * Di-cache di globalThis supaya hot reload/dev tidak membuka pool baru terus.
 */
const globalForPg = globalThis as unknown as { kolPool?: Pool };

export function getPool(): Pool {
  if (!globalForPg.kolPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum di-set di .env.local");
    }

    const pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on("error", (error) => {
      console.error("Postgres pool error", error);
    });
    globalForPg.kolPool = pool;
  }

  return globalForPg.kolPool;
}
