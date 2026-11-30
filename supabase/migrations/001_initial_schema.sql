-- ============================================================
-- MINI DRIVE - Initial Schema Migration
-- ============================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- PROFILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  storage_used BIGINT NOT NULL DEFAULT 0,
  storage_quota BIGINT NOT NULL DEFAULT 20971520, -- 20 MB in bytes
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FOLDERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.folders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT folders_name_not_empty CHECK (char_length(name) > 0),
  CONSTRAINT folders_name_max_length CHECK (char_length(name) <= 100)
);

-- Prevent duplicate folder names in same parent (for non-deleted)
CREATE UNIQUE INDEX IF NOT EXISTS folders_unique_name_in_parent
  ON public.folders (owner_id, parent_id, name)
  WHERE deleted_at IS NULL AND parent_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS folders_unique_name_in_root
  ON public.folders (owner_id, name)
  WHERE deleted_at IS NULL AND parent_id IS NULL;

-- ============================================================
-- FILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size BIGINT NOT NULL DEFAULT 0,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  folder_id UUID REFERENCES public.folders(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT files_name_not_empty CHECK (char_length(name) > 0),
  CONSTRAINT files_size_positive CHECK (size >= 0),
  CONSTRAINT files_size_max CHECK (size <= 3145728) -- 3 MB in bytes
);

-- ============================================================
-- SHARES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.shares (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_type TEXT NOT NULL CHECK (item_type IN ('file', 'folder')),
  item_id UUID NOT NULL,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_with UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission TEXT NOT NULL CHECK (permission IN ('viewer', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT shares_no_self_share CHECK (owner_id != shared_with),
  UNIQUE (item_type, item_id, shared_with)
);

-- ============================================================
-- STARS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.stars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('file', 'folder')),
  item_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, item_type, item_id)
);

-- ============================================================
-- RECENT FILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.recent_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_id UUID NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
  accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, file_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_folders_owner_id ON public.folders(owner_id);
CREATE INDEX IF NOT EXISTS idx_folders_parent_id ON public.folders(parent_id);
CREATE INDEX IF NOT EXISTS idx_folders_deleted_at ON public.folders(deleted_at);
CREATE INDEX IF NOT EXISTS idx_files_owner_id ON public.files(owner_id);
CREATE INDEX IF NOT EXISTS idx_files_folder_id ON public.files(folder_id);
CREATE INDEX IF NOT EXISTS idx_files_deleted_at ON public.files(deleted_at);
CREATE INDEX IF NOT EXISTS idx_shares_shared_with ON public.shares(shared_with);
CREATE INDEX IF NOT EXISTS idx_shares_item ON public.shares(item_type, item_id);
CREATE INDEX IF NOT EXISTS idx_stars_user_id ON public.stars(user_id);
CREATE INDEX IF NOT EXISTS idx_recent_files_user_id ON public.recent_files(user_id);
CREATE INDEX IF NOT EXISTS idx_recent_files_accessed ON public.recent_files(accessed_at DESC);

-- Full text search indexes
CREATE INDEX IF NOT EXISTS idx_files_name_trgm ON public.files USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_folders_name_trgm ON public.folders USING GIN (name gin_trgm_ops);

-- ============================================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_folders_updated_at
  BEFORE UPDATE ON public.folders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_files_updated_at
  BEFORE UPDATE ON public.files
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_shares_updated_at
  BEFORE UPDATE ON public.shares
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- STORAGE USAGE FUNCTIONS (Atomic, safe)
-- ============================================================

-- Calculate actual storage used from files table
CREATE OR REPLACE FUNCTION public.calculate_storage_used(p_user_id UUID)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  total_size BIGINT;
BEGIN
  SELECT COALESCE(SUM(size), 0)
  INTO total_size
  FROM public.files
  WHERE owner_id = p_user_id AND deleted_at IS NULL;
  RETURN total_size;
END;
$$;

