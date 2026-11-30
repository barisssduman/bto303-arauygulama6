// src/components/drive/drive-browser.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  List,
  ChevronRight,
  Home,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FolderCard } from "./folder-card";
import { FileCard } from "./file-card";
import type { Folder, FileRecord } from "@/types/database";

interface BreadcrumbItem {
  id: string;
  name: string;
}

interface DriveBrowserProps {
  folders: Folder[];
  files: FileRecord[];
  starredFolderIds: string[];
  starredFileIds: string[];
  breadcrumbs?: BreadcrumbItem[];
  searchQuery?: string;
  emptyMessage?: string;
}

export function DriveBrowser({
  folders,
  files,
  starredFolderIds,
  starredFileIds,
  breadcrumbs = [],
  searchQuery,
  emptyMessage = "Bu klasör boş. Yeni bir klasör oluşturun veya dosya yükleyin.",
}: DriveBrowserProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const starredFolders = new Set(starredFolderIds);
  const starredFiles = new Set(starredFileIds);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header & View Toggle */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-1.5 text-sm text-gray-600 flex-wrap">
          <Link
            href="/my-drive"
            className="flex items-center gap-1.5 hover:text-blue-600 font-medium transition-colors"
          >
            <Home className="h-4 w-4" />
            <span>Dosyalarım</span>
          </Link>
          {breadcrumbs.map((bc) => (
            <div key={bc.id} className="flex items-center gap-1.5">
              <ChevronRight className="h-4 w-4 text-gray-400" />
              <Link
                href={`/my-drive/${bc.id}`}
                className="hover:text-blue-600 font-medium transition-colors"
              >
                {bc.name}
              </Link>
            </div>
          ))}
          {searchQuery && (
            <div className="flex items-center gap-1.5">
              <ChevronRight className="h-4 w-4 text-gray-400" />
              <span className="text-gray-900 font-semibold">
                Arama: &quot;{searchQuery}&quot;
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
          <Button
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewMode("grid")}
            title="Izgara Görünümü"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "secondary" : "ghost"}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewMode("list")}
            title="Liste Görünümü"
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Empty state */}
      {folders.length === 0 && files.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
          <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-3">
            <FolderOpen className="h-7 w-7 text-gray-300" />
          </div>
          <p className="text-sm text-gray-500">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Folders */}
          {folders.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                Klasörler ({folders.length})
              </h2>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
                    : "bg-white rounded-xl border border-gray-100 divide-y divide-gray-50"
                }
              >
                {folders.map((folder) => (
                  <FolderCard
                    key={folder.id}
                    folder={folder}
                    viewMode={viewMode}
                    isStarred={starredFolders.has(folder.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Files */}
          {files.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                Dosyalar ({files.length})
              </h2>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
                    : "bg-white rounded-xl border border-gray-100 divide-y divide-gray-50"
                }
              >
                {files.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    viewMode={viewMode}
                    isStarred={starredFiles.has(file.id)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
