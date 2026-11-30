// src/components/drive/folder-card.tsx
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Folder,
  MoreVertical,
  Pencil,
  Trash2,
  Star,
  Share2,
  Move,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatDateShort } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { RenameFolderDialog } from "./rename-folder-dialog";
import { ShareDialog } from "./share-dialog";
import { MoveDialog } from "./move-dialog";
import {
  trashFolderAction,
  toggleFolderStarAction,
} from "@/app/actions/folders";
import type { Folder as FolderType } from "@/types/database";

interface FolderCardProps {
  folder: FolderType;
  viewMode: "grid" | "list";
  isStarred?: boolean;
  onRefresh?: () => void;
}

export function FolderCard({ folder, viewMode, isStarred = false, onRefresh }: FolderCardProps) {
  const [isPending, startTransition] = useTransition();
  const [starred, setStarred] = useState(isStarred);
  const [showRename, setShowRename] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showMove, setShowMove] = useState(false);

  const handleTrash = () => {
    startTransition(async () => {
      const result = await trashFolderAction(folder.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Klasör çöp kutusuna taşındı");
        onRefresh?.();
      }
    });
  };

  const handleStar = () => {
    startTransition(async () => {
      const result = await toggleFolderStarAction(folder.id, starred);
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
          <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
            <Folder className="h-5 w-5 text-amber-500" />
          </div>
          <Link href={`/my-drive/${folder.id}`} className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{folder.name}</p>
            <p className="text-xs text-gray-400 mt-0.5">{formatDateShort(folder.updated_at)}</p>
          </Link>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleStar}
              className={cn(
                "p-1.5 rounded-md hover:bg-gray-100 transition-colors",
                starred && "text-amber-400"
              )}
            >
              <Star className={cn("h-3.5 w-3.5", starred ? "fill-amber-400 text-amber-400" : "text-gray-400")} />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <FolderMenuContent
                folder={folder}
                starred={starred}
                onRename={() => setShowRename(true)}
                onShare={() => setShowShare(true)}
                onMove={() => setShowMove(true)}
                onStar={handleStar}
                onTrash={handleTrash}
              />
            </DropdownMenu>
          </div>
        </div>
        <RenameFolderDialog open={showRename} onOpenChange={setShowRename} folder={folder} />
        <ShareDialog open={showShare} onOpenChange={setShowShare} itemType="folder" itemId={folder.id} itemName={folder.name} />
        <MoveDialog open={showMove} onOpenChange={setShowMove} itemType="folder" itemId={folder.id} />
      </>
    );
  }

  return (
    <>
      <div className="relative group bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md hover:border-blue-200 transition-all duration-150 cursor-pointer">
        <Link href={`/my-drive/${folder.id}`} className="block">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Folder className="h-6 w-6 text-amber-500" />
            </div>
            {starred && (
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 ml-auto" />
            )}
          </div>
          <p className="text-sm font-medium text-gray-900 truncate">{folder.name}</p>
          <p className="text-xs text-gray-400 mt-1">{formatDateShort(folder.updated_at)}</p>
        </Link>
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 bg-white shadow-sm border border-gray-100">
                <MoreVertical className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <FolderMenuContent
              folder={folder}
              starred={starred}
              onRename={() => setShowRename(true)}
              onShare={() => setShowShare(true)}
              onMove={() => setShowMove(true)}
              onStar={handleStar}
              onTrash={handleTrash}
            />
          </DropdownMenu>
        </div>
      </div>
      <RenameFolderDialog open={showRename} onOpenChange={setShowRename} folder={folder} />
      <ShareDialog open={showShare} onOpenChange={setShowShare} itemType="folder" itemId={folder.id} itemName={folder.name} />
      <MoveDialog open={showMove} onOpenChange={setShowMove} itemType="folder" itemId={folder.id} />
    </>
  );
}

function FolderMenuContent({
  folder,
  starred,
  onRename,
  onShare,
  onMove,
  onStar,
  onTrash,
}: {
  folder: FolderType;
  starred: boolean;
  onRename: () => void;
  onShare: () => void;
  onMove: () => void;
  onStar: () => void;
  onTrash: () => void;
}) {
  return (
    <DropdownMenuContent align="end" className="w-44">
      <DropdownMenuItem asChild>
        <Link href={`/my-drive/${folder.id}`} className="gap-2 flex items-center">
          <Folder className="h-4 w-4 text-amber-500" /> Aç
        </Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onRename} className="gap-2">
        <Pencil className="h-4 w-4 text-gray-400" /> Yeniden Adlandır
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onMove} className="gap-2">
        <Move className="h-4 w-4 text-gray-400" /> Taşı
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onStar} className="gap-2">
        <Star className={cn("h-4 w-4", starred ? "text-amber-400 fill-amber-400" : "text-gray-400")} />
        {starred ? "Yıldızı Kaldır" : "Yıldızla"}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onShare} className="gap-2">
        <Share2 className="h-4 w-4 text-blue-500" /> Paylaş
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onTrash} className="gap-2 text-red-500 focus:text-red-500">
        <Trash2 className="h-4 w-4" /> Çöpe Gönder
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}
