-- KuyMase initial schema for InsForge (Postgres).
-- App-owned objects live in `public`; auth identities stay in `auth.users`.

SET check_function_bodies = off;

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

-- App-level administrator check. SECURITY DEFINER avoids recursive RLS when the
-- helper is used from policies on public tables.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.account_type = 'admin'
  );
$$;

-- Writers must have an active subscription. Admins can always publish.
CREATE OR REPLACE FUNCTION public.can_publish()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.account_type = 'writer'
        AND (p.subscription_expires_at IS NULL OR p.subscription_expires_at > now())
    );
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  name text NOT NULL DEFAULT '',
  handle text UNIQUE,
  avatar_url text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'Reader',
  account_type text NOT NULL DEFAULT 'reader'
    CHECK (account_type IN ('admin', 'writer', 'reader')),
  is_verified boolean NOT NULL DEFAULT false,
  location text,
  follower_count bigint NOT NULL DEFAULT 0 CHECK (follower_count >= 0),
  following_count bigint NOT NULL DEFAULT 0 CHECK (following_count >= 0),
  subscription_status text
    CHECK (subscription_status IN ('active', 'inactive', 'expired', 'pending_verification')),
  subscription_plan text
    CHECK (subscription_plan IN ('monthly_writer', 'yearly_writer')),
  subscription_started_at timestamptz,
  subscription_expires_at timestamptz,
  subscription_auto_renew boolean NOT NULL DEFAULT false,
  subscription_payment_method text,
  subscription_payment_reference text,
  subscription_transaction_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX profiles_handle_idx ON public.profiles (lower(handle));
CREATE INDEX profiles_account_type_idx ON public.profiles (account_type);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

-- Public author projection. The base table keeps email and billing details private.
CREATE VIEW public.public_profiles AS
SELECT
  p.id,
  p.name,
  p.handle,
  p.avatar_url,
  p.bio,
  p.role,
  p.is_verified,
  p.location,
  p.follower_count,
  p.following_count,
  p.created_at
FROM public.profiles p;

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------

CREATE TABLE public.categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  icon text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT 'emerald',
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

INSERT INTO public.categories (id, name, icon, color, description, sort_order) VALUES
  ('artikel', 'Artikel', 'Newspaper', 'amber', 'Esai editorial, analisis mendalam, opini, dan budaya teknologi', 1),
  ('tutorial', 'Tutorial', 'GraduationCap', 'blue', 'Panduan langkah demi langkah pemrograman, framework, dan pengembangan web', 2),
  ('cyber-security', 'Cyber Security', 'ShieldCheck', 'rose', 'Keamanan jaringan, proteksi data, OWASP, enkripsi, dan ethical hacking', 3),
  ('technology', 'Teknologi', 'Cpu', 'purple', 'Arsitektur sistem terdistribusi, komputasi awan, dan rekayasa perangkat lunak', 4),
  ('ai', 'AI & Future', 'BrainCircuit', 'teal', 'Model penalaran cerdas, LLM, autonomous agents, dan masa depan komputasi', 5),
  ('design', 'Desain UI/UX', 'Palette', 'amber', 'Tipografi optik, tata letak intensional, dan pengalaman pengguna modern', 6),
  ('gadget', 'Gadget', 'MonitorSmartphone', 'blue', 'Ulasan perangkat keras, smartphone, chipset, dan inovasi hardware', 7),
  ('culinary', 'Kuliner', 'Utensils', 'rose', 'Eksplorasi warisan kuliner, resep istimewa, dan petualangan gastronomi', 8)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Articles
-- ---------------------------------------------------------------------------

CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  title_id text,
  subtitle text NOT NULL DEFAULT '',
  subtitle_id text,
  slug text NOT NULL UNIQUE,
  content text NOT NULL DEFAULT '',
  content_id text,
  summary text NOT NULL DEFAULT '',
  summary_id text,
  cover_image text NOT NULL DEFAULT '',
  category_id text REFERENCES public.categories(id) ON DELETE SET NULL,
  tags text[] NOT NULL DEFAULT '{}',
  key_takeaways text[] NOT NULL DEFAULT '{}',
  key_takeaways_id text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published')),
  read_time_minutes integer NOT NULL DEFAULT 1 CHECK (read_time_minutes >= 0),
  views bigint NOT NULL DEFAULT 0 CHECK (views >= 0),
  claps bigint NOT NULL DEFAULT 0 CHECK (claps >= 0),
  likes bigint NOT NULL DEFAULT 0 CHECK (likes >= 0),
  shares bigint NOT NULL DEFAULT 0 CHECK (shares >= 0),
  is_featured boolean NOT NULL DEFAULT false,
  is_staff_pick boolean NOT NULL DEFAULT false,
  is_pinned boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX articles_author_idx ON public.articles (author_id);
CREATE INDEX articles_category_idx ON public.articles (category_id);
CREATE INDEX articles_status_published_idx ON public.articles (status, published_at DESC);
CREATE INDEX articles_tags_idx ON public.articles USING gin (tags);
CREATE INDEX articles_pinned_idx ON public.articles (is_pinned) WHERE is_pinned;

CREATE TRIGGER articles_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------

CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(btrim(content)) BETWEEN 1 AND 5000),
  likes bigint NOT NULL DEFAULT 0 CHECK (likes >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX comments_article_idx ON public.comments (article_id, created_at);
CREATE INDEX comments_author_idx ON public.comments (author_id);
CREATE INDEX comments_parent_idx ON public.comments (parent_id);

CREATE TRIGGER comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

CREATE TABLE public.comment_likes (
  comment_id uuid NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Reader interactions
-- ---------------------------------------------------------------------------

CREATE TABLE public.article_likes (
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (article_id, user_id)
);

CREATE TABLE public.article_claps (
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  claps integer NOT NULL DEFAULT 1 CHECK (claps BETWEEN 0 AND 50),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (article_id, user_id)
);

CREATE TRIGGER article_claps_updated_at
  BEFORE UPDATE ON public.article_claps
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

CREATE TABLE public.bookmarks (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, article_id)
);

CREATE INDEX bookmarks_article_idx ON public.bookmarks (article_id);

CREATE TABLE public.reading_history (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, article_id)
);

CREATE INDEX reading_history_user_idx ON public.reading_history (user_id, read_at DESC);

CREATE TABLE public.author_follows (
  follower_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX author_follows_following_idx ON public.author_follows (following_id);

-- ---------------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------------

CREATE TABLE public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name text NOT NULL DEFAULT '',
  user_email text NOT NULL DEFAULT '',
  user_handle text NOT NULL DEFAULT '',
  plan text NOT NULL CHECK (plan IN ('monthly', 'yearly')),
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  formatted_amount text NOT NULL DEFAULT '',
  payment_method text NOT NULL DEFAULT '',
  payment_reference text NOT NULL DEFAULT '',
  sender_account_name text,
  sender_bank_or_wallet text,
  payment_proof_url text,
  notes text,
  status text NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification', 'verified', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rejection_reason text
);

CREATE INDEX payment_transactions_user_idx ON public.payment_transactions (user_id, created_at DESC);
CREATE INDEX payment_transactions_status_idx ON public.payment_transactions (status, created_at DESC);
CREATE UNIQUE INDEX payment_transactions_reference_idx
  ON public.payment_transactions (payment_reference)
  WHERE payment_reference <> '';

-- Generic key/value settings. Admin payment configuration is stored under
-- `admin_payment_config`; it is never exposed directly to readers.
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION system.update_updated_at();

