import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";

/**
 * Sesi KOL & admin KOL punya cookie sendiri supaya tidak tercampur dengan
 * sesi studio /adminku (password dan hak aksesnya beda).
 */
const KOL_SESSION_COOKIE = "feyber_kol_session";
const KOLS_ADMIN_COOKIE = "feyber_kols_admin";
const KOL_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 hari
const ADMIN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET belum di-set di .env.local");
  }
  return new TextEncoder().encode(secret);
}

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function createKolSession(kolId: string): Promise<void> {
  const token = await new SignJWT({ role: "kol" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(kolId)
    .setAudience("kol")
    .setIssuedAt()
    .setExpirationTime(`${KOL_TTL_SECONDS}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(KOL_SESSION_COOKIE, token, {
    ...cookieBase,
    maxAge: KOL_TTL_SECONDS,
  });
}

export async function getKolSessionId(): Promise<string | null> {
  const token = (await cookies()).get(KOL_SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
      audience: "kol",
    });
    if (payload.role !== "kol") return null;
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function destroyKolSession(): Promise<void> {
  (await cookies()).delete(KOL_SESSION_COOKIE);
}

export async function createKolsAdminSession(): Promise<void> {
  const token = await new SignJWT({ role: "kols-admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience("kols-admin")
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_TTL_SECONDS}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(KOLS_ADMIN_COOKIE, token, {
    ...cookieBase,
    maxAge: ADMIN_TTL_SECONDS,
  });
}

export async function isKolsAdmin(): Promise<boolean> {
  const token = (await cookies()).get(KOLS_ADMIN_COOKIE)?.value;
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
      audience: "kols-admin",
    });
    return payload.role === "kols-admin";
  } catch {
    return false;
  }
}

export async function destroyKolsAdminSession(): Promise<void> {
  (await cookies()).delete(KOLS_ADMIN_COOKIE);
}

/** Owner KOL atau admin KOL — dipakai endpoint edit/hapus/upload foto. */
export async function canManageKol(
  id: string
): Promise<"admin" | "self" | null> {
  if (await isKolsAdmin()) return "admin";
  const sessionId = await getKolSessionId();
  return sessionId === id ? "self" : null;
}

export function isKolsAdminConfigured(): boolean {
  return Boolean(process.env.KOLS_ADMIN_HASH);
}

export async function verifyKolsAdminPassword(
  password: string
): Promise<boolean> {
  const hash = process.env.KOLS_ADMIN_HASH;
  if (!hash) return false;
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}
