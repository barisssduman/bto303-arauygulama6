// src/app/(protected)/dashboard/page.tsx
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { formatBytes, formatDateShort } from "@/lib/utils";
import { FileCard } from "@/components/drive/file-card";
import { FolderCard } from "@/components/drive/folder-card";
import { StorageCard } from "@/components/dashboard/storage-card";
import {
  HardDrive,
  FolderOpen,
  FileText,
  Clock,
} from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Fetch data in parallel
  const [profileResult, recentResult, foldersResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, storage_used, storage_quota")
      .eq("id", user.id)
      .single(),
    supabase
      .from("recent_files")
      .select(`
        file_id,
        accessed_at,
        files (id, name, mime_type, size, created_at, updated_at, folder_id, storage_path, owner_id, deleted_at)
      `)
      .eq("user_id", user.id)
      .order("accessed_at", { ascending: false })
      .limit(6),
    supabase
      .from("folders")
      .select("*")
      .eq("owner_id", user.id)
      .is("parent_id", null)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const profile = profileResult.data;
  const storageUsed = profile?.storage_used ?? 0;
  const storageQuota = profile?.storage_quota ?? 20971520;
  const usagePercent = Math.round((storageUsed / storageQuota) * 100);

  const recentFiles = (recentResult.data ?? [])
    .map((r) => (Array.isArray(r.files) ? r.files[0] : r.files))
    .filter((f): f is NonNullable<typeof f> => Boolean(f && !f.deleted_at));

  const folders = foldersResult.data ?? [];

  const firstName = profile?.full_name?.split(" ")[0] || "Kullanıcı";

  return (
    <>
      <Topbar title="Ana Sayfa" />
      <div className="p-6 max-w-6xl mx-auto">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Hoş geldin, {firstName}! 👋
          </h1>
          <p className="text-gray-500 mt-1">
            Dosyalarınızı buradan yönetebilirsiniz.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={<HardDrive className="h-5 w-5 text-blue-500" />}
            label="Kullanılan Alan"
            value={formatBytes(storageUsed)}
            sub={`${formatBytes(storageQuota)} kotanız var`}
            color="blue"
          />
          <StatCard
            icon={<FolderOpen className="h-5 w-5 text-amber-500" />}
            label="Klasörler"
            value={String(folders.length)}
            sub="kök klasör"
            color="amber"
          />
          <StatCard
            icon={<FileText className="h-5 w-5 text-green-500" />}
            label="Son Dosyalar"
            value={String(recentFiles.length)}
            sub="son erişilen"
            color="green"
          />
          <StatCard
            icon={<Clock className="h-5 w-5 text-purple-500" />}
            label="Kota Kullanımı"
            value={`%${usagePercent}`}
            sub="dolu"
            color="purple"
          />
        </div>

        {/* Storage visual */}
        <div className="mb-8">
          <StorageCard used={storageUsed} quota={storageQuota} />
        </div>

        {/* Recent folders */}
        {folders.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">Klasörlerim</h2>
              <a href="/my-drive" className="text-sm text-blue-600 hover:underline">
                Tümünü gör
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {folders.map((folder) => (
                <FolderCard key={folder.id} folder={folder} viewMode="grid" />
              ))}
            </div>
          </section>
        )}

        {/* Recent files */}
        {recentFiles.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">Son Kullanılanlar</h2>
              <a href="/recent" className="text-sm text-blue-600 hover:underline">
                Tümünü gör
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {recentFiles.map((file) => (
                <FileCard key={file.id} file={file} viewMode="grid" compact />
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {folders.length === 0 && recentFiles.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-4">
              <HardDrive className="h-8 w-8 text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Mini Drive&apos;a Hoş Geldiniz!
            </h3>
            <p className="text-gray-500 text-sm max-w-sm mx-auto">
              Henüz dosya veya klasör yok. &quot;Yeni&quot; butonuna tıklayarak başlayın.
            </p>
          </div>
        )}
      </div>
    </>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  color: "blue" | "amber" | "green" | "purple";
}) {
  const bgColors = {
    blue: "bg-blue-50",
    amber: "bg-amber-50",
    green: "bg-green-50",
    purple: "bg-purple-50",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-lg ${bgColors[color]} flex items-center justify-center`}>
          {icon}
        </div>
        <div>
          <p className="text-xs text-gray-500 font-medium">{label}</p>
          <p className="text-xl font-bold text-gray-900 leading-tight mt-0.5">{value}</p>
          <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
        </div>
      </div>
    </div>
  );
}