INSERT INTO public.app_settings (key, value) VALUES (
  'admin_payment_config',
  jsonb_build_object(
    'qris', jsonb_build_object(
      'merchantName', '', 'nmid', '', 'qrisPayload', '', 'imageUrl', '',
      'acquirerName', '', 'city', '', 'postalCode', '', 'notes', '', 'isActive', false
    ),
    'bankAccounts', '[]'::jsonb,
    'cardGateway', jsonb_build_object(
      'gatewayName', '', 'merchantId', '', 'supportedNetworks', '[]'::jsonb,
      'is3DSecureEnabled', false, 'notes', '', 'isActive', false
    ),
    'eWallets', '[]'::jsonb,
    'productionGateway', jsonb_build_object(
      'provider', 'manual', 'environment', 'production', 'merchantId', '',
      'clientKey', '', 'serverKey', '', 'webhookUrl', '', 'isActive', false, 'notes', ''
    ),
    'updatedAt', '', 'updatedBy', ''
  )
)
ON CONFLICT (key) DO NOTHING;

-- Safe payment configuration for the public checkout UI (server key removed).
CREATE OR REPLACE FUNCTION public.get_public_payment_config()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT COALESCE(
    (
      SELECT jsonb_build_object(
        'qris', s.value -> 'qris',
        'bankAccounts', COALESCE(s.value -> 'bankAccounts', '[]'::jsonb),
        'cardGateway', COALESCE(s.value -> 'cardGateway', '{}'::jsonb) - 'productionConfig',
        'eWallets', COALESCE(s.value -> 'eWallets', '[]'::jsonb),
        'productionGateway', COALESCE(s.value -> 'productionGateway', '{}'::jsonb) - 'serverKey',
        'updatedAt', s.value -> 'updatedAt',
        'updatedBy', s.value -> 'updatedBy'
      )
      FROM public.app_settings s
      WHERE s.key = 'admin_payment_config'
    ),
    '{}'::jsonb
  );
$$;

-- ---------------------------------------------------------------------------
-- Guardrails and counters
-- ---------------------------------------------------------------------------

-- Readers may edit their own public details but never escalate role/plan fields.
CREATE OR REPLACE FUNCTION public.guard_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  -- Nested trigger updates come from trusted counter functions.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  -- Migrations and service-side maintenance have no end-user JWT.
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.account_type := 'reader';
    NEW.role := 'Reader';
    NEW.is_verified := false;
    NEW.follower_count := 0;
    NEW.following_count := 0;
    NEW.subscription_status := NULL;
    NEW.subscription_plan := NULL;
    NEW.subscription_started_at := NULL;
    NEW.subscription_expires_at := NULL;
    NEW.subscription_auto_renew := false;
    NEW.subscription_payment_method := NULL;
    NEW.subscription_payment_reference := NULL;
    NEW.subscription_transaction_id := NULL;
    RETURN NEW;
  END IF;

  IF NEW.account_type IS DISTINCT FROM OLD.account_type
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.follower_count IS DISTINCT FROM OLD.follower_count
     OR NEW.following_count IS DISTINCT FROM OLD.following_count
     OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
     OR NEW.subscription_plan IS DISTINCT FROM OLD.subscription_plan
     OR NEW.subscription_started_at IS DISTINCT FROM OLD.subscription_started_at
     OR NEW.subscription_expires_at IS DISTINCT FROM OLD.subscription_expires_at
     OR NEW.subscription_auto_renew IS DISTINCT FROM OLD.subscription_auto_renew
     OR NEW.subscription_payment_method IS DISTINCT FROM OLD.subscription_payment_method
     OR NEW.subscription_payment_reference IS DISTINCT FROM OLD.subscription_payment_reference
     OR NEW.subscription_transaction_id IS DISTINCT FROM OLD.subscription_transaction_id
  THEN
    RAISE EXCEPTION 'Protected profile fields cannot be changed';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_guard_fields
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_fields();

