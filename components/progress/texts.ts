import type { AchievementId, BonusSlug } from "@/config/progression";
import { t } from "@/lib/i18n";
import type { XpSource } from "@/lib/scoring/progress";
import type { MessageKey } from "@/locales/pt-BR";

// Textos da progressão, ligados às chaves de locales/pt-BR.ts.

export const achievementName = (id: AchievementId) =>
  t(`achievement.${id}` as MessageKey);
export const achievementHow = (id: AchievementId) =>
  t(`achievement.${id}.how` as MessageKey);
export const xpSourceName = (source: XpSource) =>
  t(`progress.xp.${source}` as MessageKey);
export const xpSourceRule = (source: XpSource) =>
  t(`progress.xp.${source}.rule` as MessageKey);
export const bonusName = (slug: BonusSlug) =>
  t(`building.${slug}` as MessageKey);

export const ACHIEVEMENT_ICONS: Record<AchievementId, string> = {
  first_contribution: "🌱",
  emergency_reserve: "🛡️",
  first_harvest: "🧺",
  diversified: "🧩",
  streak_6: "📅",
  held_through_drop: "⛈️",
  one_year: "🎂",
  scholar: "🎓",
};

export const XP_ICONS: Record<XpSource, string> = {
  contributionMonth: "💧",
  streak: "🔥",
  sector: "🧩",
  reserve: "🛡️",
  holding: "⏳",
  harvest: "🧺",
  lesson: "📚",
};
