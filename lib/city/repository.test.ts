import { describe, expect, it } from "vitest";

import { isPlacedBuilding, LocalCityRepository } from "./repository";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe("LocalCityRepository", () => {
  it("saves, updates and removes buildings", async () => {
    const repo = new LocalCityRepository(memoryStorage());
    await repo.save({ id: "a", type: "house", x: 1, y: 1, level: 1 });
    await repo.save({ id: "a", type: "house", x: 2, y: 2, level: 3 });
    expect(await repo.list()).toEqual([
      { id: "a", type: "house", x: 2, y: 2, level: 3 },
    ]);

    await repo.remove("a");
    expect(await repo.list()).toEqual([]);
  });

  it("survives corrupted storage", async () => {
    const storage = memoryStorage();
    storage.setItem("patrimonio-city:buildings:v1", "{not json");
    expect(await new LocalCityRepository(storage).list()).toEqual([]);
  });
});

describe("isPlacedBuilding", () => {
  it("rejects malformed objects", () => {
    expect(
      isPlacedBuilding({ id: "a", type: "house", x: 1, y: 1, level: 1 }),
    ).toBe(true);
    expect(
      isPlacedBuilding({ id: "a", type: "house", x: "1", y: 1, level: 1 }),
    ).toBe(false);
    expect(isPlacedBuilding(null)).toBe(false);
  });
});
