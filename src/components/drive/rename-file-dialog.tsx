// src/components/drive/rename-file-dialog.tsx
"use client";

import { useState, useTransition } from "react";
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
import { renameFileAction } from "@/app/actions/files";
import type { FileRecord } from "@/types/database";

interface RenameFileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: FileRecord;
}

export function RenameFileDialog({ open, onOpenChange, file }: RenameFileDialogProps) {
  const [name, setName] = useState(file.name);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const result = await renameFileAction(file.id, name);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        toast.success("Dosya yeniden adlandırıldı");
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Dosyayı Yeniden Adlandır</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="py-4">
            <Label htmlFor="rename-file">Yeni dosya adı</Label>
            <Input
              id="rename-file"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2"
              autoFocus
              maxLength={255}
            />
            {error && <p className="text-xs text-red-500 mt-2">{error}</p>}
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
