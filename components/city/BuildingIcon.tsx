// Ícones da paleta (SVG desenhado à mão, sem assets de terceiros).

export function BuildingIcon({ slug }: { slug: string }) {
  return (
    <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden>
      {ICONS[slug] ?? (
        <rect x="10" y="12" width="20" height="18" rx="3" fill="#9ca3af" />
      )}
    </svg>
  );
}

const ICONS: Record<string, React.ReactNode> = {
  plaza: (
    <>
      <ellipse cx="20" cy="30" rx="17" ry="7" fill="#d9d2c3" />
      <ellipse cx="20" cy="27" rx="11" ry="4.5" fill="#bdb5a6" />
      <ellipse cx="20" cy="25.5" rx="9" ry="3.5" fill="#5cc1e6" />
      <rect x="18.5" y="13" width="3" height="12" fill="#cfc8ba" />
      <ellipse cx="20" cy="13" rx="6" ry="2.5" fill="#5cc1e6" />
      <path
        d="M20 6 Q14 9 14 14 M20 6 Q26 9 26 14"
        stroke="#d6f4ff"
        strokeWidth="1.5"
        fill="none"
      />
    </>
  ),
  park: (
    <>
      <ellipse cx="20" cy="30" rx="17" ry="7" fill="#7ccf62" />
      <ellipse cx="27" cy="31" rx="7" ry="3" fill="#5cc1e6" />
      <rect x="9" y="18" width="2.5" height="10" fill="#7b5233" />
      <circle cx="10" cy="16" r="6" fill="#4caf50" />
      <path d="M14 22 L22 12 L30 22 Z" fill="#d9534f" />
      <rect x="16" y="22" width="12" height="5" fill="#f3efe4" />
    </>
  ),
  statue: (
    <>
      <rect x="11" y="28" width="18" height="6" fill="#b9b2a5" />
      <rect x="14" y="20" width="12" height="9" fill="#f3efe4" />
      <ellipse cx="20" cy="15" rx="6" ry="7" fill="#f2c14e" />
      <circle cx="20" cy="9" r="4.5" fill="#f2c14e" />
      <circle cx="18" cy="9" r="1.5" fill="#fff8e1" />
      <circle cx="22" cy="9" r="1.5" fill="#fff8e1" />
    </>
  ),
  grove: (
    <>
      <rect x="18" y="26" width="3" height="10" fill="#7b5233" />
      <circle cx="12" cy="22" r="7" fill="#3a8f3e" />
      <path d="M26 30 L32 10 L38 30 Z" fill="#2e7d4f" />
      <circle cx="20" cy="18" r="8" fill="#f29bbd" />
      <circle cx="17" cy="15" r="2.5" fill="#ffffff" opacity="0.5" />
    </>
  ),
  office: (
    <>
      <rect x="11" y="6" width="18" height="30" fill="#5f9fd1" />
      {[10, 16, 22, 28].map((y) => (
        <rect key={y} x="14" y={y} width="12" height="3" fill="#d6ecfa" />
      ))}
      <rect x="11" y="6" width="18" height="2.5" fill="#e74c3c" />
    </>
  ),
  seedling: (
    <>
      <ellipse cx="20" cy="33" rx="10" ry="3.5" fill="#8a5a33" />
      <path d="M20 33 V20" stroke="#5b8f2e" strokeWidth="2.5" />
      <ellipse cx="15" cy="20" rx="6" ry="3.5" fill="#7cc456" />
      <ellipse cx="25" cy="17" rx="6" ry="3.5" fill="#9ccc65" />
    </>
  ),
  vault: (
    <>
      <rect x="7" y="9" width="24" height="24" rx="3" fill="#7f8c99" />
      <rect x="7" y="9" width="24" height="3" fill="#f2c14e" />
      <circle cx="19" cy="21" r="6" fill="#2d3640" />
      <circle cx="19" cy="21" r="3.5" fill="#f2c14e" />
      <ellipse cx="32" cy="33" rx="5" ry="2.5" fill="#d9a62e" />
      <ellipse cx="32" cy="30.5" rx="5" ry="2.5" fill="#f2c14e" />
    </>
  ),
  garden: (
    <>
      <path d="M20 37 V8" stroke="#5b8f2e" strokeWidth="2.5" />
      <path d="M20 26 Q10 22 8 14 Q15 18 20 22" fill="#6fb83a" />
      <path d="M20 20 Q30 16 32 8 Q25 13 20 16" fill="#4e8f28" />
      <ellipse cx="24" cy="25" rx="3.5" ry="7" fill="#f6c945" />
      <path d="M21 30 L27 30 L26 22 Z" fill="#4e8f28" />
      <path
        d="M20 8 l-3 -4 M20 8 l0 -5 M20 8 l3 -4"
        stroke="#d8b26a"
        strokeWidth="1.5"
      />
    </>
  ),
  house: (
    <>
      <rect x="9" y="19" width="22" height="16" fill="#f6e7c8" />
      <path d="M5 21 L20 7 L35 21 Z" fill="#d9534f" />
      <rect x="17" y="25" width="6" height="10" fill="#7a4b2a" />
      <rect x="25" y="23" width="4" height="4" fill="#8fd0f0" />
      <rect x="26" y="9" width="4" height="8" fill="#b5523b" />
    </>
  ),
  stall: (
    <>
      <rect x="7" y="22" width="26" height="12" fill="#9b6a3c" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={5 + i * 5}
          y="10"
          width="5"
          height="9"
          fill={i % 2 ? "#ffffff" : "#e74c3c"}
        />
      ))}
      <circle cx="13" cy="21" r="2.5" fill="#e53935" />
      <circle cx="19" cy="21" r="2.5" fill="#ff9800" />
      <circle cx="25" cy="21" r="2.5" fill="#fdd835" />
    </>
  ),
  tree: (
    <>
      <rect x="18" y="24" width="4" height="12" fill="#7b5233" />
      <circle cx="14" cy="20" r="7" fill="#4caf50" />
      <circle cx="26" cy="20" r="7" fill="#3a8f3e" />
      <circle cx="20" cy="13" r="8" fill="#4caf50" />
      <circle cx="17" cy="10" r="3" fill="#7bd389" />
    </>
  ),
  road: (
    <>
      <rect x="4" y="12" width="32" height="16" fill="#5d6168" />
      <rect x="4" y="10" width="32" height="2.5" fill="#d8d4cb" />
      <rect x="4" y="27.5" width="32" height="2.5" fill="#d8d4cb" />
      <rect x="7" y="19" width="7" height="2" fill="#f5d04e" />
      <rect x="17" y="19" width="7" height="2" fill="#f5d04e" />
      <rect x="27" y="19" width="7" height="2" fill="#f5d04e" />
    </>
  ),
};
