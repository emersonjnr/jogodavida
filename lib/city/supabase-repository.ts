import type { AppSupabaseClient } from "@/lib/supabase/client";

import type { CityRepository } from "./repository";
import type { PlacedBuilding } from "./types";

// Guarda a cidade na tabela `city_buildings` do Supabase.
// O RLS do banco garante que cada usuário só lê e altera as próprias construções.

type Row = {
  id: string;
  building_type: string;
  grid_x: number;
  grid_y: number;
  current_level: number;
  position_id: string | null;
};

const COLUMNS = "id, building_type, grid_x, grid_y, current_level, position_id";

function fromRow(row: Row): PlacedBuilding {
  return {
    id: row.id,
    type: row.building_type,
    x: row.grid_x,
    y: row.grid_y,
    level: row.current_level,
    positionId: row.position_id,
  };
}

export class SupabaseCityRepository implements CityRepository {
  readonly kind = "cloud";

  constructor(private readonly supabase: AppSupabaseClient) {}

  /**
   * Garante que existe um usuário logado. Sem conta ainda (Fase 1), usamos o
   * login ANÔNIMO do Supabase: ele cria um usuário real, sem e-mail, que na
   * Fase 2 poderá ser convertido em conta com e-mail/Google sem perder a cidade.
   */
  async ensureSession(): Promise<void> {
    const { data } = await this.supabase.auth.getSession();
    if (data.session) return;
    const { error } = await this.supabase.auth.signInAnonymously();
    if (error) throw error;
  }

  async list(): Promise<PlacedBuilding[]> {
    const { data, error } = await this.supabase
      .from("city_buildings")
      .select(COLUMNS)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data.map(fromRow);
  }

  async save(b: PlacedBuilding): Promise<void> {
    const { error } = await this.supabase.from("city_buildings").upsert({
      id: b.id,
      building_type: b.type,
      grid_x: b.x,
      grid_y: b.y,
      current_level: b.level,
      position_id: b.positionId ?? null,
    });
    if (error) throw error;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.supabase
      .from("city_buildings")
      .delete()
      .eq("id", id);
    if (error) throw error;
  }
}
