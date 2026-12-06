-- Public comment projection.
--
-- The base tables keep RLS enabled, but the app needs comments together with the
-- public author card in a single anonymous read. This view is owner-run (the
-- Postgres default) and intentionally exposes only comments attached to
-- published articles, joined to the same safe profile fields as
-- `public_profiles`. Nothing private (email, billing, subscription) is included.

CREATE OR REPLACE VIEW public.comment_feed AS
SELECT
  c.id,
  c.article_id,
  c.parent_id,
  c.content,
  c.likes,
  c.created_at,
  p.id AS author_id,
  p.name AS author_name,
  p.avatar_url AS author_avatar,
  p.handle AS author_handle,
  p.is_verified AS author_verified
FROM public.comments c
JOIN public.profiles p ON p.id = c.author_id
JOIN public.articles a ON a.id = c.article_id
WHERE a.status = 'published';

COMMENT ON VIEW public.comment_feed IS
  'Public read projection: comments on published articles with safe author fields.';

GRANT SELECT ON public.comment_feed TO anon, authenticated;
