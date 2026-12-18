import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import {
  KOL_CATEGORIES,
  KOL_PLATFORMS,
  KOL_RATE_TYPES,
  type KolData,
  type KolProfile,
  type KolRateType,
  type KolRates,
  type KolSocial,
  type PublicKol,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const KOLS_PATH = path.join(DATA_DIR, "kols.json");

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

let writeQueue: Promise<unknown> = Promise.resolve();

/** Serialisasi mutasi file supaya dua registrasi bersamaan tidak saling timpa. */
function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(fn, fn);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(KOLS_PATH);
  } catch {
    await fs.writeFile(
      KOLS_PATH,
      JSON.stringify({ items: [] } satisfies KolData, null, 2),
      { encoding: "utf8", mode: 0o600 }
    );
  }
}

async function readKols(): Promise<KolProfile[]> {
  await ensureDataFile();
  const raw = await fs.readFile(KOLS_PATH, "utf8");
  const parsed = JSON.parse(raw) as KolData;
  if (!parsed || !Array.isArray(parsed.items)) {
    throw new Error("data/kols.json tidak valid");
  }
  return parsed.items;
}

async function writeKols(items: KolProfile[]): Promise<void> {
  await ensureDataFile();
  const tmpPath = `${KOLS_PATH}.${process.pid}.tmp`;
  await fs.writeFile(
    tmpPath,
    JSON.stringify({ items } satisfies KolData, null, 2),
    { encoding: "utf8", mode: 0o600 }
  );
  await fs.rename(tmpPath, KOLS_PATH);
}

function normalizeNickname(value: string): string {
  return value.trim().toLowerCase();
}

function toPublic(kol: KolProfile): PublicKol {
  const { passwordHash: _passwordHash, ...publicKol } = kol;
  void _passwordHash;
  return publicKol;
}

function sortKols<T extends { nickname: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.nickname.localeCompare(b.nickname, "en", { sensitivity: "base" })
  );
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

export async function listPublicKols(): Promise<PublicKol[]> {
  return sortKols(await readKols()).map(toPublic);
}

export async function getPublicKol(id: string): Promise<PublicKol | null> {
  const kol = (await readKols()).find((item) => item.id === id);
  return kol ? toPublic(kol) : null;
}

export async function authenticateKol(
  nickname: string,
  password: string
): Promise<PublicKol | null> {
  const key = normalizeNickname(nickname);
  const kol = (await readKols()).find(
    (item) => normalizeNickname(item.nickname) === key
  );

  if (!kol) {
    // Biaya bcrypt tetap dibayar supaya nickname tidak bisa ditebak lewat timing.
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    return null;
  }

  const ok = await bcrypt.compare(password, kol.passwordHash);
  return ok ? toPublic(kol) : null;
}

export async function createKol(
  fields: KolFields,
  password: string
): Promise<PublicKol> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const now = new Date().toISOString();

  return withWriteLock(async () => {
    const items = await readKols();
    const key = normalizeNickname(fields.nickname);
    if (items.some((item) => normalizeNickname(item.nickname) === key)) {
      throw new NicknameTakenError();
    }

    const kol: KolProfile = {
      id: randomUUID(),
      nickname: fields.nickname,
      category: fields.category,
      bio: fields.bio,
      socials: fields.socials,
      rates: fields.rates,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    items.push(kol);
    await writeKols(items);
    return toPublic(kol);
  });
}

export async function updateKol(
  id: string,
  fields: KolFields
): Promise<PublicKol | null> {
  return withWriteLock(async () => {
    const items = await readKols();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const key = normalizeNickname(fields.nickname);
    if (
      items.some(
        (item, i) => i !== index && normalizeNickname(item.nickname) === key
      )
    ) {
      throw new NicknameTakenError();
    }

    const updated: KolProfile = {
      ...items[index],
      nickname: fields.nickname,
      category: fields.category,
      bio: fields.bio,
      socials: fields.socials,
      rates: fields.rates,
      updatedAt: new Date().toISOString(),
    };
    items[index] = updated;
    await writeKols(items);
    return toPublic(updated);
  });
}

export async function deleteKol(id: string): Promise<boolean> {
  return withWriteLock(async () => {
    const items = await readKols();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) return false;
    await writeKols(next);
    return true;
  });
}
