import type { PlacedBuilding } from "./types";

// "Repositório" = o lugar onde a cidade é guardada.
// A tela não sabe se é o Supabase ou o navegador: ela só usa esta interface.
// Assim dá para trocar o armazenamento sem mexer na interface do jogo.

export interface CityRepository {
  /** "cloud" = salvo no Supabase; "local" = salvo só neste navegador. */
  readonly kind: "cloud" | "local";
  list(): Promise<PlacedBuilding[]>;
  /** Cria ou atualiza (pelo id). */
  save(building: PlacedBuilding): Promise<void>;
  remove(id: string): Promise<void>;
}

const STORAGE_KEY = "patrimonio-city:buildings:v1";

/** Guarda a cidade no localStorage do navegador (modo offline, sem conta). */
export class LocalCityRepository implements CityRepository {
  readonly kind = "local";

  constructor(private readonly storage: Pick<Storage, "getItem" | "setItem">) {}

  async list(): Promise<PlacedBuilding[]> {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(isPlacedBuilding) : [];
    } catch {
      return [];
    }
  }

  async save(building: PlacedBuilding): Promise<void> {
    const all = await this.list();
    const others = all.filter((b) => b.id !== building.id);
    this.write([...others, building]);
  }

  async remove(id: string): Promise<void> {
    this.write((await this.list()).filter((b) => b.id !== id));
  }

  private write(buildings: PlacedBuilding[]): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(buildings));
  }
}

/** Confere se um objeto lido do armazenamento tem o formato esperado. */
export function isPlacedBuilding(value: unknown): value is PlacedBuilding {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.type === "string" &&
    Number.isInteger(v.x) &&
    Number.isInteger(v.y) &&
    Number.isInteger(v.level)
  );
}
