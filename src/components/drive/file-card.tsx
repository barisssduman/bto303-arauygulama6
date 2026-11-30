// src/components/drive/file-card.tsx
"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import {
  MoreVertical,
  Download,
  Pencil,
  Trash2,
  Star,
  Share2,
  Move,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatDateShort, formatBytes } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { RenameFileDialog } from "./rename-file-dialog";
import { ShareDialog } from "./share-dialog";
import { MoveDialog } from "./move-dialog";
import { FilePreviewDialog } from "./file-preview-dialog";
import {
  trashFileAction,
  toggleFileStarAction,
  getFileDownloadUrlAction,
} from "@/app/actions/files";
import {
  FileIcon,
  getFileTypeColor,
  getFileTypeBadgeColor,
  getFileTypeLabel,
} from "./file-icon";
import type { FileRecord } from "@/types/database";

interface FileCardProps {
  file: FileRecord;
  viewMode: "grid" | "list";
  isStarred?: boolean;
  compact?: boolean;
  permission?: "viewer" | "editor" | "owner";
  onRefresh?: () => void;
}

export function FileCard({
  file,
  viewMode,
  isStarred = false,
  compact = false,
  permission = "owner",
  onRefresh,
}: FileCardProps) {
  const [isPending, startTransition] = useTransition();
  const [starred, setStarred] = useState(isStarred);
  const [showRename, setShowRename] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showMove, setShowMove] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const isOwner = permission === "owner";
  const canEdit = permission === "editor" || isOwner;

  const handleDownload = () => {
    startTransition(async () => {
      const result = await getFileDownloadUrlAction(file.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      const a = document.createElement("a");
      a.href = result.url!;
      a.download = result.fileName || file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success("İndirme başladı");
    });
  };

  const handleTrash = () => {
    startTransition(async () => {
      const result = await trashFileAction(file.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Dosya çöp kutusuna taşındı");
        onRefresh?.();
      }
    });
  };

  const handleStar = () => {
    startTransition(async () => {
      const result = await toggleFileStarAction(file.id, starred);
      if (result.error) {
        toast.error(result.error);
      } else {
        setStarred(!starred);
        toast.success(starred ? "Yıldız kaldırıldı" : "Yıldızlandı");
      }
    });
  };

  if (viewMode === "list") {
    return (
      <>
        <div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 rounded-lg group transition-colors">
          <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", getFileTypeColor(file.mime_type))}>
            <FileIcon mimeType={file.mime_type} size="sm" />
          </div>
          <button
            onClick={() => setShowPreview(true)}
            className="flex-1 min-w-0 text-left"
          >
            <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={cn("text-xs px-1.5 py-0.5 rounded font-medium", getFileTypeBadgeColor(file.mime_type))}>
                {getFileTypeLabel(file.mime_type)}
              </span>
              <span className="text-xs text-gray-400">{formatBytes(file.size)}</span>
              <span className="text-xs text-gray-400">•</span>
              <span className="text-xs text-gray-400">{formatDateShort(file.updated_at)}</span>
            </div>
          </button>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleStar}
              className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
            >
              <Star className={cn("h-3.5 w-3.5", starred ? "fill-amber-400 text-amber-400" : "text-gray-400")} />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <FileMenuContent
                file={file}
                starred={starred}
                isOwner={isOwner}
                canEdit={canEdit}
                onPreview={() => setShowPreview(true)}
                onDownload={handleDownload}
                onRename={() => setShowRename(true)}
                onShare={() => setShowShare(true)}
                onMove={() => setShowMove(true)}
                onStar={handleStar}
                onTrash={handleTrash}
              />
            </DropdownMenu>
          </div>
        </div>
        <RenameFileDialog open={showRename} onOpenChange={setShowRename} file={file} />
        <ShareDialog open={showShare} onOpenChange={setShowShare} itemType="file" itemId={file.id} itemName={file.name} />
        <MoveDialog open={showMove} onOpenChange={setShowMove} itemType="file" itemId={file.id} />
        <FilePreviewDialog open={showPreview} onOpenChange={setShowPreview} file={file} onDownload={handleDownload} />
      </>
    );
  }

  // Grid mode
  return (
    <>
      <div className={cn(
        "relative group bg-white rounded-xl border border-gray-100 hover:shadow-md hover:border-blue-200 transition-all duration-150 cursor-pointer overflow-hidden",
        compact ? "p-3" : "p-4"
      )}>
        <button onClick={() => setShowPreview(true)} className="block w-full text-left">
          {/* Thumbnail area */}
          <div className={cn(
            "rounded-lg flex items-center justify-center mb-3",
            getFileTypeColor(file.mime_type),
            compact ? "h-16" : "h-24"
          )}>
            <FileIcon mimeType={file.mime_type} size={compact ? "md" : "lg"} />
          </div>

          <p className={cn("font-medium text-gray-900 truncate", compact ? "text-xs" : "text-sm")}>
            {file.name}
          </p>
          {!compact && (
            <div className="flex items-center gap-1.5 mt-1">
              <span className={cn("text-xs px-1.5 py-0.5 rounded font-medium", getFileTypeBadgeColor(file.mime_type))}>
                {getFileTypeLabel(file.mime_type)}
              </span>
              <span className="text-xs text-gray-400">{formatBytes(file.size)}</span>
            </div>
          )}
          {!compact && (
            <p className="text-xs text-gray-400 mt-1">{formatDateShort(file.updated_at)}</p>
          )}
        </button>

        {starred && (
          <Star className="absolute top-2 left-2 h-3 w-3 fill-amber-400 text-amber-400" />
        )}

        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 bg-white shadow-sm border border-gray-100">
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <FileMenuContent
              file={file}
              starred={starred}
              isOwner={isOwner}
              canEdit={canEdit}
              onPreview={() => setShowPreview(true)}
              onDownload={handleDownload}
              onRename={() => setShowRename(true)}
              onShare={() => setShowShare(true)}
              onMove={() => setShowMove(true)}
              onStar={handleStar}
              onTrash={handleTrash}
            />
          </DropdownMenu>
        </div>
      </div>
      <RenameFileDialog open={showRename} onOpenChange={setShowRename} file={file} />
      <ShareDialog open={showShare} onOpenChange={setShowShare} itemType="file" itemId={file.id} itemName={file.name} />
      <MoveDialog open={showMove} onOpenChange={setShowMove} itemType="file" itemId={file.id} />
      <FilePreviewDialog open={showPreview} onOpenChange={setShowPreview} file={file} onDownload={handleDownload} />
    </>
  );
}

