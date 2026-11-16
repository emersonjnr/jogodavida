import type { PublicProfile } from "./repository";

// Rankings normalizados (PROMPT 7.2): justos para quem investe pouco.
// Nenhum usa valor em R$ nem rentabilidade de curto prazo.

export type Board = "streak" | "diversification" | "season" | "knowledge";

export const BOARDS: readonly Board[] = [
  "streak",
  "diversification",
  "season",
  "knowledge",
];

export function boardScore(board: Board, p: PublicProfile): number {
  switch (board) {
    case "streak":
      return p.currentStreak;
    case "diversification":
      return p.sectors.length;
    case "season":
      return p.seasonXp;
    case "knowledge":
      return p.lessonsDone;
  }
}

export interface RankEntry {
  rank: number;
  score: number;
  profile: PublicProfile;
}

/** Maior pontuação primeiro; empates dividem a posição (1, 1, 3...). */
export function rank(
  board: Board,
  profiles: readonly PublicProfile[],
): RankEntry[] {
  const sorted = [...profiles]
    .map((profile) => ({ profile, score: boardScore(board, profile) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.profile.username.localeCompare(b.profile.username, "pt-BR"),
    );
  let previous: number | null = null;
  let rankNow = 0;
  return sorted.map((e, i) => {
    if (e.score !== previous) rankNow = i + 1;
    previous = e.score;
    return { ...e, rank: rankNow };
  });
}
