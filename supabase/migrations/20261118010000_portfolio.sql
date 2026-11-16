-- Fase 3: dados de mercado e carteira manual.
--
-- assets / asset_prices: catálogo e preços de fechamento da B3, preenchidos
-- por um job diário (Edge Function sync-market). Dados PÚBLICOS de mercado:
-- qualquer jogador logado pode ler; só o servidor (service role) escreve.
--
-- positions / contributions: a carteira de CADA jogador. Privado (RLS):
-- valores em R$ nunca saem do banco para outro usuário.

create table public.assets (
  ticker text primary key check (ticker ~ '^[A-Z0-9]{4,12}$'),
  name text not null,
  -- tipo/subtipo da brapi: stock, unit, fii, etf, fi-agro, fi-infra, bdr...
  asset_type text not null,
  sub_type text,
  sector text,
  subsector text,
  logo_url text,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index assets_name_search_idx on public.assets using gin (to_tsvector('simple', name));

create table public.asset_prices (
  ticker text not null references public.assets (ticker) on delete cascade,
  price_date date not null,
  close numeric(20, 6) not null check (close >= 0),
  -- variação do dia em % (ex.: -2.67)
  change_pct numeric(10, 4),
  primary key (ticker, price_date)
);

-- Último preço de cada ativo (usado pela cidade e pela carteira).
create view public.asset_latest_prices
with (security_invoker = true) as
select distinct on (ticker) ticker, price_date, close, change_pct
from public.asset_prices
order by ticker, price_date desc;

alter table public.assets enable row level security;
alter table public.asset_prices enable row level security;

create policy "market data: read" on public.assets for select to authenticated using (true);
create policy "market data: read" on public.asset_prices for select to authenticated using (true);

revoke all on public.assets, public.asset_prices from anon, authenticated;
grant select on public.assets, public.asset_prices, public.asset_latest_prices to authenticated;

-- Carteira ------------------------------------------------------------------

create table public.positions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- market = ativo da bolsa (tem ticker); fixed_income = Tesouro/CDB (valor informado)
  kind text not null check (kind in ('market', 'fixed_income')),
  ticker text references public.assets (ticker),
  label text check (char_length(label) between 1 and 60),
  quantity numeric(20, 6) check (quantity >= 0),
  average_price numeric(20, 6) check (average_price >= 0),
  -- renda fixa: valor atual informado pelo jogador
  fixed_value numeric(20, 2) check (fixed_value >= 0),
  -- de onde veio o dado (PROMPT: manual / extrato / Open Finance)
  source text not null default 'manual' check (source in ('manual', 'statement', 'open_finance')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (kind = 'market' and ticker is not null and quantity is not null)
    or (kind = 'fixed_income' and label is not null and fixed_value is not null)
  )
);

create index positions_user_id_idx on public.positions (user_id);

create trigger positions_set_updated_at
before update on public.positions
for each row execute function public.set_updated_at();

-- Aportes: cada vez que o jogador investe. Viram "mudas" na cidade (decisão 020).
create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position_id uuid not null references public.positions (id) on delete cascade,
  contributed_on date not null default current_date,
  amount numeric(20, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index contributions_user_id_idx on public.contributions (user_id);

-- Construção ligada a uma posição. Apagar a posição apaga a construção.
alter table public.city_buildings
  add column position_id uuid unique references public.positions (id) on delete cascade;

alter table public.positions enable row level security;
alter table public.contributions enable row level security;

create policy "own positions: all" on public.positions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own contributions: all" on public.contributions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    -- só pode registrar aporte em posição própria
    and exists (
      select 1 from public.positions p
      where p.id = position_id and p.user_id = (select auth.uid())
    )
  );

revoke all on public.positions, public.contributions from anon, authenticated;
grant select, insert, update, delete on public.positions, public.contributions to authenticated;

-- Construção só pode apontar para posição própria.
create or replace function public.check_building_position()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.position_id is not null and not exists (
    select 1 from public.positions p
    where p.id = new.position_id and p.user_id = new.user_id
  ) then
    raise exception 'position does not belong to the building owner';
  end if;
  return new;
end;
$$;

create trigger city_buildings_check_position
before insert or update of position_id on public.city_buildings
for each row execute function public.check_building_position();
