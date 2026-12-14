-- Anime Rivals — schema inicial (projeto Supabase próprio, sem dados)
--
-- Recriação fiel do schema que hoje vive no Lovable Cloud, conforme
-- src/integrations/supabase/types.ts e as regras de src/lib/cloud.ts:
--   * tabelas base com RLS restrita ao dono (auth.uid() = user_id);
--   * leitura pública SOMENTE pelas views abaixo (security_invoker sobre
--     funções SECURITY DEFINER que expõem colunas limitadas);
--   * reações não podem ser feitas na própria hot take;
--   * perfil criado por trigger a partir de auth.users (metadata.username).
--
-- Aplicar uma única vez em um projeto Supabase vazio (SQL Editor ou
-- Management API). Sem dependência de extensões além do núcleo do Postgres.

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  username text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.hot_takes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  anime_id text not null,
  anime_title text not null,
  anime_image text not null default '',
  anime_genre text,
  anime_year integer,
  rating integer not null check (rating between 1 and 10),
  tag text not null check (tag in (
    'Aclamação Imparável',
    'Superestimado',
    'Subestimado',
    'Obra-Prima',
    'Decepcionante'
  )),
  comment text not null default '' check (char_length(comment) <= 140),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, anime_id)
);

create table public.blind_rankings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  ranking_data jsonb not null,
  created_at timestamptz not null default now()
);

create table public.hot_take_reactions (
  id uuid primary key default gen_random_uuid(),
  hot_take_id uuid not null references public.hot_takes (id) on delete cascade,
  user_id uuid not null,
  type text not null check (type in ('agree', 'disagree')),
  created_at timestamptz not null default now(),
  unique (hot_take_id, user_id)
);

create index hot_takes_created_at_idx on public.hot_takes (created_at desc);
create index blind_rankings_user_created_idx on public.blind_rankings (user_id, created_at desc);
create index hot_take_reactions_hot_take_idx on public.hot_take_reactions (hot_take_id);

