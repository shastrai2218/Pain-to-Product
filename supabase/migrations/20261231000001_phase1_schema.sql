-- =====================================================================
-- Pain-to-Product — Phase 1 Production Schema (Supabase PostgreSQL)
-- Migration: 20261231000001_phase1_schema.sql
--
-- Reuses and upgrades backend/sql/schema.sql with all 26 core tables,
-- pgvector embeddings, hybrid full-text search indexes, updated_at
-- triggers, counter integrity constraints, and complete RLS policies.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Helper trigger for automatic updated_at maintenance
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------
-- 1. users & 2. profiles
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'email' CHECK (auth_provider IN ('email', 'google')),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  system_role TEXT NOT NULL DEFAULT 'user' CHECK (system_role IN ('user', 'moderator', 'admin')),
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  avatar_url TEXT,
  bio TEXT NOT NULL DEFAULT '',
  location TEXT,
  location_public BOOLEAN NOT NULL DEFAULT TRUE,
  user_role TEXT NOT NULL DEFAULT 'contributor' CHECK (
    user_role IN ('contributor', 'founder', 'developer', 'researcher', 'organisation')
  ),
  interests TEXT[] NOT NULL DEFAULT '{}',
  industries TEXT[] NOT NULL DEFAULT '{}',
  expertise TEXT[] NOT NULL DEFAULT '{}',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  consent_beta_matching BOOLEAN NOT NULL DEFAULT FALSE,
  consent_interviews BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Shared taxonomy tables
CREATE TABLE IF NOT EXISTS categories (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#6F914F',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 3. problem_posts (preserves original submissions immutably)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS problem_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_type TEXT NOT NULL DEFAULT 'problem' CHECK (
    post_type IN ('problem', 'discussion', 'solution', 'founder_update', 'validation_request', 'product_announcement')
  ),
  title TEXT NOT NULL CHECK (char_length(title) >= 3),
  description TEXT NOT NULL CHECK (char_length(description) >= 5),
  category_slug TEXT REFERENCES categories(slug) ON DELETE SET NULL,
  location_label TEXT,
  affected_audience TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  media_urls TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'archived')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  experience_count INT NOT NULL DEFAULT 0 CHECK (experience_count >= 0),
  likes_count INT NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  comments_count INT NOT NULL DEFAULT 0 CHECK (comments_count >= 0),
  bookmarks_count INT NOT NULL DEFAULT 0 CHECK (bookmarks_count >= 0),
  shares_count INT NOT NULL DEFAULT 0 CHECK (shares_count >= 0),
  search_tsv TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(location_label, ''))
  ) STORED,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_problem_posts_author ON problem_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_problem_posts_category ON problem_posts(category_slug);
CREATE INDEX IF NOT EXISTS idx_problem_posts_created ON problem_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_problem_posts_status ON problem_posts(status);
CREATE INDEX IF NOT EXISTS idx_problem_posts_tsv ON problem_posts USING GIN(search_tsv);

-- ---------------------------------------------------------------------
-- 4. problem_clusters, 5. cluster_memberships, 6. subproblems
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS problem_clusters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  statement TEXT NOT NULL,
  category_slug TEXT REFERENCES categories(slug) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('proposed', 'active', 'disputed', 'merged', 'split')),
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.000 CHECK (confidence >= 0 AND confidence <= 1),
  ai_explanation TEXT NOT NULL DEFAULT '',
  root_cause_hypotheses JSONB NOT NULL DEFAULT '[]'::jsonb,
  affected_segments TEXT[] NOT NULL DEFAULT '{}',
  existing_workarounds TEXT[] NOT NULL DEFAULT '{}',
  verified_facts JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence_level TEXT NOT NULL DEFAULT 'user_reports' CHECK (evidence_level IN ('user_reports', 'mixed', 'verified_research')),
  tags TEXT[] NOT NULL DEFAULT '{}',
  followers_count INT NOT NULL DEFAULT 0 CHECK (followers_count >= 0),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_ai BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_problem_clusters_category ON problem_clusters(category_slug);
CREATE INDEX IF NOT EXISTS idx_problem_clusters_status ON problem_clusters(status);

CREATE TABLE IF NOT EXISTS subproblems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cluster_id UUID NOT NULL REFERENCES problem_clusters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  submission_count INT NOT NULL DEFAULT 0 CHECK (submission_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_subproblems_cluster ON subproblems(cluster_id);

CREATE TABLE IF NOT EXISTS cluster_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cluster_id UUID NOT NULL REFERENCES problem_clusters(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES problem_posts(id) ON DELETE CASCADE,
  subproblem_id UUID REFERENCES subproblems(id) ON DELETE SET NULL,
  relation_type TEXT NOT NULL CHECK (relation_type IN ('duplicate', 'related_symptom', 'shared_root_cause')),
  similarity_score NUMERIC(4,3) NOT NULL CHECK (similarity_score >= 0 AND similarity_score <= 1),
  confidence NUMERIC(4,3) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  explanation TEXT NOT NULL DEFAULT '',
  approved_by_user BOOLEAN NOT NULL DEFAULT FALSE,
  disputed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cluster_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_cluster_memberships_post ON cluster_memberships(post_id);

-- Vector embeddings (pgvector) — dimension adjustable to match provider
CREATE TABLE IF NOT EXISTS problem_embeddings (
  post_id UUID PRIMARY KEY REFERENCES problem_posts(id) ON DELETE CASCADE,
  model_name TEXT NOT NULL,
  embedding vector(1536) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_problem_embeddings_hnsw
  ON problem_embeddings USING hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------------
-- 7. comments, 8. likes, 9. experience_signals, 10. follows, 11. bookmarks
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES problem_posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) >= 1),
  likes_count INT NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, created_at);

