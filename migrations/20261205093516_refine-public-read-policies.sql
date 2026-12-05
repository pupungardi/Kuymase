-- Public reads should not need the admin helper, and the published check can run
-- with the caller's own RLS instead of bypassing it.

CREATE OR REPLACE FUNCTION public.article_is_published(p_article_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.articles
    WHERE id = p_article_id AND status = 'published'
  );
$$;

REVOKE ALL ON FUNCTION public.article_is_published(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.article_is_published(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS articles_select_published_or_own ON public.articles;

CREATE POLICY articles_select_anon ON public.articles
  FOR SELECT TO anon
  USING (status = 'published');

CREATE POLICY articles_select_authenticated ON public.articles
  FOR SELECT TO authenticated
  USING (
    status = 'published'
    OR author_id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
  );

DROP POLICY IF EXISTS comments_select_public ON public.comments;

CREATE POLICY comments_select_anon ON public.comments
  FOR SELECT TO anon
  USING ((SELECT public.article_is_published(article_id)));

CREATE POLICY comments_select_authenticated ON public.comments
  FOR SELECT TO authenticated
  USING (
    author_id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
    OR (SELECT public.article_is_published(article_id))
  );

-- Anonymous readers no longer call the admin helper from any policy.
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
