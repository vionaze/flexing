/** Batas upload PFP KOL: file asli maksimal 5 MB, lalu di-resize ke 512×512 WebP. */
export const KOL_AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const KOL_AVATAR_MAX_INPUT_PIXELS = 30_000_000;
export const KOL_AVATAR_SIZE = 512;
export const KOL_AVATAR_ACCEPT = "image/jpeg,image/png,image/webp";
export const DEFAULT_KOL_AVATAR_URL = "/kols/pfp/default.png";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

/** Validasi cepat sisi client; server tetap memeriksa isi file dengan sharp. */
export function avatarFileProblem(file: File): string | null {
  if (file.size === 0) return "That photo file is empty.";
  if (file.size > KOL_AVATAR_MAX_BYTES) {
    return "Photo is too large. Maximum 5 MB.";
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return "Use a JPG, PNG, or WebP image.";
  }
  return null;
}
