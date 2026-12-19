import {
  DEFAULT_KOL_AVATAR,
  isKolAvatarKey,
  type KolAvatarKey,
} from "@/lib/types";

function AvatarArt({ avatar }: { avatar: KolAvatarKey }) {
  switch (avatar) {
    case "amber":
      return (
        <>
          <rect width="64" height="64" fill="#1c1307" />
          <circle cx="16" cy="18" r="24" fill="#f59e0b" opacity="0.34" />
          <circle cx="48" cy="50" r="24" fill="#fbbf24" opacity="0.22" />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.2"
            opacity="0.82"
          />
          <circle cx="49" cy="14" r="2.4" fill="#fde68a" />
        </>
      );
    case "prism":
      return (
        <>
          <rect width="64" height="64" fill="#101218" />
          <polygon points="0,0 64,0 0,64" fill="#7c3aed" opacity="0.58" />
          <polygon points="64,64 64,0 0,64" fill="#f59e0b" opacity="0.46" />
          <polygon
            points="20,0 38,0 64,26 64,64 46,64 20,38"
            fill="#fbbf24"
            opacity="0.22"
          />
        </>
      );
    case "nova":
      return (
        <>
          <rect width="64" height="64" fill="#1b0d1c" />
          <circle cx="32" cy="32" r="28" fill="#2e1065" opacity="0.5" />
          <circle
            cx="32"
            cy="32"
            r="23"
            fill="none"
            stroke="#e879f9"
            strokeWidth="2"
            opacity="0.76"
          />
          <circle
            cx="32"
            cy="32"
            r="15"
            fill="none"
            stroke="#f472b6"
            strokeWidth="2"
            opacity="0.55"
          />
          <circle cx="52" cy="16" r="2.4" fill="#fdf4ff" />
          <circle cx="12" cy="46" r="1.8" fill="#f0abfc" />
        </>
      );
    case "mint":
      return (
        <>
          <rect width="64" height="64" fill="#071713" />
          <circle cx="46" cy="14" r="24" fill="#14b8a6" opacity="0.44" />
          <circle cx="14" cy="50" r="22" fill="#2dd4bf" opacity="0.22" />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="#5eead4"
            strokeWidth="2"
            opacity="0.76"
          />
          <circle cx="50" cy="50" r="2" fill="#99f6e4" />
        </>
      );
    case "grid":
      return (
        <>
          <rect width="64" height="64" fill="#0d141c" />
          <g fill="#7dd3fc" opacity="0.55">
            {[10, 26, 42, 58].flatMap((x) =>
              [10, 26, 42, 58].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" />
              ))
            )}
          </g>
          <circle
            cx="32"
            cy="32"
            r="25"
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="1.6"
            opacity="0.66"
          />
        </>
      );
    case "mono":
      return (
        <>
          <rect width="64" height="64" fill="#e5e7eb" />
          <polygon points="0,0 24,0 0,24" fill="#111318" opacity="0.82" />
          <polygon points="40,0 64,0 64,24" fill="#111318" opacity="0.55" />
          <polygon points="0,40 24,64 0,64" fill="#111318" opacity="0.55" />
          <polygon points="40,64 64,40 64,64" fill="#111318" opacity="0.82" />
        </>
      );
    case "sun":
      return (
        <>
          <rect width="64" height="64" fill="#1c1006" />
          <circle cx="32" cy="32" r="30" fill="#f59e0b" opacity="0.2" />
          <circle cx="32" cy="32" r="23" fill="#fbbf24" opacity="0.3" />
          <circle
            cx="32"
            cy="32"
            r="25"
            fill="none"
            stroke="#fb923c"
            strokeWidth="2"
            opacity="0.8"
          />
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="none"
            stroke="#fde68a"
            strokeWidth="2"
            strokeDasharray="2.2 5.5"
            opacity="0.75"
          />
        </>
      );
    case "orbit":
    default:
      return (
        <>
          <rect width="64" height="64" fill="#1a1030" />
          <circle cx="48" cy="16" r="26" fill="#7c3aed" opacity="0.55" />
          <circle cx="18" cy="52" r="18" fill="#c084fc" opacity="0.2" />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="#c084fc"
            strokeWidth="2.2"
            opacity="0.82"
          />
          <circle cx="51" cy="14" r="2.6" fill="#f5f3ff" />
          <circle cx="12" cy="44" r="1.8" fill="#c084fc" />
        </>
      );
  }
}

export function KolAvatar({
  avatar,
  name,
  size = 44,
  className = "",
}: {
  avatar: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const key: KolAvatarKey = isKolAvatarKey(avatar)
    ? avatar
    : DEFAULT_KOL_AVATAR;
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-bg-2 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" focusable="false">
        <AvatarArt avatar={key} />
        <circle cx="32" cy="32" r="16.5" fill="#08090c" opacity="0.62" />
        <text
          x="32"
          y="33"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="27"
          fontWeight="700"
          fill="#f8fafc"
          style={{
            fontFamily: "var(--font-body), ui-sans-serif, system-ui, sans-serif",
          }}
        >
          {initial}
        </text>
      </svg>
    </span>
  );
}