CREATE OR REPLACE FUNCTION public.guard_article_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.author_id IS NULL THEN
    NEW.author_id := auth.uid();
  END IF;

  IF TG_OP = 'INSERT' AND NEW.status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status = 'published' AND OLD.status <> 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;

  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.author_id := auth.uid();
    NEW.views := 0;
    NEW.claps := 0;
    NEW.likes := 0;
    NEW.shares := 0;
    RETURN NEW;
  END IF;

  IF NEW.author_id IS DISTINCT FROM OLD.author_id THEN
    RAISE EXCEPTION 'Article author cannot be changed';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER articles_guard_fields
  BEFORE INSERT OR UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.guard_article_fields();

CREATE OR REPLACE FUNCTION public.guard_comment_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.author_id IS NULL THEN
    NEW.author_id := auth.uid();
  END IF;

  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.author_id := auth.uid();
    NEW.likes := 0;
    RETURN NEW;
  END IF;

  IF NEW.author_id IS DISTINCT FROM OLD.author_id
     OR NEW.article_id IS DISTINCT FROM OLD.article_id
     OR NEW.parent_id IS DISTINCT FROM OLD.parent_id
     OR NEW.likes IS DISTINCT FROM OLD.likes
  THEN
    RAISE EXCEPTION 'Protected comment fields cannot be changed';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER comments_guard_fields
  BEFORE INSERT OR UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.guard_comment_fields();

CREATE OR REPLACE FUNCTION public.guard_payment_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.user_id IS NULL THEN
    NEW.user_id := auth.uid();
  END IF;

  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.user_id := auth.uid();
    NEW.status := 'pending_verification';
    NEW.verified_at := NULL;
    NEW.verified_by := NULL;
    NEW.rejection_reason := NULL;
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.amount IS DISTINCT FROM OLD.amount
     OR NEW.plan IS DISTINCT FROM OLD.plan
     OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
     OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
  THEN
    RAISE EXCEPTION 'Protected payment fields cannot be changed';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER payment_transactions_guard_fields
  BEFORE INSERT OR UPDATE ON public.payment_transactions
  FOR EACH ROW EXECUTE FUNCTION public.guard_payment_fields();

-- Derived counters -----------------------------------------------------------

CREATE OR REPLACE FUNCTION public.sync_article_like_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  target uuid;
BEGIN
  target := COALESCE(NEW.article_id, OLD.article_id);
  UPDATE public.articles a
  SET likes = (SELECT count(*) FROM public.article_likes l WHERE l.article_id = target)
  WHERE a.id = target;
  RETURN NULL;
END;
$$;

CREATE TRIGGER article_likes_sync_count
  AFTER INSERT OR DELETE ON public.article_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_article_like_count();

CREATE OR REPLACE FUNCTION public.sync_article_clap_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  target uuid;
BEGIN
  target := COALESCE(NEW.article_id, OLD.article_id);
  UPDATE public.articles a
  SET claps = (SELECT COALESCE(sum(c.claps), 0) FROM public.article_claps c WHERE c.article_id = target)
  WHERE a.id = target;
  RETURN NULL;
END;
$$;

CREATE TRIGGER article_claps_sync_count
  AFTER INSERT OR UPDATE OR DELETE ON public.article_claps
  FOR EACH ROW EXECUTE FUNCTION public.sync_article_clap_count();

CREATE OR REPLACE FUNCTION public.sync_comment_like_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  target uuid;
BEGIN
  target := COALESCE(NEW.comment_id, OLD.comment_id);
  UPDATE public.comments c
  SET likes = (SELECT count(*) FROM public.comment_likes l WHERE l.comment_id = target)
  WHERE c.id = target;
  RETURN NULL;
END;
$$;

CREATE TRIGGER comment_likes_sync_count
  AFTER INSERT OR DELETE ON public.comment_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_comment_like_count();

CREATE OR REPLACE FUNCTION public.sync_follow_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles p
    SET follower_count = follower_count + 1
    WHERE p.id = NEW.following_id;
    UPDATE public.profiles p
    SET following_count = following_count + 1
    WHERE p.id = NEW.follower_id;
  ELSE
    UPDATE public.profiles p
    SET follower_count = GREATEST(follower_count - 1, 0)
    WHERE p.id = OLD.following_id;
    UPDATE public.profiles p
    SET following_count = GREATEST(following_count - 1, 0)
    WHERE p.id = OLD.follower_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER author_follows_sync_counts
  AFTER INSERT OR DELETE ON public.author_follows
  FOR EACH ROW EXECUTE FUNCTION public.sync_follow_counts();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Create the caller's profile once and return it. Safe to call repeatedly.
