// src/components/drive/file-upload-dialog.tsx
"use client";

import { useState, useCallback, useTransition } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { Upload, X, CheckCircle, AlertCircle, Loader2, FileText, FileImage } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { uploadFileAction } from "@/app/actions/files";
import { formatBytes, MAX_FILE_SIZE } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface FileUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folderId?: string;
}

type FileStatus = "pending" | "uploading" | "success" | "error";

interface FileItem {
  file: File;
  status: FileStatus;
  error?: string;
}

export function FileUploadDialog({ open, onOpenChange, folderId }: FileUploadDialogProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isPending, startTransition] = useTransition();

  const onDrop = useCallback((accepted: File[], rejected: Parameters<typeof useDropzone>[0] extends undefined ? never : NonNullable<Parameters<typeof useDropzone>[0]> extends { onDrop?: infer F } ? F extends (a: File[], b: infer R) => void ? R : never : never) => {
    const newFiles: FileItem[] = accepted.map((file) => ({
      file,
      status: "pending",
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const onDropAccepted = useCallback((accepted: File[]) => {
    const newFiles: FileItem[] = accepted.map((file) => ({
      file,
      status: "pending" as FileStatus,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const onDropRejected = useCallback((rejectedFiles: FileRejection[]) => {
    rejectedFiles.forEach(({ file, errors }) => {
      toast.error(`${file.name}: ${errors.map(e => e.message).join(", ")}`);
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDropAccepted,
    onDropRejected,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "application/pdf": [".pdf"],
    },
    maxSize: MAX_FILE_SIZE,
    multiple: true,
  });

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadAll = () => {
    startTransition(async () => {
      for (let i = 0; i < files.length; i++) {
        if (files[i].status !== "pending") continue;

        setFiles((prev) =>
          prev.map((f, idx) => (idx === i ? { ...f, status: "uploading" } : f))
        );

        const formData = new FormData();
        formData.append("file", files[i].file);
        if (folderId) formData.append("folderId", folderId);

        const result = await uploadFileAction(formData);

        setFiles((prev) =>
          prev.map((f, idx) =>
            idx === i
              ? {
                  ...f,
                  status: result.error ? "error" : "success",
                  error: result.error,
                }
              : f
          )
        );

        if (result.error) {
          toast.error(`${files[i].file.name}: ${result.error}`);
        }
      }
      toast.success("Yükleme tamamlandı");
    });
  };

  const handleClose = () => {
    setFiles([]);
    onOpenChange(false);
  };

  const pendingCount = files.filter((f) => f.status === "pending").length;
  const hasFiles = files.length > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Dosya Yükle</DialogTitle>
        </DialogHeader>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
            isDragActive
              ? "border-blue-500 bg-blue-50"
              : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
          )}
        >
          <input {...getInputProps()} />
          <Upload className={cn("h-10 w-10 mx-auto mb-3", isDragActive ? "text-blue-500" : "text-gray-300")} />
          <p className="text-sm font-medium text-gray-700">
            {isDragActive ? "Bırakın..." : "Dosyaları buraya sürükleyin"}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            veya tıklayarak seçin
          </p>
          <p className="text-xs text-gray-400 mt-2">
            JPG, PNG, WEBP, PDF — Maks. 3 MB/dosya
          </p>
        </div>

        {/* File list */}
        {hasFiles && (
          <div className="max-h-48 overflow-y-auto space-y-2">
            {files.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 rounded-lg bg-white border border-gray-100 flex items-center justify-center flex-shrink-0">
                  {item.file.type === "application/pdf" ? (
                    <FileText className="h-4 w-4 text-red-400" />
                  ) : (
                    <FileImage className="h-4 w-4 text-blue-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-gray-900 truncate">{item.file.name}</p>
                  <p className="text-xs text-gray-400">{formatBytes(item.file.size)}</p>
                </div>
                <div className="flex-shrink-0">
                  {item.status === "pending" && (
                    <button onClick={() => removeFile(idx)} className="text-gray-300 hover:text-red-400 transition-colors">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  {item.status === "uploading" && (
                    <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
                  )}
                  {item.status === "success" && (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  )}
                  {item.status === "error" && (
                    <span title={item.error}>
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <Button variant="outline" onClick={handleClose}>
            {hasFiles ? "Kapat" : "İptal"}
          </Button>
          {pendingCount > 0 && (
            <Button variant="primary" onClick={uploadAll} disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Yükleniyor...
                </>
              ) : (
                `${pendingCount} Dosyayı Yükle`
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
