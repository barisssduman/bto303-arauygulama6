// src/app/(protected)/my-drive/page.tsx
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { DriveBrowser } from "@/components/drive/drive-browser";

export default async function MyDrivePage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  let foldersQuery = supabase
    .from("folders")
    .select("*")
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .order("name", { ascending: true });

  let filesQuery = supabase
    .from("files")
    .select("*")
    .eq("owner_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (search && search.trim()) {
    const q = search.trim();
    foldersQuery = foldersQuery.ilike("name", `%${q}%`);
    filesQuery = filesQuery.ilike("name", `%${q}%`);
  } else {
    foldersQuery = foldersQuery.is("parent_id", null);
    filesQuery = filesQuery.is("folder_id", null);
  }

  const [foldersRes, filesRes, starsRes] = await Promise.all([
    foldersQuery,
    filesQuery,
    supabase.from("stars").select("item_type, item_id").eq("user_id", user.id),
  ]);

  const starredFolderIds = (starsRes.data ?? [])
    .filter((s) => s.item_type === "folder")
    .map((s) => s.item_id);

  const starredFileIds = (starsRes.data ?? [])
    .filter((s) => s.item_type === "file")
    .map((s) => s.item_id);

  return (
    <>
      <Topbar title="Dosyalarım" />
      <DriveBrowser
        folders={foldersRes.data ?? []}
        files={filesRes.data ?? []}
        starredFolderIds={starredFolderIds}
        starredFileIds={starredFileIds}
        searchQuery={search}
        emptyMessage={
          search
            ? `"${search}" için sonuç bulunamadı.`
            : "Henüz dosya veya klasör yok. 'Yeni' butonuna tıklayarak oluşturun."
        }
      />
    </>
  );
}