CREATE OR REPLACE FUNCTION public.ensure_profile()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_meta jsonb;
  v_name text;
  v_base text;
  v_handle text;
  v_suffix integer := 0;
  v_row public.profiles;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_row FROM public.profiles WHERE id = v_uid;
  IF FOUND THEN
    RETURN v_row;
  END IF;

  SELECT u.email, COALESCE(u.profile, '{}'::jsonb)
  INTO v_email, v_meta
  FROM auth.users u
  WHERE u.id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  v_name := COALESCE(NULLIF(btrim(v_meta ->> 'name'), ''), split_part(v_email, '@', 1));
  v_base := lower(regexp_replace(split_part(v_email, '@', 1), '[^a-zA-Z0-9]+', '', 'g'));
  IF v_base = '' THEN
    v_base := 'user';
  END IF;

  v_handle := left(v_base, 20);
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE handle = v_handle) LOOP
    v_suffix := v_suffix + 1;
    v_handle := left(v_base, 15) || v_suffix::text;
  END LOOP;

  INSERT INTO public.profiles (id, email, name, handle, avatar_url)
  VALUES (v_uid, v_email, v_name, v_handle, COALESCE(v_meta ->> 'avatar_url', ''))
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- Increment a published article's view counter without granting table updates.
CREATE OR REPLACE FUNCTION public.increment_article_view(p_article_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  UPDATE public.articles
  SET views = views + 1
  WHERE id = p_article_id AND status = 'published';
$$;

CREATE OR REPLACE FUNCTION public.article_is_published(p_article_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.articles
    WHERE id = p_article_id AND status = 'published'
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_claps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.author_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: private base rows, public safe projection.
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY profiles_update_own_or_admin ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_delete_admin ON public.profiles
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Categories are public metadata; only admins manage them.
CREATE POLICY categories_select_public ON public.categories
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY categories_insert_admin ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY categories_update_admin ON public.categories
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY categories_delete_admin ON public.categories
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Articles: published posts are public, drafts stay with their author/admin.
CREATE POLICY articles_select_published_or_own ON public.articles
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR author_id = auth.uid() OR public.is_admin());

CREATE POLICY articles_insert_author ON public.articles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR (author_id = auth.uid() AND public.can_publish()));

CREATE POLICY articles_update_author_or_admin ON public.articles
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin())
  WITH CHECK (author_id = auth.uid() OR public.is_admin());

CREATE POLICY articles_delete_author_or_admin ON public.articles
  FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin());

-- Comments: readable on published articles; writable by the signed-in author.
CREATE POLICY comments_select_public ON public.comments
  FOR SELECT TO anon, authenticated
  USING (author_id = auth.uid() OR public.is_admin() OR public.article_is_published(article_id));

CREATE POLICY comments_insert_author ON public.comments
  FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND public.article_is_published(article_id));

CREATE POLICY comments_update_author_or_admin ON public.comments
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin())
  WITH CHECK (author_id = auth.uid() OR public.is_admin());

CREATE POLICY comments_delete_author_or_admin ON public.comments
  FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_admin());

