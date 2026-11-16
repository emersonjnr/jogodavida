-- Fase 1: construções posicionadas na cidade de cada jogador.
--
-- O tipo da construção (casa, horta...) vem do arquivo config/buildings.ts,
-- por isso guardamos o "slug" (identificador em texto) e não um id de outra tabela.
-- Quando as carreiras forem para o banco (Fase 2+), isto pode virar chave estrangeira.

create table public.city_buildings (
  id uuid primary key default gen_random_uuid(),
  -- Dono da construção. auth.uid() = usuário logado (inclusive anônimo).
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  building_type text not null check (building_type ~ '^[a-z0-9_]{1,64}$'),
  grid_x integer not null check (grid_x between 0 and 199),
  grid_y integer not null check (grid_y between 0 and 199),
  -- ATENÇÃO (Fase 3): hoje o nível é gravado pelo navegador (modo teste).
  -- Quando o nível vier dos investimentos, só o servidor poderá alterá-lo.
  current_level smallint not null default 1 check (current_level between 1 and 5),
  linked_position_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index city_buildings_user_id_idx on public.city_buildings (user_id);

-- Atualiza updated_at automaticamente em cada alteração.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger city_buildings_set_updated_at
before update on public.city_buildings
for each row execute function public.set_updated_at();

-- Row Level Security: cada jogador só enxerga e altera a PRÓPRIA cidade.
-- "(select auth.uid())" é avaliado uma vez por consulta (mais rápido que por linha).
alter table public.city_buildings enable row level security;

create policy "own buildings: select" on public.city_buildings
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "own buildings: insert" on public.city_buildings
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "own buildings: update" on public.city_buildings
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own buildings: delete" on public.city_buildings
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Permissões explícitas: visitante sem login (anon) não tem acesso nenhum.
revoke all on public.city_buildings from anon;
grant select, insert, update, delete on public.city_buildings to authenticated;