-- ---------------------------------------------------------------------------
-- Triggers: updated_at das hot takes e perfil no signup
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger hot_takes_set_updated_at
before update on public.hot_takes
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, username)
  values (new.id, nullif(new.raw_user_meta_data ->> 'username', ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Funções de leitura pública (SECURITY DEFINER)
-- ---------------------------------------------------------------------------

create or replace function public.feed_rows()
returns table (
  id uuid,
  user_id uuid,
  anime_id text,
  anime_title text,
  anime_image text,
  anime_genre text,
  anime_year integer,
  rating integer,
  tag text,
  comment text,
  created_at timestamptz,
  username text,
  avatar_url text,
  agree_count bigint,
  disagree_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.user_id,
    t.anime_id,
    t.anime_title,
    t.anime_image,
    t.anime_genre,
    t.anime_year,
    t.rating,
    t.tag,
    t.comment,
    t.created_at,
    p.username,
    p.avatar_url,
    count(r.id) filter (where r.type = 'agree')::bigint as agree_count,
    count(r.id) filter (where r.type = 'disagree')::bigint as disagree_count
  from public.hot_takes t
  left join public.profiles p on p.user_id = t.user_id
  left join public.hot_take_reactions r on r.hot_take_id = t.id
  group by t.id, p.username, p.avatar_url;
$$;

create or replace function public.public_profile_rows()
returns table (
  user_id uuid,
  username text,
  avatar_url text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select user_id, username, avatar_url, created_at
  from public.profiles;
$$;

create or replace function public.public_ranking_rows()
returns table (
  id uuid,
  user_id uuid,
  ranking_data jsonb,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select id, user_id, ranking_data, created_at
  from public.blind_rankings;
$$;

create or replace function public.champion_rows()
returns table (
  anime_id text,
  anime_title text,
  anime_image text,
  anime_genre text,
  first_place_count bigint,
  player_count bigint,
  last_crowned_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    slot -> 'anime' ->> 'id' as anime_id,
    slot -> 'anime' ->> 'title' as anime_title,
    coalesce(slot -> 'anime' ->> 'image', '') as anime_image,
    coalesce(nullif(slot -> 'anime' ->> 'genre', ''), 'Anime') as anime_genre,
    count(*)::bigint as first_place_count,
    count(distinct b.user_id)::bigint as player_count,
    max(b.created_at) as last_crowned_at
  from public.blind_rankings b,
       lateral jsonb_array_elements(b.ranking_data -> 'slots') as slot
  where (slot ->> 'position')::integer = 1
  group by 1, 2, 3, 4;
$$;

-- ---------------------------------------------------------------------------
-- Views públicas (security_invoker sobre as funções acima)
-- ---------------------------------------------------------------------------

create view public.hot_take_feed
with (security_invoker = true) as
select * from public.feed_rows();

create view public.public_profiles
with (security_invoker = true) as
select * from public.public_profile_rows();

create view public.public_blind_rankings
with (security_invoker = true) as
select * from public.public_ranking_rows();

create view public.blind_ranking_champions
with (security_invoker = true) as
select * from public.champion_rows();

-- ---------------------------------------------------------------------------
-- Grants: tabelas base só para authenticated (RLS filtra por dono);
-- views públicas também para anon (feed visitante).
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on public.profiles to authenticated, service_role;
grant select, insert, update, delete on public.hot_takes to authenticated, service_role;
grant select, insert, update, delete on public.blind_rankings to authenticated, service_role;
grant select, insert, update, delete on public.hot_take_reactions to authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

grant select on public.hot_take_feed to anon, authenticated;
grant select on public.public_profiles to anon, authenticated;
grant select on public.public_blind_rankings to anon, authenticated;
grant select on public.blind_ranking_champions to anon, authenticated;

grant execute on function public.feed_rows() to anon, authenticated;
grant execute on function public.public_profile_rows() to anon, authenticated;
grant execute on function public.public_ranking_rows() to anon, authenticated;
grant execute on function public.champion_rows() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security: dono lê/escreve só o que é dele nas tabelas base
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.hot_takes enable row level security;
alter table public.blind_rankings enable row level security;
alter table public.hot_take_reactions enable row level security;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (auth.uid() = user_id);

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (auth.uid() = user_id);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "profiles_delete_own"
  on public.profiles for delete to authenticated
  using (auth.uid() = user_id);

create policy "hot_takes_select_own"
  on public.hot_takes for select to authenticated
  using (auth.uid() = user_id);

create policy "hot_takes_insert_own"
  on public.hot_takes for insert to authenticated
  with check (auth.uid() = user_id);

create policy "hot_takes_update_own"
  on public.hot_takes for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "hot_takes_delete_own"
  on public.hot_takes for delete to authenticated
  using (auth.uid() = user_id);

create policy "blind_rankings_select_own"
  on public.blind_rankings for select to authenticated
  using (auth.uid() = user_id);

create policy "blind_rankings_insert_own"
  on public.blind_rankings for insert to authenticated
  with check (auth.uid() = user_id);

create policy "blind_rankings_update_own"
  on public.blind_rankings for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "blind_rankings_delete_own"
  on public.blind_rankings for delete to authenticated
  using (auth.uid() = user_id);

-- Reações: só nas hot takes dos outros (a checagem lê o feed público,
-- que enxerga todas as opiniões via função SECURITY DEFINER).
create policy "hot_take_reactions_select_own"
  on public.hot_take_reactions for select to authenticated
  using (auth.uid() = user_id);

create policy "hot_take_reactions_insert_others"
  on public.hot_take_reactions for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.feed_rows() f
      where f.id = hot_take_id and f.user_id <> auth.uid()
    )
  );

create policy "hot_take_reactions_update_others"
  on public.hot_take_reactions for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.feed_rows() f
      where f.id = hot_take_id and f.user_id <> auth.uid()
    )
  );

create policy "hot_take_reactions_delete_own"
  on public.hot_take_reactions for delete to authenticated
  using (auth.uid() = user_id);
