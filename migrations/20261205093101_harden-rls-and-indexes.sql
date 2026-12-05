-- Harden function execution and add indexes for foreign-key lookups.
-- RLS predicates use scalar sub-selects so auth helpers are evaluated once per
-- statement instead of once per candidate row.

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_publish() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.article_is_published(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_public_payment_config() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.increment_article_view(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_profile() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_profile_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_article_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_comment_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_payment_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_article_like_count() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_article_clap_count() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_comment_like_count() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_follow_counts() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_publish() TO authenticated;
GRANT EXECUTE ON FUNCTION public.article_is_published(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_payment_config() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_article_view(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_profile() TO authenticated;

-- ---------------------------------------------------------------------------
-- Foreign-key indexes
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS comment_likes_user_idx
  ON public.comment_likes (user_id);
CREATE INDEX IF NOT EXISTS article_likes_user_idx
  ON public.article_likes (user_id);
CREATE INDEX IF NOT EXISTS article_claps_user_idx
  ON public.article_claps (user_id);
CREATE INDEX IF NOT EXISTS reading_history_article_idx
  ON public.reading_history (article_id);
CREATE INDEX IF NOT EXISTS app_settings_updated_by_idx
  ON public.app_settings (updated_by);
CREATE INDEX IF NOT EXISTS payment_transactions_verified_by_idx
  ON public.payment_transactions (verified_by);

-- ---------------------------------------------------------------------------
-- RLS predicate caching
-- ---------------------------------------------------------------------------

ALTER POLICY profiles_select_own_or_admin ON public.profiles
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY profiles_insert_own ON public.profiles
  WITH CHECK (id = (SELECT auth.uid()));
ALTER POLICY profiles_update_own_or_admin ON public.profiles
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY profiles_update_own_or_admin ON public.profiles
  WITH CHECK (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY profiles_delete_admin ON public.profiles
  USING ((SELECT public.is_admin()));

ALTER POLICY categories_insert_admin ON public.categories
  WITH CHECK ((SELECT public.is_admin()));
ALTER POLICY categories_update_admin ON public.categories
  USING ((SELECT public.is_admin()));
ALTER POLICY categories_update_admin ON public.categories
  WITH CHECK ((SELECT public.is_admin()));
ALTER POLICY categories_delete_admin ON public.categories
  USING ((SELECT public.is_admin()));

ALTER POLICY articles_select_published_or_own ON public.articles
  USING (
    status = 'published'
    OR author_id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
  );
ALTER POLICY articles_insert_author ON public.articles
  WITH CHECK (
    (SELECT public.is_admin())
    OR (author_id = (SELECT auth.uid()) AND (SELECT public.can_publish()))
  );
ALTER POLICY articles_update_author_or_admin ON public.articles
  USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY articles_update_author_or_admin ON public.articles
  WITH CHECK (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY articles_delete_author_or_admin ON public.articles
  USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

ALTER POLICY comments_select_public ON public.comments
  USING (
    author_id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
    OR (SELECT public.article_is_published(article_id))
  );
ALTER POLICY comments_insert_author ON public.comments
  WITH CHECK (
    author_id = (SELECT auth.uid())
    AND (SELECT public.article_is_published(article_id))
  );
ALTER POLICY comments_update_author_or_admin ON public.comments
  USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY comments_update_author_or_admin ON public.comments
  WITH CHECK (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY comments_delete_author_or_admin ON public.comments
  USING (author_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

ALTER POLICY comment_likes_select_own ON public.comment_likes
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY comment_likes_insert_own ON public.comment_likes
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY comment_likes_delete_own ON public.comment_likes
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY article_likes_select_own ON public.article_likes
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY article_likes_insert_own ON public.article_likes
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY article_likes_delete_own ON public.article_likes
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY article_claps_select_own ON public.article_claps
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY article_claps_insert_own ON public.article_claps
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY article_claps_update_own ON public.article_claps
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY article_claps_update_own ON public.article_claps
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY article_claps_delete_own ON public.article_claps
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY bookmarks_select_own ON public.bookmarks
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY bookmarks_insert_own ON public.bookmarks
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY bookmarks_delete_own ON public.bookmarks
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY reading_history_select_own ON public.reading_history
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY reading_history_insert_own ON public.reading_history
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY reading_history_update_own ON public.reading_history
  USING (user_id = (SELECT auth.uid()));
ALTER POLICY reading_history_update_own ON public.reading_history
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY reading_history_delete_own ON public.reading_history
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY author_follows_select_own ON public.author_follows
  USING (follower_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY author_follows_insert_own ON public.author_follows
  WITH CHECK (follower_id = (SELECT auth.uid()));
ALTER POLICY author_follows_delete_own ON public.author_follows
  USING (follower_id = (SELECT auth.uid()));

ALTER POLICY payment_transactions_select_own_or_admin ON public.payment_transactions
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY payment_transactions_insert_own_or_admin ON public.payment_transactions
  WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY payment_transactions_update_own_or_admin ON public.payment_transactions
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY payment_transactions_update_own_or_admin ON public.payment_transactions
  WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
ALTER POLICY payment_transactions_delete_admin ON public.payment_transactions
  USING ((SELECT public.is_admin()));

ALTER POLICY app_settings_select_admin ON public.app_settings
  USING ((SELECT public.is_admin()));
ALTER POLICY app_settings_insert_admin ON public.app_settings
  WITH CHECK ((SELECT public.is_admin()));
ALTER POLICY app_settings_update_admin ON public.app_settings
  USING ((SELECT public.is_admin()));
ALTER POLICY app_settings_update_admin ON public.app_settings
  WITH CHECK ((SELECT public.is_admin()));
ALTER POLICY app_settings_delete_admin ON public.app_settings
  USING ((SELECT public.is_admin()));
