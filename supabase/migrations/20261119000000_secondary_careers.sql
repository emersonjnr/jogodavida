-- Fase 4 (decisão 026): carreiras secundárias.
-- O jogador abre até 3 carreiras além da principal, conforme o nível da cidade.
-- O nível é calculado a partir dos dados do próprio jogador; aqui no banco
-- garantimos o formato (até 3 slugs simples, sem repetir a principal).
-- Elas só liberam construções na paleta (enfeite), sem efeito em valores.

alter table public.profiles
  add column secondary_careers text[] not null default '{}'
  check (
    cardinality(secondary_careers) <= 3
    and array_to_string(secondary_careers, ',') ~ '^([a-z_]{1,32}(,[a-z_]{1,32})*)?$'
  );

alter table public.profiles
  add constraint secondary_not_main
  check (main_career_id is null or not (main_career_id = any (secondary_careers)));

grant update (secondary_careers) on public.profiles to authenticated;
