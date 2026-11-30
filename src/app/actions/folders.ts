"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type FolderActionState = {
  error?: string;
  success?: boolean;
  data?: { id: string; name: string };
};

const folderNameSchema = z
  .string()
  .min(1, "Klasör adı boş olamaz")
  .max(100, "Klasör adı 100 karakteri geçemez")
  .regex(/^[^<>:"/\\|?*\x00-\x1f]+$/, "Geçersiz karakterler içeriyor");

export async function createFolderAction(
  prevState: FolderActionState,
  formData: FormData
): Promise<FolderActionState> {
  const name = formData.get("name") as string;
  const parentId = formData.get("parentId") as string | null;

  const parsed = folderNameSchema.safeParse(name?.trim());
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Check for duplicate name
  let dupQuery = supabase
    .from("folders")
    .select("id")
    .eq("owner_id", user.id)
    .eq("name", parsed.data)
    .is("deleted_at", null);

  if (parentId) {
    dupQuery = dupQuery.eq("parent_id", parentId);
  } else {
    dupQuery = dupQuery.is("parent_id", null);
  }

  const { data: existing } = await dupQuery.single();
  if (existing) {
    return { error: "Bu konumda aynı isimli bir klasör zaten mevcut" };
  }

  const { data, error } = await supabase
    .from("folders")
    .insert({
      name: parsed.data,
      owner_id: user.id,
      parent_id: parentId || null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return { error: "Bu konumda aynı isimli bir klasör zaten mevcut" };
    }
    return { error: "Klasör oluşturulurken bir hata oluştu" };
  }

  revalidatePath("/my-drive");
  revalidatePath("/dashboard");
  return { success: true, data: { id: data.id, name: data.name } };
}

export async function renameFolderAction(
  prevState: FolderActionState,
  formData: FormData
): Promise<FolderActionState> {
  const folderId = formData.get("folderId") as string;
  const name = formData.get("name") as string;

  const parsed = folderNameSchema.safeParse(name?.trim());
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Verify ownership
  const { data: folder } = await supabase
    .from("folders")
    .select("id, parent_id, owner_id")
    .eq("id", folderId)
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .single();

  if (!folder) return { error: "Klasör bulunamadı veya yetki yok" };

  // Check for duplicate
  let dupQuery = supabase
    .from("folders")
    .select("id")
    .eq("owner_id", user.id)
    .eq("name", parsed.data)
    .is("deleted_at", null)
    .neq("id", folderId);

  if (folder.parent_id) {
    dupQuery = dupQuery.eq("parent_id", folder.parent_id);
  } else {
    dupQuery = dupQuery.is("parent_id", null);
  }

  const { data: existing } = await dupQuery.single();
  if (existing) {
    return { error: "Bu konumda aynı isimli bir klasör zaten mevcut" };
  }

  const { error } = await supabase
    .from("folders")
    .update({ name: parsed.data })
    .eq("id", folderId)
    .eq("owner_id", user.id);

  if (error) return { error: "Klasör yeniden adlandırılırken hata oluştu" };

  revalidatePath("/my-drive");
  revalidatePath(`/my-drive/${folderId}`);
  return { success: true };
}

export async function moveFolderAction(
  prevState: FolderActionState,
  formData: FormData
): Promise<FolderActionState> {
  const folderId = formData.get("folderId") as string;
  const targetParentId = formData.get("targetParentId") as string | null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Verify ownership
  const { data: folder } = await supabase
    .from("folders")
    .select("id, name, parent_id, owner_id")
    .eq("id", folderId)
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .single();

  if (!folder) return { error: "Klasör bulunamadı veya yetki yok" };

  // Can't move to same location
  const currentParent = folder.parent_id || null;
  const newParent = targetParentId || null;
  if (currentParent === newParent) {
    return { error: "Klasör zaten bu konumda" };
  }

  // Check for cycle
  if (targetParentId) {
    const { data: wouldCycle } = await supabase.rpc("would_create_cycle", {
      p_folder_id: folderId,
      p_new_parent_id: targetParentId,
    });

    if (wouldCycle) {
      return {
        error: "Bir klasörü kendi alt klasörüne taşıyamazsınız",
      };
    }
  }

  const { error } = await supabase
    .from("folders")
    .update({ parent_id: targetParentId || null })
    .eq("id", folderId)
    .eq("owner_id", user.id);

  if (error) return { error: "Klasör taşınırken hata oluştu" };

  revalidatePath("/my-drive");
  return { success: true };
}

export async function trashFolderAction(folderId: string): Promise<FolderActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { error } = await supabase.rpc("soft_delete_folder_cascade", {
    p_folder_id: folderId,
    p_user_id: user.id,
  });

  if (error) return { error: "Klasör çöp kutusuna gönderilemedi" };

  revalidatePath("/my-drive");
  revalidatePath("/trash");
  return { success: true };
}

export async function restoreFolderAction(folderId: string): Promise<FolderActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { error } = await supabase.rpc("restore_folder_cascade", {
    p_folder_id: folderId,
    p_user_id: user.id,
  });

  if (error) return { error: "Klasör geri yüklenirken hata oluştu" };

  revalidatePath("/trash");
  revalidatePath("/my-drive");
  return { success: true };
}

export async function permanentlyDeleteFolderAction(folderId: string): Promise<FolderActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Get storage paths before deletion
  const { data: paths, error } = await supabase.rpc("permanently_delete_folder", {
    p_folder_id: folderId,
    p_user_id: user.id,
  });

  if (error) return { error: "Klasör kalıcı olarak silinirken hata oluştu" };

  // Delete from storage
  if (paths && paths.length > 0) {
    const storagePaths = paths.map((p: { storage_path: string }) => p.storage_path);
    await supabase.storage.from("mini-drive-files").remove(storagePaths);
  }

  // Sync storage
  await supabase.rpc("sync_storage_used", { p_user_id: user.id });

  revalidatePath("/trash");
  return { success: true };
}

export async function toggleFolderStarAction(folderId: string, isStarred: boolean): Promise<FolderActionState> {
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
      .eq("item_type", "folder")
      .eq("item_id", folderId);
  } else {
    await supabase.from("stars").upsert({
      user_id: user.id,
      item_type: "folder",
      item_id: folderId,
    });
  }

  revalidatePath("/starred");
  revalidatePath("/my-drive");
  return { success: true };
}
