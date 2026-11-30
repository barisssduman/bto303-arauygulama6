// src/app/(protected)/shared/page.tsx
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { Folder, Share2, Shield } from "lucide-react";
import { FileCard } from "@/components/drive/file-card";
import { formatDateShort } from "@/lib/utils";
import type { FileRecord, Folder as FolderType } from "@/types/database";

export default async function SharedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: shares } = await supabase
    .from("shares")
    .select("*")
    .eq("shared_with", user.id)
    .order("created_at", { ascending: false });

  const fileIds = (shares ?? [])
    .filter((s) => s.item_type === "file")
    .map((s) => s.item_id);
  const folderIds = (shares ?? [])
    .filter((s) => s.item_type === "folder")
    .map((s) => s.item_id);
  const ownerIds = [...new Set((shares ?? []).map((s) => s.owner_id))];

  const [filesRes, foldersRes, ownersRes] = await Promise.all([
    fileIds.length > 0
      ? supabase.from("files").select("*").in("id", fileIds).is("deleted_at", null)
      : Promise.resolve({ data: [] as FileRecord[] }),
    folderIds.length > 0
      ? supabase.from("folders").select("*").in("id", folderIds).is("deleted_at", null)
      : Promise.resolve({ data: [] as FolderType[] }),
    ownerIds.length > 0
      ? supabase.from("profiles").select("id, full_name, email").in("id", ownerIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string; email: string }[] }),
  ]);

  const ownerMap = new Map((ownersRes.data ?? []).map((o) => [o.id, o]));
  const shareMap = new Map((shares ?? []).map((s) => [`${s.item_type}:${s.item_id}`, s]));

  const sharedFolders = foldersRes.data ?? [];
  const sharedFiles = filesRes.data ?? [];

  return (
    <>
      <Topbar title="Benimle Paylaşılanlar" />
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900">Benimle Paylaşılanlar</h1>
          <p className="text-sm text-gray-500 mt-1">
            Diğer kullanıcıların sizinle paylaştığı dosya ve klasörler.
          </p>
        </div>

        {sharedFolders.length === 0 && sharedFiles.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-3">
              <Share2 className="h-7 w-7 text-blue-400" />
            </div>
            <p className="text-sm text-gray-500">
              Henüz sizinle paylaşılan bir dosya veya klasör yok.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {sharedFolders.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Paylaşılan Klasörler ({sharedFolders.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {sharedFolders.map((folder) => {
                    const share = shareMap.get(`folder:${folder.id}`);
                    const owner = ownerMap.get(folder.owner_id);
                    return (
                      <Link
                        key={folder.id}
                        href={`/shared/${folder.id}`}
                        className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md hover:border-blue-200 transition-all block"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                            <Folder className="h-5 w-5 text-amber-500" />
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                            <Shield className="h-3 w-3" />
                            {share?.permission === "editor" ? "Düzenleyici" : "Görüntüleyici"}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {folder.name}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Paylaşan: {owner?.full_name || owner?.email || "Kullanıcı"}
                        </p>
                        {share && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            {formatDateShort(share.created_at)}
                          </p>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {sharedFiles.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Paylaşılan Dosyalar ({sharedFiles.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {sharedFiles.map((file) => {
                    const share = shareMap.get(`file:${file.id}`);
                    return (
                      <FileCard
                        key={file.id}
                        file={file}
                        viewMode="grid"
                        permission={share?.permission ?? "viewer"}
                      />
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
