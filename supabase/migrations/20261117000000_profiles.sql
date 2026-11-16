-- Fase 2: perfil do jogador (avatar, nome, carreira, privacidade, onboarding).
-- Um perfil é criado AUTOMATICAMENTE para cada usuário (inclusive anônimo),
-- por um gatilho na tabela de usuários do Supabase Auth.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Nome público no jogo. Opcional até o fim do onboarding.
  username text check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  -- Aparência do avatar (cores e chapéu). Pequeno e sempre um objeto JSON.
  avatar jsonb not null default '{}'::jsonb
    check (jsonb_typeof(avatar) = 'object' and pg_column_size(avatar) < 1000),
  -- Slug da carreira principal (config/careers.ts).
  main_career_id text check (main_career_id ~ '^[a-z_]{1,32}$'),
  -- Nível e XP: SÓ o servidor altera (ver permissões abaixo).
  level integer not null default 1 check (level >= 1),
  xp integer not null default 0 check (xp >= 0),
  -- Privacidade: por padrão, ninguém vê valores em R$ (PROMPT, regra 7).
  privacy_show_values boolean not null default false,
  terms_accepted_at timestamptz,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Nome único sem diferenciar maiúsculas ("Ana" e "ana" são o mesmo nome).
create unique index profiles_username_unique_idx on public.profiles (lower(username));

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Cria o perfil quando um usuário nasce no Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Usuários que já existiam (criados na Fase 1) também ganham perfil.
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- RLS: cada um só vê e altera o próprio perfil.
-- (Na Fase 5, perfis públicos serão expostos por uma view SEM valores em R$.)
alter table public.profiles enable row level security;

create policy "own profile: select" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "own profile: update" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Permissões por COLUNA: o jogador não consegue mudar o próprio nível/XP.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (
  username,
  avatar,
  main_career_id,
  privacy_show_values,
  terms_accepted_at,
  onboarding_completed_at
) on public.profiles to authenticated;

-- LGPD: o próprio usuário pode apagar a conta. Tudo que é dele cai junto
-- (perfil e construções têm "on delete cascade").
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
