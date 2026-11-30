// src/app/(protected)/shared/[folderId]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { Folder, ArrowLeft } from "lucide-react";
import { FileCard } from "@/components/drive/file-card";

export default async function SharedFolderPage({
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

  const { data: folder } = await supabase
    .from("folders")
    .select("*")
    .eq("id", folderId)
    .is("deleted_at", null)
    .single();

  if (!folder) {
    notFound();
  }

  // Determine permission
  const { data: share } = await supabase
    .from("shares")
    .select("permission")
    .eq("item_type", "folder")
    .eq("item_id", folderId)
    .eq("shared_with", user.id)
    .single();

  const permission =
    folder.owner_id === user.id
      ? "owner"
      : share?.permission ?? "viewer";

  const [subFoldersRes, filesRes] = await Promise.all([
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
  ]);

  const subFolders = subFoldersRes.data ?? [];
  const files = filesRes.data ?? [];

  return (
    <>
      <Topbar title={folder.name} currentFolderId={permission !== "viewer" ? folderId : undefined} />
      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link
            href="/shared"
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Paylaşılanlara Dön
          </Link>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-semibold text-gray-900">{folder.name}</h1>
          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
            {permission === "editor" ? "Düzenleyici" : permission === "owner" ? "Sahip" : "Görüntüleyici"}
          </span>
        </div>

        {subFolders.length === 0 && files.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <p className="text-sm text-gray-500">Bu paylaşılan klasör boş.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {subFolders.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Alt Klasörler
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {subFolders.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/shared/${sub.id}`}
                      className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md hover:border-blue-200 transition-all block"
                    >
                      <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center mb-2">
                        <Folder className="h-5 w-5 text-amber-500" />
                      </div>
                      <p className="text-sm font-medium text-gray-900 truncate">{sub.name}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {files.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Dosyalar
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {files.map((file) => (
                    <FileCard
                      key={file.id}
                      file={file}
                      viewMode="grid"
                      permission={permission}
                    />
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
