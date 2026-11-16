import Link from "next/link";

import { t } from "@/lib/i18n";
import type { Progress } from "@/lib/scoring/progress";

/** Selo do nível da cidade no topo da tela, com a barrinha até o próximo nível. */
export function LevelBadge({ progress }: { progress: Progress }) {
  const span = Math.max(1, progress.levelTo - progress.levelFrom);
  const pct = Math.min(
    100,
    Math.max(0, ((progress.points - progress.levelFrom) / span) * 100),
  );
  return (
    <Link
      href="/progresso"
      className="pointer-events-auto flex items-center gap-1.5 rounded-full border-2 border-white bg-violet-600 py-1 pr-3 pl-1 text-white shadow-lg"
      data-testid="progress-link"
      aria-label={t("progress.badge.label", { level: progress.level })}
    >
      <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 text-xs font-black text-amber-950 shadow-inner">
        {progress.level}
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[10px] font-extrabold tracking-wide uppercase">
          {t("progress.badge.short")}
        </span>
        <span className="mt-1 h-1.5 w-12 overflow-hidden rounded-full bg-violet-900/60">
          <span
            className="block h-full rounded-full bg-yellow-300"
            style={{ width: `${pct}%` }}
          />
        </span>
      </span>
    </Link>
  );
}
