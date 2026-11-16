-- Fase 5, parte 1 (decisão 027): perfil público, amigos e curtidas.
--
-- Regra de ouro (PROMPT 7.4): valores em R$ de um jogador NUNCA saem do banco
-- para outro jogador. Por isso os amigos não leem `profiles`, `positions`,
-- `contributions` nem `dividends` (continuam só do dono). Eles leem apenas
-- `public_profiles`, uma "vitrine" escrita SÓ pelo servidor (Edge Function
-- refresh-stats), que nunca contém reais: nível, setores, conquistas e a
-- cidade com o tamanho dos prédios vindo do PERCENTUAL da carteira.

-- ---------- código de amizade ----------
-- 12 caracteres hexadecimais: difícil de adivinhar (2,8 × 10^14 combinações).
alter table public.profiles
  add column friend_code text not null unique
  default upper(substr(md5(gen_random_uuid()::text), 1, 12));

-- ---------- vitrine pública (escrita só pelo servidor) ----------
create table public.public_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text,
  avatar jsonb not null default '{}'::jsonb,
  main_career_id text,
  level integer not null default 1,
  xp integer not null default 0,
  sectors text[] not null default '{}',
  longest_streak integer not null default 0,
  achievements jsonb not null default '[]'::jsonb,
  -- construções: [{type, x, y, level, variety}] (sem valores)
  city jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.public_profiles enable row level security;

-- ---------- amizades ----------
-- Uma linha por par, sempre com user_a < user_b (evita duplicar A-B e B-A).
create table public.friendships (
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

alter table public.friendships enable row level security;
create index friendships_user_b on public.friendships (user_b);

-- "Esta pessoa é minha amiga?" Só responde sobre o próprio usuário logado,
-- para ninguém sondar amizades entre outras pessoas.
create or replace function public.is_my_friend(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.friendships f
    where f.user_a = least(auth.uid(), other)
      and f.user_b = greatest(auth.uid(), other)
  );
$$;

revoke all on function public.is_my_friend(uuid) from public, anon;
grant execute on function public.is_my_friend(uuid) to authenticated;

create policy "friendships: see mine" on public.friendships
  for select to authenticated
  using ((select auth.uid()) in (user_a, user_b));

create policy "friendships: end mine" on public.friendships
  for delete to authenticated
  using ((select auth.uid()) in (user_a, user_b));

revoke all on public.friendships from anon, authenticated;
grant select, delete on public.friendships to authenticated;

create policy "public profile: me and my friends" on public.public_profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_my_friend(user_id)
  );

revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to authenticated;

-- Adicionar amigo pelo código (quem tem o código foi convidado).
-- Limite de 100 amigos para evitar abuso.
create or replace function public.add_friend(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  target uuid;
begin
  if me is null then
    raise exception 'not_authenticated';
  end if;
  select id into target from public.profiles
    where friend_code = upper(trim(code));
  if target is null then
    raise exception 'invalid_code';
  end if;
  if target = me then
    raise exception 'own_code';
  end if;
  if (select count(*) from public.friendships where me in (user_a, user_b)) >= 100 then
    raise exception 'too_many_friends';
  end if;
  insert into public.friendships (user_a, user_b)
    values (least(me, target), greatest(me, target))
    on conflict do nothing;
  return target;
end;
$$;

revoke all on function public.add_friend(text) from public, anon;
grant execute on function public.add_friend(text) to authenticated;

-- ---------- curtidas (uma por amigo por dia) ----------
create table public.city_likes (
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  liked_on date not null default current_date,
  primary key (from_user, to_user, liked_on),
  check (from_user <> to_user)
);

alter table public.city_likes enable row level security;
create index city_likes_to_user on public.city_likes (to_user);

create policy "likes: give to friends" on public.city_likes
  for insert to authenticated
  with check (
    from_user = (select auth.uid())
    and liked_on = current_date
    and public.is_my_friend(to_user)
  );

create policy "likes: see given and received" on public.city_likes
  for select to authenticated
  using ((select auth.uid()) in (from_user, to_user));

revoke all on public.city_likes from anon, authenticated;
grant select, insert on public.city_likes to authenticated;
