-- Tables become readable by their owner only. Public community data is served
-- through read-only views that expose just the published columns and vote
-- totals (never who voted what).

DROP POLICY IF EXISTS "Anyone reads profiles" ON public.profiles;
DROP POLICY IF EXISTS "Anyone reads hot takes" ON public.hot_takes;
DROP POLICY IF EXISTS "Anyone reads rankings" ON public.blind_rankings;
DROP POLICY IF EXISTS "Anyone reads reactions" ON public.hot_take_reactions;

CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own hot takes" ON public.hot_takes
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own rankings" ON public.blind_rankings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own reactions" ON public.hot_take_reactions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

REVOKE SELECT ON public.profiles FROM anon;
REVOKE SELECT ON public.hot_takes FROM anon;
REVOKE SELECT ON public.blind_rankings FROM anon;
REVOKE SELECT ON public.hot_take_reactions FROM anon;

-- Feed: published opinions + author name/avatar + vote totals
CREATE OR REPLACE FUNCTION public.feed_rows()
RETURNS TABLE (
  id uuid, user_id uuid, anime_id text, anime_title text, anime_image text,
  anime_genre text, anime_year integer, rating integer, tag text, comment text,
  created_at timestamptz, updated_at timestamptz, username text, avatar_url text,
  agree_count integer, disagree_count integer
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    ht.id, ht.user_id, ht.anime_id, ht.anime_title, ht.anime_image,
    ht.anime_genre, ht.anime_year, ht.rating, ht.tag, ht.comment,
    ht.created_at, ht.updated_at, p.username, p.avatar_url,
    COALESCE(r.agree_count, 0)::integer, COALESCE(r.disagree_count, 0)::integer
  FROM public.hot_takes ht
  LEFT JOIN public.profiles p ON p.user_id = ht.user_id
  LEFT JOIN (
    SELECT hr.hot_take_id,
      count(*) FILTER (WHERE hr.type = 'agree') AS agree_count,
      count(*) FILTER (WHERE hr.type = 'disagree') AS disagree_count
    FROM public.hot_take_reactions hr
    GROUP BY hr.hot_take_id
  ) r ON r.hot_take_id = ht.id
$$;
REVOKE ALL ON FUNCTION public.feed_rows() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.feed_rows() TO anon, authenticated, service_role;

CREATE OR REPLACE VIEW public.hot_take_feed WITH (security_invoker = true) AS
SELECT f.id, f.user_id, f.anime_id, f.anime_title, f.anime_image, f.anime_genre,
  f.anime_year, f.rating, f.tag, f.comment, f.created_at, f.updated_at,
  f.username, f.avatar_url, f.agree_count, f.disagree_count
FROM public.feed_rows() f;
GRANT SELECT ON public.hot_take_feed TO anon, authenticated, service_role;

-- Slot #1 champions: aggregates only
CREATE OR REPLACE FUNCTION public.champion_rows()
RETURNS TABLE (
  anime_id text, anime_title text, anime_image text, anime_genre text,
  first_place_count integer, player_count integer, last_crowned_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    e.slot->'anime'->>'id',
    (array_agg(e.slot->'anime'->>'title' ORDER BY b.created_at DESC))[1],
    (array_agg(COALESCE(e.slot->'anime'->>'image', '') ORDER BY b.created_at DESC))[1],
    (array_agg(e.slot->'anime'->>'genre' ORDER BY b.created_at DESC))[1],
    count(*)::integer,
    count(DISTINCT b.user_id)::integer,
    max(b.created_at)
  FROM public.blind_rankings b
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(b.ranking_data->'slots') = 'array' THEN b.ranking_data->'slots' ELSE '[]'::jsonb END
  ) AS e(slot)
  WHERE e.slot->>'position' = '1'
    AND e.slot->'anime'->>'id' IS NOT NULL
    AND e.slot->'anime'->>'title' IS NOT NULL
  GROUP BY e.slot->'anime'->>'id'
$$;
REVOKE ALL ON FUNCTION public.champion_rows() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.champion_rows() TO anon, authenticated, service_role;

CREATE OR REPLACE VIEW public.blind_ranking_champions WITH (security_invoker = true) AS
SELECT c.anime_id, c.anime_title, c.anime_image, c.anime_genre,
  c.first_place_count, c.player_count, c.last_crowned_at
FROM public.champion_rows() c;
GRANT SELECT ON public.blind_ranking_champions TO anon, authenticated, service_role;

-- Public profiles: only people who have published an opinion or a ranking
CREATE OR REPLACE FUNCTION public.public_profile_rows()
RETURNS TABLE (user_id uuid, username text, avatar_url text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.user_id, p.username, p.avatar_url, p.created_at
  FROM public.profiles p
  WHERE EXISTS (SELECT 1 FROM public.hot_takes ht WHERE ht.user_id = p.user_id)
     OR EXISTS (SELECT 1 FROM public.blind_rankings br WHERE br.user_id = p.user_id)
$$;
REVOKE ALL ON FUNCTION public.public_profile_rows() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_profile_rows() TO anon, authenticated, service_role;

CREATE VIEW public.public_profiles WITH (security_invoker = true) AS
SELECT pp.user_id, pp.username, pp.avatar_url, pp.created_at
FROM public.public_profile_rows() pp;
GRANT SELECT ON public.public_profiles TO anon, authenticated, service_role;

-- Public ranking history shown on public profiles
CREATE OR REPLACE FUNCTION public.public_ranking_rows()
RETURNS TABLE (id uuid, user_id uuid, ranking_data jsonb, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT br.id, br.user_id, br.ranking_data, br.created_at
  FROM public.blind_rankings br
$$;
REVOKE ALL ON FUNCTION public.public_ranking_rows() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_ranking_rows() TO anon, authenticated, service_role;

CREATE VIEW public.public_blind_rankings WITH (security_invoker = true) AS
SELECT pr.id, pr.user_id, pr.ranking_data, pr.created_at
FROM public.public_ranking_rows() pr;
GRANT SELECT ON public.public_blind_rankings TO anon, authenticated, service_role;

-- Row-level change events would now only reach each row's owner; the feed
-- refreshes on a timer instead.
ALTER PUBLICATION supabase_realtime DROP TABLE public.hot_take_reactions;
ALTER PUBLICATION supabase_realtime DROP TABLE public.hot_takes;