import type { Avatar } from "@/lib/profile/avatar";

// Personagem do jogador em SVG (arte própria). Só usa as cores da lista fechada.

export function AvatarView({
  avatar,
  size = 64,
}: {
  avatar: Avatar;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden
      className="shrink-0"
    >
      <circle cx="32" cy="32" r="31" fill="#e0f2fe" />
      {/* corpo */}
      <path
        d="M12 64 C12 48 20 42 32 42 C44 42 52 48 52 64 Z"
        fill={avatar.shirt}
      />
      <path
        d="M26 43 L32 50 L38 43"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.6"
        strokeWidth="2"
      />
      {/* cabeça */}
      <rect x="28" y="34" width="8" height="8" fill={avatar.skin} />
      <circle cx="32" cy="27" r="12" fill={avatar.skin} />
      {/* cabelo */}
      {avatar.hat === "none" || avatar.hat === "cap" ? (
        <path
          d="M20 26 C20 15 44 15 44 26 C40 20 26 20 20 26 Z"
          fill={avatar.hair}
        />
      ) : null}
      {/* rosto */}
      <circle cx="27.5" cy="28" r="1.6" fill="#1f2937" />
      <circle cx="36.5" cy="28" r="1.6" fill="#1f2937" />
      <path
        d="M28 33 Q32 36 36 33"
        fill="none"
        stroke="#1f2937"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="24.5" cy="32" r="1.8" fill="#f87171" opacity="0.35" />
      <circle cx="39.5" cy="32" r="1.8" fill="#f87171" opacity="0.35" />
      <Hat hat={avatar.hat} hair={avatar.hair} />
    </svg>
  );
}

function Hat({ hat, hair }: { hat: Avatar["hat"]; hair: string }) {
  switch (hat) {
    case "cap":
      return (
        <>
          <path d="M20 22 C20 12 44 12 44 22 Z" fill="#2563eb" />
          <path d="M38 21 L50 22 L44 24 Z" fill="#1d4ed8" />
        </>
      );
    case "straw":
      return (
        <>
          <ellipse cx="32" cy="20" rx="19" ry="4" fill="#e9c46a" />
          <path d="M23 20 C23 11 41 11 41 20 Z" fill="#f4d58d" />
          <rect x="23" y="17" width="18" height="2.5" fill="#c0392b" />
        </>
      );
    case "helmet":
      return (
        <>
          <path d="M19 23 C19 10 45 10 45 23 Z" fill="#facc15" />
          <rect x="17" y="21" width="30" height="3" rx="1.5" fill="#eab308" />
          <rect x="30.5" y="11" width="3" height="11" fill="#eab308" />
        </>
      );
    case "beanie":
      return (
        <>
          <path d="M20 24 C20 10 44 10 44 24 Z" fill="#ef4444" />
          <rect x="19.5" y="21" width="25" height="4" rx="2" fill="#dc2626" />
          <circle cx="32" cy="10" r="3" fill="#fecaca" />
          <path d="M20 26 C20 25 21 24 22 24" stroke={hair} strokeWidth="2" />
        </>
      );
    default:
      return null;
  }
}
