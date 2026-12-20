import Image from "next/image";
import { DEFAULT_KOL_AVATAR_URL } from "@/lib/kol-avatar";

export function KolAvatar({
  src,
  size = 44,
  className = "",
}: {
  src: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-bg-2 ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={src ?? DEFAULT_KOL_AVATAR_URL}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="h-full w-full object-cover"
      />
    </span>
  );
}
