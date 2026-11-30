// src/components/drive/create-folder-dialog.tsx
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
import { createFolderAction } from "@/app/actions/folders";

interface CreateFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parentId?: string;
}

const initialState = { error: undefined, success: false };

export function CreateFolderDialog({ open, onOpenChange, parentId }: CreateFolderDialogProps) {
  const [state, formAction, isPending] = useActionState(createFolderAction, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success("Klasör oluşturuldu");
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
          <DialogTitle>Yeni Klasör Oluştur</DialogTitle>
        </DialogHeader>
        <form action={formAction}>
          <input type="hidden" name="parentId" value={parentId || ""} />
          <div className="py-4">
            <Label htmlFor="folder-name">Klasör adı</Label>
            <Input
              id="folder-name"
              name="name"
              placeholder="Klasör adını girin..."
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
              {isPending ? "Oluşturuluyor..." : "Oluştur"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