-- Atomically reserve quota before upload
CREATE OR REPLACE FUNCTION public.reserve_storage_quota(
  p_user_id UUID,
  p_file_size BIGINT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_used BIGINT;
  quota BIGINT;
BEGIN
  -- Lock the profile row for update to prevent race conditions
  SELECT storage_used, storage_quota
  INTO current_used, quota
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF (current_used + p_file_size) > quota THEN
    RETURN FALSE;
  END IF;

  UPDATE public.profiles
  SET storage_used = storage_used + p_file_size
  WHERE id = p_user_id;

  RETURN TRUE;
END;
$$;

-- Sync storage_used from actual files
CREATE OR REPLACE FUNCTION public.sync_storage_used(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET storage_used = public.calculate_storage_used(p_user_id)
  WHERE id = p_user_id;
END;
$$;

-- ============================================================
-- PERMISSION CHECK FUNCTION (safe, recursive-free)
-- ============================================================

-- Check if a user has at minimum a given permission on a file
CREATE OR REPLACE FUNCTION public.check_file_permission(
  p_user_id UUID,
  p_file_id UUID,
  p_min_permission TEXT -- 'viewer' | 'editor' | 'owner'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID;
  v_folder_id UUID;
  v_share_permission TEXT;
  v_folder_share_permission TEXT;
BEGIN
  -- Get file owner and folder
  SELECT owner_id, folder_id INTO v_owner_id, v_folder_id
  FROM public.files
  WHERE id = p_file_id AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Owner has all permissions
  IF v_owner_id = p_user_id THEN
    RETURN TRUE;
  END IF;

  -- If only owner can do this action, deny
  IF p_min_permission = 'owner' THEN
    RETURN FALSE;
  END IF;

  -- Check direct file share
  SELECT permission INTO v_share_permission
  FROM public.shares
  WHERE item_type = 'file' AND item_id = p_file_id AND shared_with = p_user_id;

  -- Check folder share (if file is in a folder)
  IF v_folder_id IS NOT NULL THEN
    SELECT permission INTO v_folder_share_permission
    FROM public.shares
    WHERE item_type = 'folder' AND item_id = v_folder_id AND shared_with = p_user_id;
  END IF;

  -- Determine effective permission (best of direct or folder)
  DECLARE
    v_effective TEXT;
  BEGIN
    IF v_share_permission = 'editor' OR v_folder_share_permission = 'editor' THEN
      v_effective := 'editor';
    ELSIF v_share_permission = 'viewer' OR v_folder_share_permission = 'viewer' THEN
      v_effective := 'viewer';
    ELSE
      RETURN FALSE;
    END IF;

    IF p_min_permission = 'viewer' THEN
      RETURN TRUE;
    ELSIF p_min_permission = 'editor' THEN
      RETURN v_effective = 'editor';
    END IF;
  END;

  RETURN FALSE;
END;
$$;

-- ============================================================
-- GET FOLDER ANCESTORS (for breadcrumb and cycle detection)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_folder_ancestors(p_folder_id UUID)
RETURNS TABLE(id UUID, name TEXT, parent_id UUID, depth INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH RECURSIVE ancestors AS (
    SELECT f.id, f.name, f.parent_id, 0 as depth
    FROM public.folders f
    WHERE f.id = p_folder_id
    UNION ALL
    SELECT f.id, f.name, f.parent_id, a.depth + 1
    FROM public.folders f
    INNER JOIN ancestors a ON f.id = a.parent_id
    WHERE a.depth < 20 -- safety limit
  )
  SELECT * FROM ancestors ORDER BY depth DESC;
END;
$$;

-- Check if moving a folder would create a cycle
CREATE OR REPLACE FUNCTION public.would_create_cycle(
  p_folder_id UUID,
  p_new_parent_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Can't move into itself
  IF p_folder_id = p_new_parent_id THEN
    RETURN TRUE;
  END IF;

  -- Check if new_parent is a descendant of folder
  RETURN EXISTS (
    WITH RECURSIVE descendants AS (
      SELECT id FROM public.folders WHERE id = p_folder_id
      UNION ALL
      SELECT f.id FROM public.folders f
      INNER JOIN descendants d ON f.parent_id = d.id
      WHERE f.deleted_at IS NULL
    )
    SELECT 1 FROM descendants WHERE id = p_new_parent_id
  );
END;
$$;

-- ============================================================
-- SOFT DELETE CASCADE (folder -> sub-folders -> files)
-- ============================================================
CREATE OR REPLACE FUNCTION public.soft_delete_folder_cascade(
  p_folder_id UUID,
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
BEGIN
  -- Verify ownership
  IF NOT EXISTS (
    SELECT 1 FROM public.folders
    WHERE id = p_folder_id AND owner_id = p_user_id AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Folder not found or permission denied';
  END IF;

  -- Mark all descendant folders as deleted
  WITH RECURSIVE folder_tree AS (
    SELECT id FROM public.folders WHERE id = p_folder_id
    UNION ALL
    SELECT f.id FROM public.folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
    WHERE f.deleted_at IS NULL
  )
  UPDATE public.folders
  SET deleted_at = v_now
  WHERE id IN (SELECT id FROM folder_tree) AND deleted_at IS NULL;

  -- Mark all files in those folders as deleted
  WITH RECURSIVE folder_tree AS (
    SELECT id FROM public.folders WHERE id = p_folder_id
    UNION ALL
    SELECT f.id FROM public.folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
  )
  UPDATE public.files
  SET deleted_at = v_now
  WHERE folder_id IN (SELECT id FROM folder_tree) AND deleted_at IS NULL;
END;
$$;

-- ============================================================
-- RESTORE FOLDER CASCADE
-- ============================================================
CREATE OR REPLACE FUNCTION public.restore_folder_cascade(
  p_folder_id UUID,
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted_at TIMESTAMPTZ;
BEGIN
  -- Get the deletion timestamp of target folder
  SELECT deleted_at INTO v_deleted_at
  FROM public.folders
  WHERE id = p_folder_id AND owner_id = p_user_id AND deleted_at IS NOT NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Folder not found in trash or permission denied';
  END IF;

  -- Check if parent exists and is not deleted
  UPDATE public.folders
  SET deleted_at = NULL
  WHERE id = p_folder_id;

  -- Restore children deleted at the same time (cascade restore)
  WITH RECURSIVE folder_tree AS (
    SELECT id FROM public.folders WHERE id = p_folder_id
    UNION ALL
    SELECT f.id FROM public.folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
    WHERE f.deleted_at IS NOT NULL
  )
  UPDATE public.folders
  SET deleted_at = NULL
  WHERE id IN (SELECT id FROM folder_tree) AND deleted_at IS NOT NULL;

  -- Restore files
  WITH RECURSIVE folder_tree AS (
    SELECT id FROM public.folders WHERE id = p_folder_id
    UNION ALL
    SELECT f.id FROM public.folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
  )
  UPDATE public.files
  SET deleted_at = NULL
  WHERE folder_id IN (SELECT id FROM folder_tree) AND deleted_at IS NOT NULL;

  -- Sync storage
  PERFORM public.sync_storage_used(p_user_id);
END;
$$;

-- ============================================================
-- PERMANENT DELETE FOLDER (returns storage_paths to delete from Storage)
-- ============================================================
CREATE OR REPLACE FUNCTION public.permanently_delete_folder(
  p_folder_id UUID,
  p_user_id UUID
)
RETURNS TABLE(storage_path TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verify folder is in trash and owned by user
  IF NOT EXISTS (
    SELECT 1 FROM public.folders
    WHERE id = p_folder_id AND owner_id = p_user_id AND deleted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Folder not found in trash or permission denied';
  END IF;

  -- Collect all storage paths to delete
  RETURN QUERY
  WITH RECURSIVE folder_tree AS (
    SELECT id FROM public.folders WHERE id = p_folder_id
    UNION ALL
    SELECT f.id FROM public.folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
  )
  SELECT fi.storage_path FROM public.files fi
  WHERE fi.folder_id IN (SELECT id FROM folder_tree);

  -- Also get files in root (no folder) that are in the folder tree
  -- Delete file records
  WITH RECURSIVE folder_tree AS (
    SELECT id FROM public.folders WHERE id = p_folder_id
    UNION ALL
    SELECT f.id FROM public.folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
  )
  DELETE FROM public.files
  WHERE folder_id IN (SELECT id FROM folder_tree);

  -- Delete folders
  WITH RECURSIVE folder_tree AS (
    SELECT id FROM public.folders WHERE id = p_folder_id
    UNION ALL
    SELECT f.id FROM public.folders f
    INNER JOIN folder_tree ft ON f.parent_id = ft.id
  )
  DELETE FROM public.folders
  WHERE id IN (SELECT id FROM folder_tree);

  -- Sync storage
  PERFORM public.sync_storage_used(p_user_id);
END;
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recent_files ENABLE ROW LEVEL SECURITY;

-- PROFILES policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- FOLDERS policies
CREATE POLICY "Users can view their own folders"
  ON public.folders FOR SELECT
  USING (
    owner_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.shares
      WHERE item_type = 'folder' AND item_id = folders.id
      AND shared_with = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own folders"
  ON public.folders FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can update their own folders"
  ON public.folders FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "Users can delete their own folders"
  ON public.folders FOR DELETE
  USING (owner_id = auth.uid());

-- FILES policies
CREATE POLICY "Users can view their own files or shared files"
  ON public.files FOR SELECT
  USING (
    owner_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.shares
      WHERE item_type = 'file' AND item_id = files.id
      AND shared_with = auth.uid()
    )
    OR (
      folder_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.shares
        WHERE item_type = 'folder' AND item_id = files.folder_id
        AND shared_with = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert their own files"
  ON public.files FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can update their own files"
  ON public.files FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "Users can delete their own files"
  ON public.files FOR DELETE
  USING (owner_id = auth.uid());

-- SHARES policies
CREATE POLICY "Owners can manage their shares"
  ON public.shares FOR ALL
  USING (owner_id = auth.uid());

CREATE POLICY "Shared users can view their shares"
  ON public.shares FOR SELECT
  USING (shared_with = auth.uid());

-- STARS policies
CREATE POLICY "Users manage their own stars"
  ON public.stars FOR ALL
  USING (user_id = auth.uid());

-- RECENT FILES policies
CREATE POLICY "Users manage their own recent files"
  ON public.recent_files FOR ALL
  USING (user_id = auth.uid());

-- ============================================================
-- GRANT PERMISSIONS
-- ============================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.folders TO authenticated;
GRANT ALL ON public.files TO authenticated;
GRANT ALL ON public.shares TO authenticated;
GRANT ALL ON public.stars TO authenticated;
GRANT ALL ON public.recent_files TO authenticated;

GRANT EXECUTE ON FUNCTION public.calculate_storage_used TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_storage_quota TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_storage_used TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_file_permission TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_folder_ancestors TO authenticated;
GRANT EXECUTE ON FUNCTION public.would_create_cycle TO authenticated;
GRANT EXECUTE ON FUNCTION public.soft_delete_folder_cascade TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_folder_cascade TO authenticated;
GRANT EXECUTE ON FUNCTION public.permanently_delete_folder TO authenticated;
