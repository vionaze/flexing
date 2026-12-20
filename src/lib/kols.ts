import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { getPool } from "./pg";
import {
  KOL_CATEGORIES,
  KOL_PLATFORMS,
  KOL_RATE_TYPES,
  type KolProfile,
  type KolRateType,
  type KolStatus,
  type KolRates,
  type KolSocial,
  type PublicKol,
} from "./types";

const BCRYPT_ROUNDS = 12;
const MAX_SOCIALS = 6;
const MAX_BIO = 280;
const MAX_NICKNAME = 50;
const MAX_RATE = 1_000_000;

/**
 * Hash dummy untuk menyamakan biaya bcrypt saat nickname tidak ditemukan,
 * supaya login tidak bisa dipakai menebak nickname lewat timing.
 */
const DUMMY_PASSWORD_HASH =
  "$2b$12$oGyWwwCK/FLXbmKiWulFxesK.Uaf0BHcMt6npreoYuYmsF/3ZPvFO";

export class NicknameTakenError extends Error {
  constructor() {
    super("Nickname sudah dipakai");
    this.name = "NicknameTakenError";
  }
}

export interface KolFields {
  nickname: string;
  category: string;
  bio?: string;
  socials: KolSocial[];
  rates: KolRates;
}

type ParseResult =
  | { ok: true; value: KolFields }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface KolPublicRow {
  id: string;
  nickname: string;
  category: string;
  status: KolStatus;
  avatar_updated_at: Date | null;
  bio: string | null;
  socials: KolSocial[];
  rates: KolRates;
  created_at: Date;
  updated_at: Date;
}

interface KolRow extends KolPublicRow {
  password_hash: string;
}

const PUBLIC_COLUMNS =
  "id, nickname, category, status, avatar_updated_at, bio, socials, rates, created_at, updated_at";
const PROFILE_COLUMNS = `${PUBLIC_COLUMNS}, password_hash`;

function sortKols<T extends { nickname: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.nickname.localeCompare(b.nickname, "en", { sensitivity: "base" })
  );
}

function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  );
}

function rowToPublic(row: KolPublicRow): PublicKol {
  return {
    id: row.id,
    nickname: row.nickname,
    category: row.category,
    status: row.status,
    avatarUrl: row.avatar_updated_at
      ? `/api/kols/${row.id}/avatar?v=${row.avatar_updated_at.getTime()}`
      : null,
    bio: row.bio ?? undefined,
    socials: row.socials,
    rates: row.rates,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function rowToProfile(row: KolRow): KolProfile {
  return {
    ...rowToPublic(row),
    passwordHash: row.password_hash,
  };
}

function toPublic(kol: KolProfile): PublicKol {
  const { passwordHash: _passwordHash, ...publicKol } = kol;
  void _passwordHash;
  return publicKol;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isEmptyValue(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  );
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value.trim());
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Validasi + normalisasi field profil KOL dari body request.
 * Password divalidasi terpisah lewat `passwordProblem`.
 */
export function parseKolFields(body: unknown): ParseResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Body tidak valid" };
  }
  const input = body as Record<string, unknown>;

  const nickname =
    typeof input.nickname === "string" ? input.nickname.trim() : "";
  if (nickname.length < 2 || nickname.length > MAX_NICKNAME) {
    return {
      ok: false,
      error: `Nickname harus ${2}-${MAX_NICKNAME} karakter`,
    };
  }
  if (/[\u0000-\u001f\u007f]/.test(nickname)) {
    return { ok: false, error: "Nickname tidak boleh berisi karakter kontrol" };
  }

  const category = typeof input.category === "string" ? input.category : "";
  if (!(KOL_CATEGORIES as readonly string[]).includes(category)) {
    return {
      ok: false,
      error: `Kategori harus salah satu dari: ${KOL_CATEGORIES.join(", ")}`,
    };
  }

  let bio: string | undefined;
  if (input.bio !== undefined && input.bio !== null) {
    if (typeof input.bio !== "string") {
      return { ok: false, error: "Bio tidak valid" };
    }
    const trimmedBio = input.bio.trim();
    if (trimmedBio.length > MAX_BIO) {
      return { ok: false, error: `Bio maksimal ${MAX_BIO} karakter` };
    }
    bio = trimmedBio || undefined;
  }

  const rawSocials = Array.isArray(input.socials) ? input.socials : [];
  if (rawSocials.length === 0) {
    return { ok: false, error: "Isi minimal satu social media" };
  }
  if (rawSocials.length > MAX_SOCIALS) {
    return {
      ok: false,
      error: `Maksimal ${MAX_SOCIALS} social media per profil`,
    };
  }

  const socials: KolSocial[] = [];
  for (const entry of rawSocials) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, error: "Social media tidak valid" };
    }
    const raw = entry as Record<string, unknown>;
    const platform = typeof raw.platform === "string" ? raw.platform : "";
    const url = typeof raw.url === "string" ? raw.url.trim() : "";

    if (!(KOL_PLATFORMS as readonly string[]).includes(platform)) {
      return { ok: false, error: `Platform "${platform}" tidak dikenal` };
    }
    if (!isHttpUrl(url)) {
      return {
        ok: false,
        error: `URL ${platform} harus diawali http:// atau https://`,
      };
    }
    socials.push({ platform, url });
  }

  if (input.rates === undefined || input.rates === null) {
    return { ok: false, error: "Isi minimal satu rate" };
  }
  if (typeof input.rates !== "object" || Array.isArray(input.rates)) {
    return { ok: false, error: "Rate tidak valid" };
  }
  const rawRates = input.rates as Record<string, unknown>;

  const rates: KolRates = {};
  for (const { key } of KOL_RATE_TYPES) {
    const rawRate = rawRates[key];
    if (rawRate === undefined || rawRate === null) continue;
    if (typeof rawRate !== "object" || Array.isArray(rawRate)) {
      return { ok: false, error: `Rate ${key} tidak valid` };
    }
    const rate = rawRate as Record<string, unknown>;
    const minEmpty = isEmptyValue(rate.min);
    const maxEmpty = isEmptyValue(rate.max);

    if (minEmpty && maxEmpty) continue;
    if (minEmpty !== maxEmpty) {
      return {
        ok: false,
        error: `Rate ${key} harus diisi min dan max sekaligus`,
      };
    }

    const min = toFiniteNumber(rate.min);
    const max = toFiniteNumber(rate.max);
    if (min === null || max === null) {
      return { ok: false, error: `Rate ${key} harus berupa angka` };
    }
    if (
      !Number.isInteger(min) ||
      !Number.isInteger(max) ||
      min < 0 ||
      max < 0 ||
      max > MAX_RATE
    ) {
      return {
        ok: false,
        error: `Rate ${key} harus bilangan bulat 0-${MAX_RATE} USD`,
      };
    }
    if (max < min) {
      return {
        ok: false,
        error: `Rate ${key}: harga max tidak boleh lebih kecil dari min`,
      };
    }

    rates[key as KolRateType] = { min, max };
  }

  if (Object.keys(rates).length === 0) {
    return { ok: false, error: "Isi minimal satu rate" };
  }

  return {
    ok: true,
    value: {
      nickname,
      category,
      bio,
      socials,
      rates,
    },
  };
}

