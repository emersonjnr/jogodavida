import { describe, expect, it } from "vitest";

import {
  CAREERS,
  choosableCareers,
  isChoosableCareer,
  unlockedBuildingSlugs,
} from "@/config/careers";
import { BUILDING_TYPES } from "@/config/buildings";
import { currentQuest, nextTip, TIPS } from "@/config/mentor";
import { ptBR } from "@/locales/pt-BR";

import { DEFAULT_AVATAR, sanitizeAvatar } from "./avatar";
import { LocalProfileRepository, PROFILE_STORAGE_KEY } from "./repository";
import { usernameError } from "./username";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe("careers config", () => {
  it("has texts for every career key", () => {
    for (const c of CAREERS) {
      for (const key of [
        c.nameKey,
        c.descriptionKey,
        c.chainKey,
        c.categoriesKey,
        c.yieldKey,
        c.dropKey,
      ]) {
        expect(ptBR[key], key).toBeTruthy();
      }
    }
  });

  it("only points to buildings that exist", () => {
    const slugs = new Set(BUILDING_TYPES.map((t) => t.slug));
    for (const c of CAREERS)
      for (const b of c.buildings) expect(slugs.has(b)).toBe(true);
  });

  it("keeps the saver career mandatory and out of the choice list", () => {
    expect(choosableCareers().some((c) => c.slug === "saver")).toBe(false);
    expect(isChoosableCareer("saver")).toBe(false);
    expect(isChoosableCareer("farmer")).toBe(true);
    expect(isChoosableCareer("tech")).toBe(false); // em breve
  });

  it("unlocks saver + main career + decor buildings", () => {
    const farmer = unlockedBuildingSlugs("farmer");
    expect(farmer).toEqual(
      expect.arrayContaining(["vault", "garden", "tree", "road"]),
    );
    expect(farmer).not.toContain("house");
    expect(unlockedBuildingSlugs(null)).not.toContain("garden");
  });
});

describe("mentor", () => {
  it("never repeats the previous tip", () => {
    const first = TIPS[0]!;
    for (let i = 0; i < 20; i++) expect(nextTip(first)).not.toBe(first);
  });

  it("guides the player: vault first, then a career building", () => {
    expect(currentQuest([], ["garden"])).toBe("build_vault");
    expect(currentQuest(["vault"], ["garden"])).toBe("build_career");
    expect(currentQuest(["vault", "garden"], ["garden"])).toBe("done");
  });
});

describe("avatar and username", () => {
  it("replaces unknown avatar values with defaults", () => {
    expect(sanitizeAvatar(null)).toEqual(DEFAULT_AVATAR);
    expect(sanitizeAvatar({ hat: "crown", skin: "<script>" })).toEqual(
      DEFAULT_AVATAR,
    );
    expect(sanitizeAvatar({ hat: "straw" }).hat).toBe("straw");
  });

  it("validates usernames", () => {
    expect(usernameError("ab")).toBe("username.error.short");
    expect(usernameError("a".repeat(21))).toBe("username.error.long");
    expect(usernameError("ana maria")).toBe("username.error.chars");
    expect(usernameError("Ana_2026")).toBeNull();
  });
});

describe("LocalProfileRepository", () => {
  it("saves patches but never trusts level/xp from the browser", async () => {
    const storage = memoryStorage();
    const repo = new LocalProfileRepository(storage);
    await repo.update({ username: "Ana", mainCareer: "farmer" });
    storage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({
        ...JSON.parse(storage.getItem(PROFILE_STORAGE_KEY)!),
        level: 99,
        xp: 5000,
      }),
    );
    const profile = await repo.get();
    expect(profile).toMatchObject({
      username: "Ana",
      mainCareer: "farmer",
      level: 1,
      xp: 0,
    });
  });
});
