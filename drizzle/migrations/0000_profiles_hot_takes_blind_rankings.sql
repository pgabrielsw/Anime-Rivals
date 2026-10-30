-- Profiles: one per signed-up user
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_length CHECK (username IS NULL OR char_length(username) BETWEEN 1 AND 32)
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create the profile automatically on signup (email or Google/Lovable)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _name text;
BEGIN
  _name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data->>'username'), ''),
    NULLIF(btrim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(btrim(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Otaku'
  );
  INSERT INTO public.profiles (user_id, username, avatar_url)
  VALUES (
    NEW.id,
    left(_name, 32),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Hot takes: one opinion per user per anime
CREATE TABLE public.hot_takes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  anime_id text NOT NULL,
  anime_title text NOT NULL,
  anime_image text NOT NULL DEFAULT '',
  anime_genre text,
  anime_year integer,
  rating integer NOT NULL,
  tag text NOT NULL,
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hot_takes_user_anime_unique UNIQUE (user_id, anime_id),
  CONSTRAINT hot_takes_rating_range CHECK (rating BETWEEN 1 AND 10),
  CONSTRAINT hot_takes_tag_valid CHECK (tag IN ('Aclamação Imparável', 'Superestimado', 'Subestimado', 'Obra-Prima', 'Decepcionante')),
  CONSTRAINT hot_takes_comment_length CHECK (char_length(comment) <= 140)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hot_takes TO authenticated;
GRANT ALL ON public.hot_takes TO service_role;

ALTER TABLE public.hot_takes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own hot takes" ON public.hot_takes
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own hot takes" ON public.hot_takes
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own hot takes" ON public.hot_takes
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own hot takes" ON public.hot_takes
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX hot_takes_user_updated_idx ON public.hot_takes (user_id, updated_at DESC);

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER hot_takes_touch_updated_at
  BEFORE UPDATE ON public.hot_takes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Finished blind-ranking rounds
CREATE TABLE public.blind_rankings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  ranking_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT blind_rankings_ten_slots CHECK (
    jsonb_typeof(ranking_data->'slots') = 'array' AND jsonb_array_length(ranking_data->'slots') = 10
  )
);

GRANT SELECT, INSERT, DELETE ON public.blind_rankings TO authenticated;
GRANT ALL ON public.blind_rankings TO service_role;

ALTER TABLE public.blind_rankings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own rankings" ON public.blind_rankings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users save own rankings" ON public.blind_rankings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own rankings" ON public.blind_rankings
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX blind_rankings_user_created_idx ON public.blind_rankings (user_id, created_at DESC);