/** Pesan error kalau password tidak valid, null kalau OK. */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== "string" || password.length === 0) {
    return "Password wajib diisi";
  }
  if (password.length < 8) {
    return "Password minimal 8 karakter";
  }
  if (password.length > 128) {
    return "Password maksimal 128 karakter";
  }
  return null;
}

/** Hanya profil yang sudah di-approve admin — dipakai halaman publik/agency. */
export async function listPublicKols(): Promise<PublicKol[]> {
  const { rows } = await getPool().query<KolPublicRow>(
    `select ${PUBLIC_COLUMNS}
     from kol_profiles
     where status = 'approved'`
  );
  return sortKols(rows.map(rowToPublic));
}

/** Semua profil (termasuk pending) — hanya untuk dashboard admin. */
export async function listAllKolsForAdmin(): Promise<PublicKol[]> {
  const { rows } = await getPool().query<KolPublicRow>(
    `select ${PUBLIC_COLUMNS} from kol_profiles`
  );
  return sortKols(rows.map(rowToPublic));
}

export async function getPublicKol(id: string): Promise<PublicKol | null> {
  if (!isValidUuid(id)) return null;

  const { rows } = await getPool().query<KolPublicRow>(
    `select ${PUBLIC_COLUMNS} from kol_profiles where id = $1`,
    [id]
  );
  return rows[0] ? rowToPublic(rows[0]) : null;
}

/** Profil approved untuk endpoint publik; pending dianggap tidak ada. */
export async function getApprovedKol(id: string): Promise<PublicKol | null> {
  if (!isValidUuid(id)) return null;

  const { rows } = await getPool().query<KolPublicRow>(
    `select ${PUBLIC_COLUMNS}
     from kol_profiles
     where id = $1 and status = 'approved'`,
    [id]
  );
  return rows[0] ? rowToPublic(rows[0]) : null;
}

export async function setKolStatus(
  id: string,
  status: KolStatus
): Promise<PublicKol | null> {
  if (!isValidUuid(id)) return null;

  const { rows } = await getPool().query<KolPublicRow>(
    `update kol_profiles
     set status = $2, updated_at = now()
     where id = $1
     returning ${PUBLIC_COLUMNS}`,
    [id, status]
  );
  return rows[0] ? rowToPublic(rows[0]) : null;
}

