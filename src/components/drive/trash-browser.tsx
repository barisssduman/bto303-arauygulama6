// src/components/drive/trash-browser.tsx
"use client";

import { useTransition } from "react";
import { Trash2, RotateCcw, Folder, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FileIcon } from "./file-icon";
import { formatBytes, formatDate } from "@/lib/utils";
import {
  restoreFolderAction,
  permanentlyDeleteFolderAction,
} from "@/app/actions/folders";
import {
  restoreFileAction,
  permanentlyDeleteFileAction,
  emptyTrashAction,
} from "@/app/actions/files";
import type { Folder as FolderType, FileRecord } from "@/types/database";

interface TrashBrowserProps {
  folders: FolderType[];
  files: FileRecord[];
}

export function TrashBrowser({ folders, files }: TrashBrowserProps) {
  const [isPending, startTransition] = useTransition();

  const handleRestoreFolder = (id: string) => {
    startTransition(async () => {
      const res = await restoreFolderAction(id);
      if (res.error) toast.error(res.error);
      else toast.success("Klasör geri yüklendi");
    });
  };

  const handleDeleteFolder = (id: string) => {
    startTransition(async () => {
      const res = await permanentlyDeleteFolderAction(id);
      if (res.error) toast.error(res.error);
      else toast.success("Klasör kalıcı olarak silindi");
    });
  };

  const handleRestoreFile = (id: string) => {
    startTransition(async () => {
      const res = await restoreFileAction(id);
      if (res.error) toast.error(res.error);
      else toast.success("Dosya geri yüklendi");
    });
  };

  const handleDeleteFile = (id: string) => {
    startTransition(async () => {
      const res = await permanentlyDeleteFileAction(id);
      if (res.error) toast.error(res.error);
      else toast.success("Dosya kalıcı olarak silindi");
    });
  };

  const handleEmptyTrash = () => {
    startTransition(async () => {
      const res = await emptyTrashAction();
      if (res.error) toast.error(res.error);
      else toast.success("Çöp kutusu boşaltıldı");
    });
  };

  const isEmpty = folders.length === 0 && files.length === 0;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Çöp Kutusu</h1>
          <p className="text-sm text-gray-500 mt-1">
            Silinen dosya ve klasörler buradan geri yüklenebilir veya kalıcı olarak silinebilir.
          </p>
        </div>

        {!isEmpty && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" disabled={isPending} className="gap-2">
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Çöp Kutusunu Boşalt
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Çöp kutusunu boşaltmak istediğinize emin misiniz?</AlertDialogTitle>
                <AlertDialogDescription>
                  Bu işlem geri alınamaz. Çöp kutusundaki tüm dosya ve klasörler kalıcı olarak silinecektir.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>İptal</AlertDialogCancel>
                <AlertDialogAction onClick={handleEmptyTrash}>Kalıcı Olarak Sil</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {isEmpty ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
          <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-3">
            <Trash2 className="h-7 w-7 text-gray-300" />
          </div>
          <p className="text-sm text-gray-500">Çöp kutunuz boş.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
          {folders.map((folder) => (
            <div key={folder.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                <Folder className="h-5 w-5 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{folder.name}</p>
                <p className="text-xs text-gray-400">
                  Silinme: {folder.deleted_at ? formatDate(folder.deleted_at) : "-"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRestoreFolder(folder.id)}
                  disabled={isPending}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Geri Yükle
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteFolder(folder.id)}
                  disabled={isPending}
                  className="gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Sil
                </Button>
              </div>
            </div>
          ))}

          {files.map((file) => (
            <div key={file.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
                <FileIcon mimeType={file.mime_type} size="sm" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                <p className="text-xs text-gray-400">
                  {formatBytes(file.size)} • Silinme:{" "}
                  {file.deleted_at ? formatDate(file.deleted_at) : "-"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRestoreFile(file.id)}
                  disabled={isPending}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Geri Yükle
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteFile(file.id)}
                  disabled={isPending}
                  className="gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Sil
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
