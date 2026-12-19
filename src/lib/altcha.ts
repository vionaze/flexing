import {
  create,
  deriveHmacKeySecret,
  randomInt,
} from "altcha-lib/frameworks/nextjs";
import type { Store } from "altcha-lib/frameworks/types";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";
import { getPool } from "./pg";

/**
 * Store nonce ALTCHA yang sudah dipakai. setIfAbsent dipakai library supaya
 * payload yang sama tidak bisa lolos dua kali walau dikirim bersamaan.
 */
const altchaStore: Store = {
  async get(key) {
    const { rowCount } = await getPool().query(
      "select 1 from kol_altcha_used where nonce = $1 and expires_at > now()",
      [key]
    );
    return (rowCount ?? 0) > 0;
  },

  async set(key) {
    await getPool().query(
      `insert into kol_altcha_used (nonce, expires_at)
       values ($1, now() + interval '1 day')
       on conflict (nonce) do update set expires_at = excluded.expires_at`,
      [key]
    );
  },

  async setIfAbsent(key) {
    const result = await getPool().query(
      `insert into kol_altcha_used (nonce, expires_at)
       values ($1, now() + interval '1 day')
       on conflict (nonce) do nothing`,
      [key]
    );

    if (Math.random() < 0.02) {
      void getPool()
        .query("delete from kol_altcha_used where expires_at < now()")
        .catch(() => {});
    }

    return (result.rowCount ?? 0) > 0;
  },
};

type AltchaInstance = ReturnType<typeof create>;

let altchaPromise: Promise<AltchaInstance> | null = null;

function getAltcha(): Promise<AltchaInstance> {
  if (!altchaPromise) {
    altchaPromise = (async () => {
      const secret = process.env.ALTCHA_HMAC_SECRET;
      if (!secret) {
        throw new Error("ALTCHA_HMAC_SECRET belum di-set di .env.local");
      }

      return create({
        hmacSignatureSecret: secret,
        hmacKeySignatureSecret: await deriveHmacKeySecret(secret),
        deriveKey,
        createChallengeParameters: () => ({
          algorithm: "PBKDF2/SHA-256",
          cost: 5_000,
          counter: randomInt(5_000, 10_000),
          expiresAt: new Date(Date.now() + 15 * 60_000),
        }),
        store: altchaStore,
      });
    })();
  }

  return altchaPromise;
}

export async function altchaChallengeResponse(): Promise<Response> {
  const altcha = await getAltcha();
  return altcha.challengeHandler(new Request("http://localhost/"));
}

export interface CaptchaVerification {
  ok: boolean;
  error?: string;
}

/**
 * Verifikasi payload ALTCHA yang dikirim form. Payload harus dari challenge
 * endpoint kita (ditandatangani HMAC) dan belum pernah dipakai.
 */
export async function verifyAltchaPayload(
  payload: unknown
): Promise<CaptchaVerification> {
  if (typeof payload !== "string" || payload.length === 0) {
    return { ok: false, error: "Human verification is required." };
  }

  try {
    const altcha = await getAltcha();
    const request = new Request("http://localhost/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ altcha: payload }),
    });
    const response = await altcha.verifyHandler(request);
    const result = (await response.json()) as { error?: string | null };

    if (result.error) {
      // Jangan bocorkan detail internal (expired/replay/signature) ke user.
      console.warn("ALTCHA rejected payload:", result.error);
      return { ok: false, error: "Human verification failed. Please try again." };
    }
    return { ok: true };
  } catch (error) {
    console.error("ALTCHA verification error", error);
    return { ok: false, error: "Human verification failed." };
  }
}
