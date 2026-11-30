// src/components/drive/rename-folder-dialog.tsx
"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { renameFolderAction } from "@/app/actions/folders";
import type { Folder } from "@/types/database";

interface RenameFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder: Folder;
}

const initialState = { error: undefined, success: false };

export function RenameFolderDialog({ open, onOpenChange, folder }: RenameFolderDialogProps) {
  const [state, formAction, isPending] = useActionState(renameFolderAction, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success("Klasör yeniden adlandırıldı");
      onOpenChange(false);
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Yeniden Adlandır</DialogTitle>
        </DialogHeader>
        <form action={formAction}>
          <input type="hidden" name="folderId" value={folder.id} />
          <div className="py-4">
            <Label htmlFor="rename-folder">Yeni klasör adı</Label>
            <Input
              id="rename-folder"
              name="name"
              defaultValue={folder.name}
              className="mt-2"
              autoFocus
              maxLength={100}
            />
            {state.error && (
              <p className="text-xs text-red-500 mt-2">{state.error}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              İptal
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