function FileMenuContent({
  file,
  starred,
  isOwner,
  canEdit,
  onPreview,
  onDownload,
  onRename,
  onShare,
  onMove,
  onStar,
  onTrash,
}: {
  file: FileRecord;
  starred: boolean;
  isOwner: boolean;
  canEdit: boolean;
  onPreview: () => void;
  onDownload: () => void;
  onRename: () => void;
  onShare: () => void;
  onMove: () => void;
  onStar: () => void;
  onTrash: () => void;
}) {
  return (
    <DropdownMenuContent align="end" className="w-44">
      <DropdownMenuItem onClick={onPreview} className="gap-2">
        <Eye className="h-4 w-4 text-blue-500" /> Önizle
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onDownload} className="gap-2">
        <Download className="h-4 w-4 text-green-500" /> İndir
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      {canEdit && (
        <>
          <DropdownMenuItem onClick={onRename} className="gap-2">
            <Pencil className="h-4 w-4 text-gray-400" /> Yeniden Adlandır
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onMove} className="gap-2">
            <Move className="h-4 w-4 text-gray-400" /> Taşı
          </DropdownMenuItem>
        </>
      )}
      <DropdownMenuItem onClick={onStar} className="gap-2">
        <Star className={cn("h-4 w-4", starred ? "text-amber-400 fill-amber-400" : "text-gray-400")} />
        {starred ? "Yıldızı Kaldır" : "Yıldızla"}
      </DropdownMenuItem>
      {isOwner && (
        <DropdownMenuItem onClick={onShare} className="gap-2">
          <Share2 className="h-4 w-4 text-blue-500" /> Paylaş
        </DropdownMenuItem>
      )}
      {isOwner && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onTrash} className="gap-2 text-red-500 focus:text-red-500">
            <Trash2 className="h-4 w-4" /> Çöpe Gönder
          </DropdownMenuItem>
        </>
      )}
    </DropdownMenuContent>
  );
}
