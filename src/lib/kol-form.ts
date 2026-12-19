import {
  KOL_CATEGORIES,
  KOL_PLATFORMS,
  KOL_RATE_TYPES,
  DEFAULT_KOL_AVATAR,
  type KolAvatarKey,
  type KolRate,
  type KolRateType,
  type KolSocial,
  type PublicKol,
} from "./types";

export interface KolRateForm {
  min: string;
  max: string;
}

export type KolRateFormMap = Record<KolRateType, KolRateForm>;

/** State form KOL — angka disimpan sebagai string supaya input tetap natural. */
export interface KolFormState {
  nickname: string;
  category: string;
  avatar: KolAvatarKey;
  bio: string;
  socials: KolSocial[];
  rates: KolRateFormMap;
}

export interface KolPayloadRate {
  /** String kosong dipertahankan supaya server bisa menolak rate yang setengah diisi. */
  min: number | "";
  max: number | "";
}

export interface KolPayload {
  nickname: string;
  category: string;
  avatar: KolAvatarKey;
  bio: string;
  socials: KolSocial[];
  rates: Partial<Record<KolRateType, KolPayloadRate>>;
}

function emptyRates(): KolRateFormMap {
  const rates = {} as KolRateFormMap;
  for (const { key } of KOL_RATE_TYPES) {
    rates[key] = { min: "", max: "" };
  }
  return rates;
}

export function emptyKolForm(): KolFormState {
  return {
    nickname: "",
    category: KOL_CATEGORIES[0],
    avatar: DEFAULT_KOL_AVATAR,
    bio: "",
    socials: [{ platform: KOL_PLATFORMS[0], url: "" }],
    rates: emptyRates(),
  };
}

export function kolToForm(kol: PublicKol): KolFormState {
  const rates = emptyRates();
  for (const { key } of KOL_RATE_TYPES) {
    const rate = kol.rates[key];
    if (rate) {
      rates[key] = { min: String(rate.min), max: String(rate.max) };
    }
  }

  return {
    nickname: kol.nickname,
    category: kol.category,
    avatar: kol.avatar,
    bio: kol.bio ?? "",
    socials:
      kol.socials.length > 0
        ? kol.socials.map((social) => ({ ...social }))
        : [{ platform: KOL_PLATFORMS[0], url: "" }],
    rates,
  };
}

/**
 * Ubah state form jadi payload API. Baris social kosong dibuang, format rate
 * yang dua-duanya kosong dilewati. Validasi sebenarnya tetap di server.
 */
export function formToKolPayload(form: KolFormState): KolPayload {
  const socials = form.socials
    .map((social) => ({
      platform: social.platform,
      url: social.url.trim(),
    }))
    .filter((social) => social.url.length > 0);

  const rates: Partial<Record<KolRateType, KolPayloadRate>> = {};
  for (const { key } of KOL_RATE_TYPES) {
    const { min, max } = form.rates[key];
    if (min.trim() === "" && max.trim() === "") continue;
    rates[key] = {
      min: min.trim() === "" ? "" : Number(min),
      max: max.trim() === "" ? "" : Number(max),
    };
  }

  return {
    nickname: form.nickname.trim(),
    category: form.category,
    avatar: form.avatar,
    bio: form.bio.trim(),
    socials,
    rates,
  };
}

/** "$50-$100" — atau "$50" kalau min dan max sama. */
export function formatRate(rate: KolRate): string {
  return rate.min === rate.max
    ? `$${rate.min}`
    : `$${rate.min}-$${rate.max}`;
}

export function formatRateForm(rate: KolRateForm): string | null {
  if (rate.min.trim() === "" || rate.max.trim() === "") return null;
  const min = Number(rate.min);
  const max = Number(rate.max);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  return formatRate({ min, max });
}
