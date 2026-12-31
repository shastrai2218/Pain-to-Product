-- =====================================================================
-- Pain-to-Product — Phase 6 External Intelligence & Public-Source Schema
-- Migration: 20261231000003_phase6_external_intelligence.sql
--
-- Extends external_sources and external_source_records from Phase 1
-- without duplicating tables, and adds ingestion_jobs,
-- external_signal_clusters, and source_attributions.
-- =====================================================================

-- Extend external_sources with configuration, schedule, and retention controls
ALTER TABLE external_sources
  ADD COLUMN IF NOT EXISTS config JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS schedule_cron TEXT NOT NULL DEFAULT '0 */6 * * *',
  ADD COLUMN IF NOT EXISTS retention_days INT NOT NULL DEFAULT 30 CHECK (retention_days >= 1 AND retention_days <= 365),
  ADD COLUMN IF NOT EXISTS ingestion_status TEXT NOT NULL DEFAULT 'idle'
    CHECK (ingestion_status IN ('idle', 'running', 'succeeded', 'failed', 'paused')),
  ADD COLUMN IF NOT EXISTS policy_note TEXT NOT NULL DEFAULT 'Authorised API access only. Preserve original URL & attribution; respect retention limits.';

-- Extend external_source_records with pipeline, dedup, matching & review columns
ALTER TABLE external_source_records
  ADD COLUMN IF NOT EXISTS content_hash TEXT,
  ADD COLUMN IF NOT EXISTS processing_status TEXT NOT NULL DEFAULT 'fetched'
    CHECK (processing_status IN ('fetched', 'filtered_irrelevant', 'duplicate', 'embedded', 'matched', 'needs_review', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (review_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS is_problem_signal BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS relevance_score NUMERIC(4,3) DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS duplicate_of_record_id UUID REFERENCES external_source_records(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS suggested_cluster_id UUID REFERENCES problem_clusters(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS suggested_relation_type TEXT,
  ADD COLUMN IF NOT EXISTS similarity_score NUMERIC(4,3),
  ADD COLUMN IF NOT EXISTS ai_explanation TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_ext_records_content_hash ON external_source_records(content_hash);
CREATE INDEX IF NOT EXISTS idx_ext_records_review ON external_source_records(review_status, processing_status);
CREATE INDEX IF NOT EXISTS idx_ext_records_expires ON external_source_records(expires_at);

-- ---------------------------------------------------------------------
-- ingestion_jobs — Tracks scheduled & manual source sync executions
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES external_sources(id) ON DELETE CASCADE,
  trigger_mode TEXT NOT NULL DEFAULT 'manual' CHECK (trigger_mode IN ('manual', 'scheduled')),
  execution_mode TEXT NOT NULL DEFAULT 'live_api' CHECK (execution_mode IN ('live_api', 'demo_sample')),
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'succeeded', 'partial', 'failed')),
  fetched_count INT NOT NULL DEFAULT 0,
  relevant_count INT NOT NULL DEFAULT 0,
  filtered_count INT NOT NULL DEFAULT 0,
  duplicate_count INT NOT NULL DEFAULT 0,
  needs_review_count INT NOT NULL DEFAULT 0,
  error_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  triggered_by UUID REFERENCES users(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_source ON ingestion_jobs(source_id, started_at DESC);

-- ---------------------------------------------------------------------
-- source_attributions — Immutable provenance for external signals
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS source_attributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id UUID NOT NULL UNIQUE REFERENCES external_source_records(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  community_name TEXT,
  author_handle TEXT,
  original_url TEXT NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  attribution_note TEXT NOT NULL DEFAULT 'External signal — not a native Pain-to-Product submission.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- external_signal_clusters — Keeps external signals DISTINCT from native posts
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS external_signal_clusters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id UUID NOT NULL REFERENCES external_source_records(id) ON DELETE CASCADE,
  cluster_id UUID NOT NULL REFERENCES problem_clusters(id) ON DELETE CASCADE,
  relation_type TEXT NOT NULL CHECK (
    relation_type IN (
      'probable_duplicate',
      'related_symptom',
      'possible_shared_root_cause',
      'related_subproblem',
      'separate_problem',
      'insufficient_evidence'
    )
  ),
  similarity_score NUMERIC(4,3) NOT NULL CHECK (similarity_score >= 0 AND similarity_score <= 1),
  ai_explanation TEXT NOT NULL DEFAULT '',
  counts_as_unique_person BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (record_id, cluster_id)
);
CREATE INDEX IF NOT EXISTS idx_ext_signal_clusters_cluster ON external_signal_clusters(cluster_id);

-- ---------------------------------------------------------------------
-- Row Level Security (RLS)
-- ---------------------------------------------------------------------
ALTER TABLE external_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE external_source_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingestion_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE source_attributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE external_signal_clusters ENABLE ROW LEVEL SECURITY;

-- Public can ONLY read approved external intelligence and its attribution
CREATE POLICY ext_records_public_approved_read
  ON external_source_records FOR SELECT
  USING (review_status = 'approved');

CREATE POLICY ext_attributions_public_read
  ON source_attributions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM external_source_records r
      WHERE r.id = source_attributions.record_id AND r.review_status = 'approved'
    )
  );

CREATE POLICY ext_signal_clusters_public_read
  ON external_signal_clusters FOR SELECT
  USING (approved_at IS NOT NULL);

-- Moderators & admins manage sources, ingestion jobs, and review queue
CREATE POLICY ext_sources_admin_manage
  ON external_sources FOR ALL
  USING (EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.system_role IN ('admin', 'moderator')));

CREATE POLICY ingestion_jobs_admin_read
  ON ingestion_jobs FOR SELECT
  USING (EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.system_role IN ('admin', 'moderator')));

CREATE POLICY ext_records_admin_all
  ON external_source_records FOR ALL
  USING (EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.system_role IN ('admin', 'moderator')));
