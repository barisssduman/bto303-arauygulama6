"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import {
  sanitizeFileName,
  validateFileType,
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
  generateStoragePath,
  getFileExtension,
} from "@/lib/utils";

export type FileActionState = {
  error?: string;
  success?: boolean;
  data?: { id: string; name: string; url?: string };
};

export async function uploadFileAction(formData: FormData): Promise<FileActionState> {
  const file = formData.get("file") as File;
  const folderId = formData.get("folderId") as string | null;

  if (!file || file.size === 0) {
    return { error: "Dosya seçilmedi veya dosya boş" };
  }

  // Size check
  if (file.size > MAX_FILE_SIZE) {
    return { error: `Dosya boyutu 3 MB sınırını aşıyor (${(file.size / 1024 / 1024).toFixed(1)} MB)` };
  }

  // Extension check
  const ext = getFileExtension(file.name).toLowerCase();
  const allowedExts = ["jpg", "jpeg", "png", "webp", "pdf"];
  if (!allowedExts.includes(ext)) {
    return { error: "Desteklenmeyen dosya uzantısı. Sadece JPG, PNG, WEBP ve PDF kabul edilir." };
  }

  // Magic bytes validation
  const typeCheck = await validateFileType(file);
  if (!typeCheck.valid) {
    return { error: typeCheck.error || "Dosya türü doğrulanamadı" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Check MIME type
  if (!ALLOWED_MIME_TYPES.includes(typeCheck.mimeType!)) {
    return { error: "Desteklenmeyen dosya türü" };
  }

  // Atomically reserve quota
  const { data: quotaOk, error: quotaError } = await supabase.rpc(
    "reserve_storage_quota",
    { p_user_id: user.id, p_file_size: file.size }
  );

  if (quotaError || !quotaOk) {
    return { error: "Depolama kotanız doldu (20 MB limit). Yer açmak için bazı dosyalarınızı silin." };
  }

  // Generate safe path
  const safeFileName = sanitizeFileName(file.name);
  const fileId = crypto.randomUUID();
  const storagePath = generateStoragePath(user.id, fileId, ext);

  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from("mini-drive-files")
    .upload(storagePath, file, {
      contentType: typeCheck.mimeType!,
      upsert: false,
    });

  if (uploadError) {
    // Rollback quota reservation
    await supabase.rpc("sync_storage_used", { p_user_id: user.id });
    return { error: "Dosya yüklenirken bir hata oluştu" };
  }

  // Create file record
  const { data: fileRecord, error: dbError } = await supabase
    .from("files")
    .insert({
      id: fileId,
      name: safeFileName,
      mime_type: typeCheck.mimeType!,
      size: file.size,
      owner_id: user.id,
      folder_id: folderId || null,
      storage_path: storagePath,
    })
    .select()
    .single();

  if (dbError) {
    // Rollback: delete from storage
    await supabase.storage.from("mini-drive-files").remove([storagePath]);
    await supabase.rpc("sync_storage_used", { p_user_id: user.id });
    return { error: "Dosya kaydedilirken bir hata oluştu" };
  }

  revalidatePath("/my-drive");
  revalidatePath("/dashboard");
  return { success: true, data: { id: fileRecord.id, name: fileRecord.name } };
}

export async function renameFileAction(
  fileId: string,
  newName: string
): Promise<FileActionState> {
  const name = newName.trim();
  if (!name) return { error: "Dosya adı boş olamaz" };
  if (name.length > 255) return { error: "Dosya adı çok uzun" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { error } = await supabase
    .from("files")
    .update({ name: sanitizeFileName(name) })
    .eq("id", fileId)
    .eq("owner_id", user.id)
    .is("deleted_at", null);

  if (error) return { error: "Dosya yeniden adlandırılırken hata oluştu" };

  revalidatePath("/my-drive");
  return { success: true };
}

export async function moveFileAction(
  fileId: string,
  targetFolderId: string | null
): Promise<FileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Verify file ownership
  const { data: file } = await supabase
    .from("files")
    .select("id, owner_id")
    .eq("id", fileId)
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .single();

  if (!file) return { error: "Dosya bulunamadı veya yetki yok" };

  const { error } = await supabase
    .from("files")
    .update({ folder_id: targetFolderId })
    .eq("id", fileId)
    .eq("owner_id", user.id);

  if (error) return { error: "Dosya taşınırken hata oluştu" };

  revalidatePath("/my-drive");
  return { success: true };
}

export async function trashFileAction(fileId: string): Promise<FileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { error } = await supabase
    .from("files")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", fileId)
    .eq("owner_id", user.id);

  if (error) return { error: "Dosya çöp kutusuna gönderilemedi" };

  revalidatePath("/my-drive");
  revalidatePath("/trash");
  return { success: true };
}

export async function restoreFileAction(fileId: string): Promise<FileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { error } = await supabase
    .from("files")
    .update({ deleted_at: null })
    .eq("id", fileId)
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null);

  if (error) return { error: "Dosya geri yüklenirken hata oluştu" };

  revalidatePath("/trash");
  revalidatePath("/my-drive");
  return { success: true };
}