CREATE TABLE IF NOT EXISTS likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment', 'product')),
  target_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS experience_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES problem_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  context_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_experience_signals_post ON experience_signals(post_id);

CREATE TABLE IF NOT EXISTS follows (
  follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_type TEXT NOT NULL DEFAULT 'user' CHECK (following_type IN ('user', 'cluster')),
  following_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_type, following_id)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'cluster', 'opportunity', 'product')),
  target_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, target_type, target_id)
);

-- ---------------------------------------------------------------------
-- 12. notifications
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- ---------------------------------------------------------------------
-- 13. opportunities
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cluster_id UUID REFERENCES problem_clusters(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  problem_summary TEXT NOT NULL,
  target_customers TEXT NOT NULL,
  industry TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'discovered' CHECK (
    stage IN ('discovered', 'repeated_problem', 'research_underway', 'demand_tested', 'commercially_tested')
  ),
  existing_alternatives TEXT[] NOT NULL DEFAULT '{}',
  customer_pain_points TEXT[] NOT NULL DEFAULT '{}',
  market_hypotheses JSONB NOT NULL DEFAULT '[]'::jsonb,
  risks TEXT[] NOT NULL DEFAULT '{}',
  evidence_note TEXT NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 14. validation_experiments & 15. experiment_participants
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS validation_experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID REFERENCES opportunities(id) ON DELETE SET NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  experiment_type TEXT NOT NULL CHECK (
    experiment_type IN ('survey', 'interview', 'landing_page', 'waitlist', 'pricing_test', 'concept_test', 'deposit', 'preorder', 'paid_pilot')
  ),
  name TEXT NOT NULL,
  hypothesis TEXT NOT NULL,
  target_audience TEXT NOT NULL,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'paused')),
  conclusion TEXT NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experiment_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id UUID NOT NULL REFERENCES validation_experiments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  commitment_type TEXT NOT NULL CHECK (
    commitment_type IN ('like', 'expression_of_interest', 'waitlist_signup', 'completed_interview', 'deposit', 'actual_purchase')
  ),
  consent_to_contact BOOLEAN NOT NULL DEFAULT FALSE,
  responses JSONB NOT NULL DEFAULT '{}'::jsonb,
  amount_inr NUMERIC(12,2) CHECK (amount_inr IS NULL OR amount_inr >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_experiment_participants_exp ON experiment_participants(experiment_id);

-- ---------------------------------------------------------------------
-- 16. products & 17. product_launches
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cluster_id UUID REFERENCES problem_clusters(id) ON DELETE SET NULL,
  opportunity_id UUID REFERENCES opportunities(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  category_slug TEXT REFERENCES categories(slug) ON DELETE SET NULL,
  logo_url TEXT,
  screenshots TEXT[] NOT NULL DEFAULT '{}',
  stage TEXT NOT NULL DEFAULT 'concept' CHECK (stage IN ('concept', 'prototype', 'private_beta', 'public_launch')),
  website_url TEXT,
  beta_open BOOLEAN NOT NULL DEFAULT FALSE,
  upvotes_count INT NOT NULL DEFAULT 0 CHECK (upvotes_count >= 0),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_launches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  launch_stage TEXT NOT NULL CHECK (launch_stage IN ('concept', 'prototype', 'private_beta', 'public_launch')),
  announced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_product_launches_product ON product_launches(product_id, announced_at DESC);

-- ---------------------------------------------------------------------
-- 18. conversations & 19. messages
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  is_group BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT,
  participant_ids UUID[] NOT NULL CHECK (array_length(participant_ids, 1) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) >= 1),
  read_by UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_convo ON messages(conversation_id, created_at);

-- ---------------------------------------------------------------------
-- 20. organisations & 21. organisation_challenges
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  org_type TEXT NOT NULL CHECK (org_type IN ('college', 'municipality', 'company', 'ngo', 'research_institution')),
  description TEXT NOT NULL DEFAULT '',
  location TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organisation_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  category_slug TEXT REFERENCES categories(slug) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'closed')),
  deadline DATE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 22. external_sources & 23. external_source_records
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS external_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL CHECK (source_type IN ('rss', 'reddit', 'review_site', 'government_portal', 'survey_import', 'api')),
  base_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS external_source_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES external_sources(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL,
  source_url TEXT,
  raw_title TEXT,
  raw_body TEXT NOT NULL,
  linked_post_id UUID REFERENCES problem_posts(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_id, external_id)
);

