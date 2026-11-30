// src/app/(protected)/trash/page.tsx
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { TrashBrowser } from "@/components/drive/trash-browser";

export default async function TrashPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [foldersRes, filesRes] = await Promise.all([
    supabase
      .from("folders")
      .select("*")
      .eq("owner_id", user.id)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("files")
      .select("*")
      .eq("owner_id", user.id)
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
  ]);

  return (
    <>
      <Topbar title="Çöp Kutusu" />
      <TrashBrowser
        folders={foldersRes.data ?? []}
        files={filesRes.data ?? []}
      />
    </>
  );
}
