// src/app/(protected)/my-drive/[folderId]/page.tsx
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { DriveBrowser } from "@/components/drive/drive-browser";

export default async function FolderPage({
  params,
}: {
  params: Promise<{ folderId: string }>;
}) {
  const { folderId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Verify folder access
  const { data: currentFolder } = await supabase
    .from("folders")
    .select("*")
    .eq("id", folderId)
    .is("deleted_at", null)
    .single();

  if (!currentFolder) {
    notFound();
  }

  const [ancestorsRes, foldersRes, filesRes, starsRes] = await Promise.all([
    supabase.rpc("get_folder_ancestors", { p_folder_id: folderId }),
    supabase
      .from("folders")
      .select("*")
      .eq("parent_id", folderId)
      .is("deleted_at", null)
      .order("name", { ascending: true }),
    supabase
      .from("files")
      .select("*")
      .eq("folder_id", folderId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase.from("stars").select("item_type, item_id").eq("user_id", user.id),
  ]);

  const breadcrumbs = (ancestorsRes.data ?? []).map((a: { id: string; name: string }) => ({
    id: a.id,
    name: a.name,
  }));

  const starredFolderIds = (starsRes.data ?? [])
    .filter((s) => s.item_type === "folder")
    .map((s) => s.item_id);

  const starredFileIds = (starsRes.data ?? [])
    .filter((s) => s.item_type === "file")
    .map((s) => s.item_id);

  return (
    <>
      <Topbar title={currentFolder.name} currentFolderId={folderId} />
      <DriveBrowser
        folders={foldersRes.data ?? []}
        files={filesRes.data ?? []}
        starredFolderIds={starredFolderIds}
        starredFileIds={starredFileIds}
        breadcrumbs={breadcrumbs}
      />
    </>
  );
}
