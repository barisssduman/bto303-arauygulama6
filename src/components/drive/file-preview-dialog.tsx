// src/components/drive/file-preview-dialog.tsx
"use client";

import { useState, useEffect, useTransition } from "react";
import { Download, X, Loader2, AlertCircle, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getFilePreviewUrlAction } from "@/app/actions/files";
import { formatBytes, formatDate } from "@/lib/utils";
import { getFileTypeLabel } from "./file-icon";
import type { FileRecord } from "@/types/database";

interface FilePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: FileRecord;
  onDownload: () => void;
}

export function FilePreviewDialog({ open, onOpenChange, file, onDownload }: FilePreviewDialogProps) {
  const [previewUrl, setPreviewUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setPreviewUrl(undefined);
      setError(undefined);
      startTransition(async () => {
        const result = await getFilePreviewUrlAction(file.id);
        if (result.error) {
          setError(result.error);
        } else {
          setPreviewUrl(result.url);
        }
      });
    }
  }, [open, file.id]);

  const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.mime_type);
  const isPdf = file.mime_type === "application/pdf";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{file.name}</p>
            <p className="text-xs text-gray-400">
              {getFileTypeLabel(file.mime_type)} • {formatBytes(file.size)} • {formatDate(file.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <Button variant="outline" size="sm" onClick={onDownload} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              İndir
            </Button>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto bg-gray-50 flex items-center justify-center min-h-64">
          {isPending && (
            <div className="flex flex-col items-center gap-3 text-gray-400">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm">Yükleniyor...</p>
            </div>
          )}

          {error && !isPending && (
            <div className="flex flex-col items-center gap-3 text-red-400 p-8">
              <AlertCircle className="h-8 w-8" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {previewUrl && !isPending && isImage && (
            <div className="p-4 max-w-full max-h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={file.name}
                className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-sm"
              />
            </div>
          )}

          {previewUrl && !isPending && isPdf && (
            <div className="w-full h-full min-h-[60vh] p-2">
              <iframe
                src={`${previewUrl}#toolbar=0`}
                className="w-full h-full min-h-[60vh] rounded-lg border border-gray-200"
                title={file.name}
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
