export type Track = "si" | "web3";
export type Lang = "en" | "id";

export type MediaType = "video" | "image";

export const PORTO_CATEGORIES = [
  "porto video",
  "porto cpp",
  "porto contest winner",
  "award",
  "porto gambar",
] as const;

export interface PortfolioItem {
  id: string;
  track: Track;
  title: string;
  description: string;
  url: string;
  tags: string[];
  image?: string;
  source: "ai" | "manual";
  titleId?: string;
  descriptionId?: string;
  /* SI: media + metadata tambahan */
  mediaUrl?: string;
  mediaType?: MediaType;
  category?: string;
  date?: string;
  dateEnd?: string;
  keterangan?: string;
  /* WEB3: deskripsi kerja + durasi per tahun */
  roleDesc?: string;
  yearStart?: string;
  yearEnd?: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioData {
  items: PortfolioItem[];
}

export type LogAction =
  | "init"
  | "login"
  | "logout"
  | "login_failed"
  | "create"
  | "update"
  | "delete"
  | "enrich"
  | "settings"
  | "kol_register"
  | "kol_update"
  | "kol_delete"
  | "kol_login"
  | "kol_login_failed"
  | "kol_logout"
  | "kol_admin_login"
  | "kol_admin_login_failed"
  | "kol_admin_logout"
  | "kol_approve"
  | "kol_unapprove";

export interface LogEntry {
  timestamp: string;
  action: LogAction;
  actor: string;
  summary: string;
  detail?: string;
}

/* -------------------------------------------------------------------------- */
/*  KOL roster — di bawah manajemen FEYBER                                     */
/* -------------------------------------------------------------------------- */

export type KolRateType = "post" | "quote" | "threads" | "pinned3d";

export interface KolRate {
  min: number;
  max: number;
}

export type KolRates = Partial<Record<KolRateType, KolRate>>;

export interface KolSocial {
  platform: string;
  url: string;
}

export const KOL_AVATARS = [
  { key: "orbit", label: "Orbit" },
  { key: "amber", label: "Amber" },
  { key: "prism", label: "Prism" },
  { key: "nova", label: "Nova" },
  { key: "mint", label: "Mint" },
  { key: "grid", label: "Grid" },
  { key: "mono", label: "Mono" },
  { key: "sun", label: "Sun" },
] as const;

export type KolAvatarKey = (typeof KOL_AVATARS)[number]["key"];
export const DEFAULT_KOL_AVATAR: KolAvatarKey = "orbit";

export function isKolAvatarKey(value: unknown): value is KolAvatarKey {
  return (
    typeof value === "string" &&
    KOL_AVATARS.some((avatar) => avatar.key === value)
  );
}

export type KolStatus = "pending" | "approved";

export interface KolProfile {
  id: string;
  nickname: string;
  category: string;
  /** Baru tampil di roster/agency setelah admin approve. */
  status: KolStatus;
  /** Default PFP key — lihat `KOL_AVATARS`. */
  avatar: KolAvatarKey;
  bio?: string;
  socials: KolSocial[];
  rates: KolRates;
  /** Hanya disimpan sebagai hash bcrypt — tidak pernah dikirim ke klien. */
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicKol = Omit<KolProfile, "passwordHash">;

export const KOL_CATEGORIES = ["AI"] as const;

export const KOL_PLATFORMS = [
  "X / Twitter",
  "Instagram",
  "TikTok",
  "YouTube",
  "Threads",
  "LinkedIn",
  "Other",
] as const;

export const KOL_RATE_TYPES = [
  { key: "post", label: "Post", short: "Post" },
  { key: "quote", label: "Quote", short: "Quote" },
  { key: "threads", label: "Threads", short: "Threads" },
  { key: "pinned3d", label: "Pinned post · 3 days", short: "Pinned 3d" },
] as const satisfies readonly {
  key: KolRateType;
  label: string;
  short: string;
}[];