-- Comment likes
CREATE POLICY comment_likes_select_own ON public.comment_likes
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY comment_likes_insert_own ON public.comment_likes
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY comment_likes_delete_own ON public.comment_likes
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Likes
CREATE POLICY article_likes_select_own ON public.article_likes
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY article_likes_insert_own ON public.article_likes
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY article_likes_delete_own ON public.article_likes
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Claps
CREATE POLICY article_claps_select_own ON public.article_claps
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY article_claps_insert_own ON public.article_claps
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY article_claps_update_own ON public.article_claps
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY article_claps_delete_own ON public.article_claps
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Bookmarks
CREATE POLICY bookmarks_select_own ON public.bookmarks
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY bookmarks_insert_own ON public.bookmarks
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY bookmarks_delete_own ON public.bookmarks
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Reading history
CREATE POLICY reading_history_select_own ON public.reading_history
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY reading_history_insert_own ON public.reading_history
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY reading_history_update_own ON public.reading_history
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY reading_history_delete_own ON public.reading_history
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Author follows
CREATE POLICY author_follows_select_own ON public.author_follows
  FOR SELECT TO authenticated
  USING (follower_id = auth.uid() OR public.is_admin());

CREATE POLICY author_follows_insert_own ON public.author_follows
  FOR INSERT TO authenticated
  WITH CHECK (follower_id = auth.uid());

CREATE POLICY author_follows_delete_own ON public.author_follows
  FOR DELETE TO authenticated
  USING (follower_id = auth.uid());

-- Payments: users see their own submissions; admins verify everything.
CREATE POLICY payment_transactions_select_own_or_admin ON public.payment_transactions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY payment_transactions_insert_own_or_admin ON public.payment_transactions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE POLICY payment_transactions_update_own_or_admin ON public.payment_transactions
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE POLICY payment_transactions_delete_admin ON public.payment_transactions
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Settings are admin-only; readers use get_public_payment_config().
CREATE POLICY app_settings_select_admin ON public.app_settings
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY app_settings_insert_admin ON public.app_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY app_settings_update_admin ON public.app_settings
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY app_settings_delete_admin ON public.app_settings
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
REVOKE ALL ON public.public_profiles FROM anon, authenticated;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

REVOKE ALL ON public.categories FROM anon, authenticated;
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;

REVOKE ALL ON public.articles FROM anon, authenticated;
GRANT SELECT ON public.articles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.articles TO authenticated;

REVOKE ALL ON public.comments FROM anon, authenticated;
GRANT SELECT ON public.comments TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.comments TO authenticated;

REVOKE ALL ON public.comment_likes FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comment_likes TO authenticated;

REVOKE ALL ON public.article_likes FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.article_likes TO authenticated;

REVOKE ALL ON public.article_claps FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.article_claps TO authenticated;

REVOKE ALL ON public.bookmarks FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookmarks TO authenticated;

REVOKE ALL ON public.reading_history FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reading_history TO authenticated;

REVOKE ALL ON public.author_follows FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.author_follows TO authenticated;

REVOKE ALL ON public.payment_transactions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_transactions TO authenticated;

REVOKE ALL ON public.app_settings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_settings TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_publish() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.article_is_published(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_payment_config() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_article_view(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_profile() TO authenticated;

-- ---------------------------------------------------------------------------
-- Profile provisioning
-- ---------------------------------------------------------------------------

-- Mirror new auth users into public.profiles. The auth module owns auth.users;
-- this trigger only reads the new row and writes the app-owned profile table.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_name text;
  v_base text;
  v_handle text;
  v_suffix integer := 0;
BEGIN
  v_name := COALESCE(NULLIF(btrim(NEW.profile ->> 'name'), ''), split_part(NEW.email, '@', 1));
  v_base := lower(regexp_replace(split_part(NEW.email, '@', 1), '[^a-zA-Z0-9]+', '', 'g'));
  IF v_base = '' THEN
    v_base := 'user';
  END IF;

  v_handle := left(v_base, 20);
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE handle = v_handle) LOOP
    v_suffix := v_suffix + 1;
    v_handle := left(v_base, 15) || v_suffix::text;
  END LOOP;

  INSERT INTO public.profiles (id, email, name, handle, avatar_url)
  VALUES (NEW.id, NEW.email, v_name, v_handle, COALESCE(NEW.profile ->> 'avatar_url', ''))
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- End of initial KuyMase schema.
