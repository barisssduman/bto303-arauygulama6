"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ShareActionState = {
  error?: string;
  success?: boolean;
};

export async function shareItemAction(
  itemType: "file" | "folder",
  itemId: string,
  email: string,
  permission: "viewer" | "editor"
): Promise<ShareActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  // Find the user to share with
  const { data: targetProfile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("email", email.toLowerCase().trim())
    .single();

  if (profileError || !targetProfile) {
    return { error: "Bu e-posta adresiyle kayıtlı kullanıcı bulunamadı" };
  }

  if (targetProfile.id === user.id) {
    return { error: "Kendi öğenizi kendinizle paylaşamazsınız" };
  }

  // Verify ownership
  if (itemType === "file") {
    const { data: file } = await supabase
      .from("files")
      .select("id")
      .eq("id", itemId)
      .eq("owner_id", user.id)
      .is("deleted_at", null)
      .single();
    if (!file) return { error: "Dosya bulunamadı veya yetki yok" };
  } else {
    const { data: folder } = await supabase
      .from("folders")
      .select("id")
      .eq("id", itemId)
      .eq("owner_id", user.id)
      .is("deleted_at", null)
      .single();
    if (!folder) return { error: "Klasör bulunamadı veya yetki yok" };
  }

  // Create or update share
  const { error } = await supabase.from("shares").upsert({
    item_type: itemType,
    item_id: itemId,
    owner_id: user.id,
    shared_with: targetProfile.id,
    permission,
  });

  if (error) return { error: "Paylaşım oluşturulurken hata oluştu" };

  revalidatePath("/shared");
  return { success: true };
}

export async function updateSharePermissionAction(
  shareId: string,
  permission: "viewer" | "editor"
): Promise<ShareActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { error } = await supabase
    .from("shares")
    .update({ permission })
    .eq("id", shareId)
    .eq("owner_id", user.id);

  if (error) return { error: "İzin güncellenirken hata oluştu" };

  revalidatePath("/shared");
  return { success: true };
}

export async function removeShareAction(shareId: string): Promise<ShareActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { error } = await supabase
    .from("shares")
    .delete()
    .eq("id", shareId)
    .eq("owner_id", user.id);

  if (error) return { error: "Paylaşım kaldırılırken hata oluştu" };

  revalidatePath("/shared");
  return { success: true };
}

export async function getItemSharesAction(
  itemType: "file" | "folder",
  itemId: string
): Promise<{
  shares?: Array<{
    id: string;
    shared_with: string;
    permission: "viewer" | "editor";
    sharedWithEmail: string;
    sharedWithName: string;
  }>;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Oturum bulunamadı" };

  const { data: shares, error } = await supabase
    .from("shares")
    .select("id, shared_with, permission")
    .eq("item_type", itemType)
    .eq("item_id", itemId)
    .eq("owner_id", user.id);

  if (error) return { error: "Paylaşımlar yüklenirken hata oluştu" };

  if (!shares || shares.length === 0) return { shares: [] };

  // Get profiles for shared users
  const sharedWithIds = shares.map((s) => s.shared_with);
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email, full_name")
    .in("id", sharedWithIds);

  const profileMap = new Map(profiles?.map((p) => [p.id, p]) || []);

  return {
    shares: shares.map((s) => {
      const profile = profileMap.get(s.shared_with);
      return {
        id: s.id,
        shared_with: s.shared_with,
        permission: s.permission,
        sharedWithEmail: profile?.email || "",
        sharedWithName: profile?.full_name || "",
      };
    }),
  };
}
