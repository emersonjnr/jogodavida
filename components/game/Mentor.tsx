import { t } from "@/lib/i18n";

// A mentora Cora: uma coruja de óculos (personagem original deste jogo).

export function OwlIcon({ size = 56 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden
      className="shrink-0"
    >
      <ellipse cx="32" cy="38" rx="20" ry="22" fill="#8b5e3c" />
      <ellipse cx="32" cy="44" rx="13" ry="14" fill="#e8c9a0" />
      <path
        d="M18 44 Q24 50 22 58"
        stroke="#c9a37a"
        strokeWidth="1.5"
        fill="none"
      />
      <path d="M14 22 L20 10 L26 20 Z" fill="#8b5e3c" />
      <path d="M50 22 L44 10 L38 20 Z" fill="#8b5e3c" />
      <circle cx="24" cy="28" r="9" fill="#ffffff" />
      <circle cx="40" cy="28" r="9" fill="#ffffff" />
      <circle
        cx="24"
        cy="28"
        r="9"
        fill="none"
        stroke="#1f2937"
        strokeWidth="2"
      />
      <circle
        cx="40"
        cy="28"
        r="9"
        fill="none"
        stroke="#1f2937"
        strokeWidth="2"
      />
      <path d="M33 28 L31 28" stroke="#1f2937" strokeWidth="2" />
      <circle cx="25" cy="29" r="3.5" fill="#1f2937" />
      <circle cx="39" cy="29" r="3.5" fill="#1f2937" />
      <circle cx="26" cy="27.5" r="1.2" fill="#ffffff" />
      <circle cx="40" cy="27.5" r="1.2" fill="#ffffff" />
      <path d="M29 35 L35 35 L32 40 Z" fill="#f59e0b" />
      <path
        d="M22 60 l-3 3 M24 60 l0 4 M42 60 l3 3 M40 60 l0 4"
        stroke="#f59e0b"
        strokeWidth="2"
      />
    </svg>
  );
}

/** Balão de fala da mentora, com botões opcionais. */
export function MentorBubble({
  text,
  actionLabel,
  onAction,
  onClose,
}: {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex items-end gap-2" role="status" data-testid="mentor">
      <OwlIcon />
      <div className="relative flex-1 rounded-2xl rounded-bl-sm border-2 border-amber-200 bg-amber-50 p-3 text-sm text-gray-800 shadow-lg">
        <div className="mb-0.5 text-xs font-extrabold text-amber-800">
          {t("mentor.name")}
        </div>
        <p>{text}</p>
        {(onAction || onClose) && (
          <div className="mt-2 flex justify-end gap-2">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-white px-3 py-1 text-xs font-bold shadow-sm"
              >
                {t("mentor.close")}
              </button>
            )}
            {onAction && actionLabel && (
              <button
                type="button"
                onClick={onAction}
                className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold shadow-sm"
              >
                {actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
