-- =====================================================================
-- Pain-to-Product — Supabase Storage Buckets & Policies
-- Migration: 20261231000002_storage_policies.sql
-- =====================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('problem-media', 'problem-media', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('product-assets', 'product-assets', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO NOTHING;

-- Public read for problem media & product assets
CREATE POLICY "Public read problem media"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('problem-media', 'product-assets'));

-- Authenticated users may upload only inside their own user-id folder
CREATE POLICY "Authenticated upload own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('problem-media', 'product-assets')
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users may delete only their own uploaded files
CREATE POLICY "Owner delete own media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('problem-media', 'product-assets')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
