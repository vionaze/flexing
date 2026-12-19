import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { getPool } from "./pg";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/** IP klien dari header Cloudflare/nginx; fallback "unknown" (mis. saat dev). */
export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp?.trim()) return cfIp.trim();

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function hashSubject(subject: string): string {
  return createHash("sha256").update(subject).digest("hex");
}

/**
 * Fixed-window rate limit yang atomik di Postgres.
 * Key disimpan sebagai hash supaya IP/nickname mentah tidak tersimpan di tabel.
 */
export async function consumeRateLimit(
  scope: string,
  subject: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const key = `${scope}:${hashSubject(subject)}`;
  const pool = getPool();
  const { rows } = await pool.query<{
    count: number;
    window_start: Date;
  }>(
    `insert into kol_rate_limits (key, window_start, count)
     values ($1, now(), 1)
     on conflict (key) do update set
       count = case
         when kol_rate_limits.window_start <= now() - ($2::int * interval '1 second')
           then 1
         else kol_rate_limits.count + 1
       end,
       window_start = case
         when kol_rate_limits.window_start <= now() - ($2::int * interval '1 second')
           then now()
         else kol_rate_limits.window_start
       end
     returning count, window_start`,
    [key, windowSeconds]
  );

  // Bersih-bersih oportunistik: hapus bucket yang sudah lama sekali.
  if (Math.random() < 0.02) {
    void pool
      .query(
        "delete from kol_rate_limits where window_start < now() - interval '1 day'"
      )
      .catch(() => {});
  }

  const row = rows[0];
  if (!row) {
    return { allowed: false, remaining: 0, retryAfterSeconds: windowSeconds };
  }

  const elapsedMs = Date.now() - row.window_start.getTime();
  const retryAfterSeconds = Math.max(
    0,
    Math.ceil((windowSeconds * 1000 - elapsedMs) / 1000)
  );

  return {
    allowed: row.count <= limit,
    remaining: Math.max(0, limit - row.count),
    retryAfterSeconds,
  };
}

export function tooManyRequests(
  result: RateLimitResult,
  message = "Too many attempts. Please wait and try again."
): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(1, result.retryAfterSeconds)),
      },
    }
  );
}
