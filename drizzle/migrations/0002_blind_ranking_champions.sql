-- Anime placed in slot #1 across everyone's finished blind rankings (feed highlight)
CREATE VIEW public.blind_ranking_champions WITH (security_invoker = true) AS
SELECT
  e.slot->'anime'->>'id' AS anime_id,
  (array_agg(e.slot->'anime'->>'title' ORDER BY b.created_at DESC))[1] AS anime_title,
  (array_agg(COALESCE(e.slot->'anime'->>'image', '') ORDER BY b.created_at DESC))[1] AS anime_image,
  (array_agg(e.slot->'anime'->>'genre' ORDER BY b.created_at DESC))[1] AS anime_genre,
  count(*)::integer AS first_place_count,
  count(DISTINCT b.user_id)::integer AS player_count,
  max(b.created_at) AS last_crowned_at
FROM public.blind_rankings b
CROSS JOIN LATERAL jsonb_array_elements(
  CASE WHEN jsonb_typeof(b.ranking_data->'slots') = 'array' THEN b.ranking_data->'slots' ELSE '[]'::jsonb END
) AS e(slot)
WHERE e.slot->>'position' = '1'
  AND e.slot->'anime'->>'id' IS NOT NULL
  AND e.slot->'anime'->>'title' IS NOT NULL
GROUP BY e.slot->'anime'->>'id';

GRANT SELECT ON public.blind_ranking_champions TO anon, authenticated, service_role;