export interface KolAvatarFile {
  mimeType: string;
  data: Buffer;
}

export async function getKolAvatar(id: string): Promise<KolAvatarFile | null> {
  if (!isValidUuid(id)) return null;

  const { rows } = await getPool().query<{
    mime_type: string;
    data: Buffer;
  }>(
    "select mime_type, data from kol_avatar_files where profile_id = $1",
    [id]
  );
  const row = rows[0];
  return row ? { mimeType: row.mime_type, data: row.data } : null;
}

export async function saveKolAvatar(
  id: string,
  mimeType: string,
  data: Buffer
): Promise<PublicKol | null> {
  if (!isValidUuid(id)) return null;

  const client = await getPool().connect();
  try {
    await client.query("begin");
    const exists = await client.query(
      "select id from kol_profiles where id = $1 for update",
      [id]
    );
    if (!exists.rowCount) {
      await client.query("rollback");
      return null;
    }

    await client.query(
      `insert into kol_avatar_files (profile_id, mime_type, data, updated_at)
       values ($1, $2, $3, now())
       on conflict (profile_id) do update
         set mime_type = excluded.mime_type,
             data = excluded.data,
             updated_at = now()`,
      [id, mimeType, data]
    );

    const { rows } = await client.query<KolPublicRow>(
      `update kol_profiles
       set avatar_updated_at = now(), updated_at = now()
       where id = $1
       returning ${PUBLIC_COLUMNS}`,
      [id]
    );
    await client.query("commit");
    return rows[0] ? rowToPublic(rows[0]) : null;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function removeKolAvatar(id: string): Promise<PublicKol | null> {
  if (!isValidUuid(id)) return null;

  const client = await getPool().connect();
  try {
    await client.query("begin");
    const { rows } = await client.query<KolPublicRow>(
      `update kol_profiles
       set avatar_updated_at = null, updated_at = now()
       where id = $1
       returning ${PUBLIC_COLUMNS}`,
      [id]
    );
    if (!rows[0]) {
      await client.query("rollback");
      return null;
    }

    await client.query(
      "delete from kol_avatar_files where profile_id = $1",
      [id]
    );
    await client.query("commit");
    return rowToPublic(rows[0]);
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function authenticateKol(
  nickname: string,
  password: string
): Promise<PublicKol | null> {
  const { rows } = await getPool().query<KolRow>(
    `select ${PROFILE_COLUMNS}
     from kol_profiles
     where lower(btrim(nickname)) = lower(btrim($1))
     limit 1`,
    [nickname]
  );

  const row = rows[0];
  if (!row) {
    // Biaya bcrypt tetap dibayar supaya nickname tidak bisa ditebak lewat timing.
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    return null;
  }

  const ok = await bcrypt.compare(password, row.password_hash);
  return ok ? toPublic(rowToProfile(row)) : null;
}

export async function createKol(
  fields: KolFields,
  password: string
): Promise<PublicKol> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const { rows } = await getPool().query<KolPublicRow>(
      `insert into kol_profiles
         (id, nickname, category, bio, socials, rates, password_hash)
       values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)
       returning ${PUBLIC_COLUMNS}`,
      [
        randomUUID(),
        fields.nickname,
        fields.category,
        fields.bio ?? null,
        JSON.stringify(fields.socials),
        JSON.stringify(fields.rates),
        passwordHash,
      ]
    );

    const row = rows[0];
    if (!row) throw new Error("Insert KOL tidak mengembalikan baris");
    return rowToPublic(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw new NicknameTakenError();
    throw error;
  }
}

export async function updateKol(
  id: string,
  fields: KolFields
): Promise<PublicKol | null> {
  if (!isValidUuid(id)) return null;

  try {
    const { rows } = await getPool().query<KolPublicRow>(
      `update kol_profiles
       set nickname = $2,
           category = $3,
           bio = $4,
           socials = $5::jsonb,
           rates = $6::jsonb,
           updated_at = now()
       where id = $1
       returning ${PUBLIC_COLUMNS}`,
      [
        id,
        fields.nickname,
        fields.category,
        fields.bio ?? null,
        JSON.stringify(fields.socials),
        JSON.stringify(fields.rates),
      ]
    );

    return rows[0] ? rowToPublic(rows[0]) : null;
  } catch (error) {
    if (isUniqueViolation(error)) throw new NicknameTakenError();
    throw error;
  }
}

export async function deleteKol(id: string): Promise<boolean> {
  if (!isValidUuid(id)) return false;

  const result = await getPool().query(
    "delete from kol_profiles where id = $1",
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}