export async function permanentlyDeleteFileAction(fileId: string): Promise<FileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Get file storage path
  const { data: file } = await supabase
    .from("files")
    .select("storage_path, size")
    .eq("id", fileId)
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null)
    .single();

  if (!file) return { error: "Dosya bulunamadı veya yetki yok" };

  // Delete from storage first
  const { error: storageError } = await supabase.storage
    .from("mini-drive-files")
    .remove([file.storage_path]);

  // Even if storage deletion fails, delete the DB record and sync
  const { error: dbError } = await supabase
    .from("files")
    .delete()
    .eq("id", fileId)
    .eq("owner_id", user.id);

  if (dbError) return { error: "Dosya kalıcı olarak silinirken hata oluştu" };

  if (storageError) {
    console.error("Storage delete failed for path:", file.storage_path, storageError);
  }

  // Sync storage
  await supabase.rpc("sync_storage_used", { p_user_id: user.id });

  revalidatePath("/trash");
  return { success: true };
}

export async function emptyTrashAction(): Promise<FileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Get all trashed files
  const { data: trashedFiles } = await supabase
    .from("files")
    .select("storage_path")
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null);

  // Delete from storage
  if (trashedFiles && trashedFiles.length > 0) {
    const paths = trashedFiles.map((f) => f.storage_path);
    await supabase.storage.from("mini-drive-files").remove(paths);
  }

  // Delete file records
  await supabase
    .from("files")
    .delete()
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null);

  // Delete folder records
  await supabase
    .from("folders")
    .delete()
    .eq("owner_id", user.id)
    .not("deleted_at", "is", null);

  // Sync storage
  await supabase.rpc("sync_storage_used", { p_user_id: user.id });

  revalidatePath("/trash");
  return { success: true };
}

export async function toggleFileStarAction(
  fileId: string,
  isStarred: boolean
): Promise<FileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  if (isStarred) {
    await supabase
      .from("stars")
      .delete()
      .eq("user_id", user.id)
      .eq("item_type", "file")
      .eq("item_id", fileId);
  } else {
    await supabase.from("stars").upsert({
      user_id: user.id,
      item_type: "file",
      item_id: fileId,
    });
  }

  revalidatePath("/starred");
  revalidatePath("/my-drive");
  return { success: true };
}

export async function getFileDownloadUrlAction(fileId: string): Promise<{
  url?: string;
  error?: string;
  fileName?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Verify permission server-side
  const { data: hasPermission } = await supabase.rpc("check_file_permission", {
    p_user_id: user.id,
    p_file_id: fileId,
    p_min_permission: "viewer",
  });

  if (!hasPermission) return { error: "Bu dosyaya erişim yetkiniz yok" };

  // Get file info
  const { data: file } = await supabase
    .from("files")
    .select("storage_path, name")
    .eq("id", fileId)
    .is("deleted_at", null)
    .single();

  if (!file) return { error: "Dosya bulunamadı" };

  // Generate short-lived signed URL (5 minutes)
  const { data: signedUrl, error } = await supabase.storage
    .from("mini-drive-files")
    .createSignedUrl(file.storage_path, 300);

  if (error || !signedUrl) return { error: "İndirme bağlantısı oluşturulamadı" };

  // Update recent files
  await supabase.from("recent_files").upsert({
    user_id: user.id,
    file_id: fileId,
    accessed_at: new Date().toISOString(),
  });

  return { url: signedUrl.signedUrl, fileName: file.name };
}

export async function getFilePreviewUrlAction(fileId: string): Promise<{
  url?: string;
  error?: string;
  mimeType?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Verify permission
  const { data: hasPermission } = await supabase.rpc("check_file_permission", {
    p_user_id: user.id,
    p_file_id: fileId,
    p_min_permission: "viewer",
  });

  if (!hasPermission) return { error: "Bu dosyaya erişim yetkiniz yok" };

  const { data: file } = await supabase
    .from("files")
    .select("storage_path, mime_type, name")
    .eq("id", fileId)
    .is("deleted_at", null)
    .single();

  if (!file) return { error: "Dosya bulunamadı" };

  // 15 minute signed URL for preview
  const { data: signedUrl, error } = await supabase.storage
    .from("mini-drive-files")
    .createSignedUrl(file.storage_path, 900);

  if (error || !signedUrl) return { error: "Önizleme bağlantısı oluşturulamadı" };

  // Update recent
  await supabase.from("recent_files").upsert({
    user_id: user.id,
    file_id: fileId,
    accessed_at: new Date().toISOString(),
  });

  return { url: signedUrl.signedUrl, mimeType: file.mime_type };
}