-- ---------------------------------------------------------------------
-- 24. cluster_disputes, 25. moderation_actions, 26. audit_logs
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cluster_disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cluster_id UUID NOT NULL REFERENCES problem_clusters(id) ON DELETE CASCADE,
  post_id UUID REFERENCES problem_posts(id) ON DELETE SET NULL,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dispute_type TEXT NOT NULL CHECK (dispute_type IN ('unrelated_root_cause', 'should_split', 'should_merge', 'wrong_category', 'factual_correction')),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_note TEXT,
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS moderation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moderator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment', 'user', 'cluster', 'dispute', 'product', 'organisation')),
  target_id UUID NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('approve', 'hide', 'restore', 'split_cluster', 'merge_cluster', 'suspend_user', 'verify_org', 'dismiss')),
  reason TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- Supporting table used by prototype Workspace & Cluster pages
CREATE TABLE IF NOT EXISTS research_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cluster_id UUID REFERENCES problem_clusters(id) ON DELETE SET NULL,
  opportunity_id UUID REFERENCES opportunities(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- updated_at triggers
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_problem_posts_updated BEFORE UPDATE ON problem_posts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_problem_clusters_updated BEFORE UPDATE ON problem_clusters FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_opportunities_updated BEFORE UPDATE ON opportunities FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_experiments_updated BEFORE UPDATE ON validation_experiments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_conversations_updated BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_research_notes_updated BEFORE UPDATE ON research_notes FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE problem_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE problem_clusters ENABLE ROW LEVEL SECURITY;
ALTER TABLE subproblems ENABLE ROW LEVEL SECURITY;
ALTER TABLE cluster_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE validation_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiment_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_launches ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organisation_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE cluster_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_notes ENABLE ROW LEVEL SECURITY;

-- Users: self only (admins via service role)
CREATE POLICY users_self_read ON users FOR SELECT USING (auth.uid() = id);
-- Profiles: public read (never holds email), self write
CREATE POLICY profiles_public_read ON profiles FOR SELECT USING (TRUE);
CREATE POLICY profiles_self_write ON profiles FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
-- Posts: public read non-deleted, owner write
CREATE POLICY posts_public_read ON problem_posts FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY posts_owner_insert ON problem_posts FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY posts_owner_update ON problem_posts FOR UPDATE USING (auth.uid() = author_id);
-- Clusters, subproblems, memberships, opportunities, products, launches: public read
CREATE POLICY clusters_public_read ON problem_clusters FOR SELECT USING (TRUE);
CREATE POLICY subproblems_public_read ON subproblems FOR SELECT USING (TRUE);
CREATE POLICY memberships_public_read ON cluster_memberships FOR SELECT USING (TRUE);
CREATE POLICY opportunities_public_read ON opportunities FOR SELECT USING (TRUE);
CREATE POLICY products_public_read ON products FOR SELECT USING (TRUE);
CREATE POLICY product_launches_public_read ON product_launches FOR SELECT USING (TRUE);
CREATE POLICY orgs_public_read ON organisations FOR SELECT USING (TRUE);
CREATE POLICY challenges_public_read ON organisation_challenges FOR SELECT USING (visibility = 'public');
-- Comments & signals
CREATE POLICY comments_public_read ON comments FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY comments_owner_insert ON comments FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY likes_self_manage ON likes FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY exp_signals_self_manage ON experience_signals FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY follows_self_manage ON follows FOR ALL USING (auth.uid() = follower_id) WITH CHECK (auth.uid() = follower_id);
CREATE POLICY bookmarks_self_manage ON bookmarks FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
-- Private notifications, notes, conversations, messages
CREATE POLICY notifications_self_read ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY notifications_self_update ON notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY research_notes_self_manage ON research_notes FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY conversations_participant_read ON conversations FOR SELECT USING (auth.uid() = ANY(participant_ids));
CREATE POLICY messages_participant_read ON messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND auth.uid() = ANY(c.participant_ids))
);
CREATE POLICY messages_participant_insert ON messages FOR INSERT WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (SELECT 1 FROM conversations c WHERE c.id = messages.conversation_id AND auth.uid() = ANY(c.participant_ids))
);
-- Experiments & disputes
CREATE POLICY experiments_public_read ON validation_experiments FOR SELECT USING (TRUE);
CREATE POLICY experiments_owner_manage ON validation_experiments FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY exp_participants_owner_or_self ON experiment_participants FOR SELECT USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM validation_experiments e WHERE e.id = experiment_id AND e.owner_id = auth.uid())
);
CREATE POLICY disputes_authenticated_insert ON cluster_disputes FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY disputes_public_read ON cluster_disputes FOR SELECT USING (TRUE);
-- Admin-only governance tables
CREATE POLICY moderation_admin_only ON moderation_actions FOR SELECT USING (
  EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.system_role IN ('admin', 'moderator'))
);
CREATE POLICY audit_logs_admin_only ON audit_logs FOR SELECT USING (
  EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.system_role = 'admin')
);
