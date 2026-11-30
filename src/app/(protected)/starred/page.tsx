// src/app/(protected)/starred/page.tsx
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { FolderCard } from "@/components/drive/folder-card";
import { FileCard } from "@/components/drive/file-card";
import { Star } from "lucide-react";
import type { FileRecord, Folder } from "@/types/database";

export default async function StarredPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: stars } = await supabase
    .from("stars")
    .select("item_type, item_id")
    .eq("user_id", user.id);

  const folderIds = (stars ?? []).filter((s) => s.item_type === "folder").map((s) => s.item_id);
  const fileIds = (stars ?? []).filter((s) => s.item_type === "file").map((s) => s.item_id);

  const [foldersRes, filesRes] = await Promise.all([
    folderIds.length > 0
      ? supabase.from("folders").select("*").in("id", folderIds).is("deleted_at", null)
      : Promise.resolve({ data: [] as Folder[] }),
    fileIds.length > 0
      ? supabase.from("files").select("*").in("id", fileIds).is("deleted_at", null)
      : Promise.resolve({ data: [] as FileRecord[] }),
  ]);

  const folders = foldersRes.data ?? [];
  const files = filesRes.data ?? [];

  return (
    <>
      <Topbar title="Yıldızlılar" />
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900">Yıldızlılar</h1>
          <p className="text-sm text-gray-500 mt-1">
            Hızlı erişim için yıldızladığınız dosya ve klasörler.
          </p>
        </div>

        {folders.length === 0 && files.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto mb-3">
              <Star className="h-7 w-7 text-amber-400" />
            </div>
            <p className="text-sm text-gray-500">Henüz yıldızlı öğe yok.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {folders.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Klasörler ({folders.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {folders.map((folder) => (
                    <FolderCard key={folder.id} folder={folder} viewMode="grid" isStarred />
                  ))}
                </div>
              </section>
            )}

            {files.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Dosyalar ({files.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {files.map((file) => (
                    <FileCard key={file.id} file={file} viewMode="grid" isStarred />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
