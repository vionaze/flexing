import Image from "next/image";
import {
  DEFAULT_KOL_AVATAR,
  isKolAvatarKey,
  type KolAvatarKey,
} from "@/lib/types";

const AVATAR_SRC: Record<KolAvatarKey, string> = {
  orbit: "/kols/pfp/orbit.png",
  amber: "/kols/pfp/amber.png",
  prism: "/kols/pfp/prism.png",
  nova: "/kols/pfp/nova.png",
  mint: "/kols/pfp/mint.png",
  grid: "/kols/pfp/grid.png",
  mono: "/kols/pfp/mono.png",
  sun: "/kols/pfp/sun.png",
};

export function KolAvatar({
  avatar,
  size = 44,
  className = "",
}: {
  avatar: string;
  size?: number;
  className?: string;
}) {
  const key: KolAvatarKey = isKolAvatarKey(avatar)
    ? avatar
    : DEFAULT_KOL_AVATAR;

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-bg-2 ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={AVATAR_SRC[key]}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="h-full w-full object-cover"
        style={{ imageRendering: "pixelated" }}
      />
    </span>
  );
}
