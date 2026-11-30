-- ============================================================
-- MINI DRIVE - Storage Bucket Policies
-- Run these in Supabase SQL editor after creating the bucket
-- ============================================================

-- Storage bucket must be created as PRIVATE via Supabase Dashboard
-- Bucket name: mini-drive-files

-- Storage policies (using storage.objects)
-- These are written for reference; apply via Supabase Dashboard or SQL

-- Allow authenticated users to upload to their own path
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'mini-drive-files',
  'mini-drive-files',
  false,
  3145728, -- 3MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 3145728,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- RLS for storage objects
CREATE POLICY "Users can upload to their own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'mini-drive-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can read their own files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'mini-drive-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete their own files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'mini-drive-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
