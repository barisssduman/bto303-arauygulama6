// src/components/drive/move-dialog.tsx
"use client";

import { useState, useEffect, useTransition } from "react";
import { Folder, HardDrive, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { moveFolderAction } from "@/app/actions/folders";
import { moveFileAction } from "@/app/actions/files";
import { cn } from "@/lib/utils";
import type { Folder as FolderType } from "@/types/database";

interface MoveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemType: "file" | "folder";
  itemId: string;
}

export function MoveDialog({ open, onOpenChange, itemType, itemId }: MoveDialogProps) {
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    const loadFolders = async () => {
      setLoading(true);
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("folders")
          .select("*")
          .eq("owner_id", user.id)
          .is("deleted_at", null)
          .order("name", { ascending: true });
        setFolders(
          (data ?? []).filter((f) => !(itemType === "folder" && f.id === itemId))
        );
      }
      setLoading(false);
    };
    loadFolders();
  }, [open, itemId, itemType]);

  const handleMove = () => {
    startTransition(async () => {
      if (itemType === "folder") {
        const formData = new FormData();
        formData.append("folderId", itemId);
        if (selectedFolderId) {
          formData.append("targetParentId", selectedFolderId);
        }
        const res = await moveFolderAction({}, formData);
        if (res.error) {
          toast.error(res.error);
        } else {
          toast.success("Klasör taşındı");
          onOpenChange(false);
        }
      } else {
        const res = await moveFileAction(itemId, selectedFolderId);
        if (res.error) {
          toast.error(res.error);
        } else {
          toast.success("Dosya taşındı");
          onOpenChange(false);
        }
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hedef Klasörü Seçin</DialogTitle>
        </DialogHeader>

        <div className="max-h-64 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50">
          <button
            type="button"
            onClick={() => setSelectedFolderId(null)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left transition-colors",
              selectedFolderId === null
                ? "bg-blue-50 text-blue-700 font-medium"
                : "hover:bg-gray-50 text-gray-700"
            )}
          >
            <HardDrive className="h-4 w-4 text-blue-500 flex-shrink-0" />
            <span>Ana Dizin (Dosyalarım)</span>
          </button>

          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-gray-300" />
            </div>
          ) : (
            folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                onClick={() => setSelectedFolderId(folder.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left transition-colors",
                  selectedFolderId === folder.id
                    ? "bg-blue-50 text-blue-700 font-medium"
                    : "hover:bg-gray-50 text-gray-700"
                )}
              >
                <Folder className="h-4 w-4 text-amber-500 flex-shrink-0" />
                <span className="truncate">{folder.name}</span>
              </button>
            ))
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            İptal
          </Button>
          <Button variant="primary" onClick={handleMove} disabled={isPending}>
            {isPending ? "Taşınıyor..." : "Buraya Taşı"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
