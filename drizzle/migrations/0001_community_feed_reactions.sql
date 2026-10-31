-- Community feed: opinions, rankings and profile names/avatars become publicly readable
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Anyone reads profiles" ON public.profiles
  FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.profiles TO anon;

DROP POLICY IF EXISTS "Users read own hot takes" ON public.hot_takes;
CREATE POLICY "Anyone reads hot takes" ON public.hot_takes
  FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.hot_takes TO anon;
CREATE INDEX IF NOT EXISTS hot_takes_created_idx ON public.hot_takes (created_at DESC);

DROP POLICY IF EXISTS "Users read own rankings" ON public.blind_rankings;
CREATE POLICY "Anyone reads rankings" ON public.blind_rankings
  FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.blind_rankings TO anon;

-- Reactions: one agree/disagree per user per opinion
CREATE TABLE public.hot_take_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hot_take_id uuid NOT NULL REFERENCES public.hot_takes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hot_take_reactions_one_per_user UNIQUE (hot_take_id, user_id),
  CONSTRAINT hot_take_reactions_type_valid CHECK (type IN ('agree', 'disagree'))
);

GRANT SELECT ON public.hot_take_reactions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hot_take_reactions TO authenticated;
GRANT ALL ON public.hot_take_reactions TO service_role;

ALTER TABLE public.hot_take_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads reactions" ON public.hot_take_reactions
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users react to others' opinions" ON public.hot_take_reactions
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (SELECT 1 FROM public.hot_takes h WHERE h.id = hot_take_id AND h.user_id = auth.uid())
  );
CREATE POLICY "Users change own reaction" ON public.hot_take_reactions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (SELECT 1 FROM public.hot_takes h WHERE h.id = hot_take_id AND h.user_id = auth.uid())
  );
CREATE POLICY "Users remove own reaction" ON public.hot_take_reactions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX hot_take_reactions_user_idx ON public.hot_take_reactions (user_id);

-- Feed rows: opinion + author + reaction counts (runs with the caller's permissions)
CREATE VIEW public.hot_take_feed WITH (security_invoker = true) AS
SELECT
  ht.id,
  ht.user_id,
  ht.anime_id,
  ht.anime_title,
  ht.anime_image,
  ht.anime_genre,
  ht.anime_year,
  ht.rating,
  ht.tag,
  ht.comment,
  ht.created_at,
  ht.updated_at,
  p.username,
  p.avatar_url,
  COALESCE(r.agree_count, 0)::integer AS agree_count,
  COALESCE(r.disagree_count, 0)::integer AS disagree_count
FROM public.hot_takes ht
LEFT JOIN public.profiles p ON p.user_id = ht.user_id
LEFT JOIN (
  SELECT
    hot_take_id,
    count(*) FILTER (WHERE type = 'agree') AS agree_count,
    count(*) FILTER (WHERE type = 'disagree') AS disagree_count
  FROM public.hot_take_reactions
  GROUP BY hot_take_id
) r ON r.hot_take_id = ht.id;

GRANT SELECT ON public.hot_take_feed TO anon, authenticated, service_role;

-- Live updates for the feed
ALTER PUBLICATION supabase_realtime ADD TABLE public.hot_take_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.hot_takes;