// src/app/(protected)/recent/page.tsx
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { FileCard } from "@/components/drive/file-card";
import { Clock } from "lucide-react";

export default async function RecentPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: recentRows } = await supabase
    .from("recent_files")
    .select(`
      file_id,
      accessed_at,
      files (*)
    `)
    .eq("user_id", user.id)
    .order("accessed_at", { ascending: false })
    .limit(30);

  const files = (recentRows ?? [])
    .map((r) => (Array.isArray(r.files) ? r.files[0] : r.files))
    .filter((f): f is NonNullable<typeof f> => Boolean(f && !f.deleted_at));

  return (
    <>
      <Topbar title="Son Kullanılanlar" />
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900">Son Kullanılanlar</h1>
          <p className="text-sm text-gray-500 mt-1">
            Son önizlediğiniz veya indirdiğiniz dosyalar.
          </p>
        </div>

        {files.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 flex items-center justify-center mx-auto mb-3">
              <Clock className="h-7 w-7 text-purple-400" />
            </div>
            <p className="text-sm text-gray-500">Henüz son kullanılan dosya yok.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {files.map((file) => (
              <FileCard key={file.id} file={file} viewMode="grid" />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
