import { describe, expect, it } from "vitest";

import { DEFAULT_AVATAR } from "@/lib/profile/avatar";

import { rank } from "./rankings";
import type { PublicProfile } from "./repository";

const player = (
  username: string,
  extra: Partial<PublicProfile>,
): PublicProfile => ({
  userId: username,
  username,
  avatar: DEFAULT_AVATAR,
  mainCareer: null,
  level: 1,
  sectors: [],
  longestStreak: 0,
  currentStreak: 0,
  seasonXp: 0,
  lessonsDone: 0,
  achievements: [],
  city: [],
  updatedAt: "2026-11-16",
  ...extra,
});

describe("rank", () => {
  const people = [
    player("bia", { currentStreak: 3, sectors: ["a"], seasonXp: 100 }),
    player("ana", {
      currentStreak: 5,
      sectors: ["a", "b", "c"],
      seasonXp: 100,
    }),
    player("caio", { currentStreak: 3, sectors: ["a", "b"], seasonXp: 400 }),
  ];

  it("ranks by consecutive months, ties share the position", () => {
    expect(
      rank("streak", people).map((e) => [e.profile.username, e.rank, e.score]),
    ).toEqual([
      ["ana", 1, 5],
      ["bia", 2, 3],
      ["caio", 2, 3],
    ]);
  });

  it("ranks by sectors and by XP of the season", () => {
    expect(
      rank("diversification", people).map((e) => e.profile.username),
    ).toEqual(["ana", "caio", "bia"]);
    expect(
      rank("season", people).map((e) => [e.profile.username, e.rank]),
    ).toEqual([
      ["caio", 1],
      ["ana", 2],
      ["bia", 2],
    ]);
  });
});
