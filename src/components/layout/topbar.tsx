// src/components/layout/topbar.tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Plus, FolderPlus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CreateFolderDialog } from "@/components/drive/create-folder-dialog";
import { FileUploadDialog } from "@/components/drive/file-upload-dialog";

interface TopbarProps {
  currentFolderId?: string;
  title?: string;
}

export function Topbar({ currentFolderId, title }: TopbarProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/my-drive?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-6 py-3">
      <div className="flex items-center gap-4">
        {/* Title */}
        {title && (
          <h1 className="text-lg font-semibold text-gray-900 hidden md:block min-w-fit">{title}</h1>
        )}

        {/* Search */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <Input
              type="text"
              placeholder="Dosya veya klasör ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-gray-50 border-gray-200 focus:bg-white"
            />
          </div>
        </form>

        {/* New button */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="primary" className="gap-2 flex-shrink-0">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Yeni</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => setShowCreateFolder(true)} className="gap-2">
              <FolderPlus className="h-4 w-4 text-blue-500" />
              Yeni Klasör
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShowUpload(true)} className="gap-2">
              <Upload className="h-4 w-4 text-green-500" />
              Dosya Yükle
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CreateFolderDialog
        open={showCreateFolder}
        onOpenChange={setShowCreateFolder}
        parentId={currentFolderId}
      />
      <FileUploadDialog
        open={showUpload}
        onOpenChange={setShowUpload}
        folderId={currentFolderId}
      />
    </header>
  );
}
