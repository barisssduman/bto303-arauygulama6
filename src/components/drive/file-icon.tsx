// src/components/drive/file-icon.tsx
import {
  FileImage,
  FileText,
  File,
} from "lucide-react";

interface FileIconProps {
  mimeType: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function FileIcon({ mimeType, size = "md", className }: FileIconProps) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-10 w-10",
  };

  const iconSize = sizes[size];

  if (mimeType === "application/pdf") {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <FileText className={`${iconSize} text-red-500`} />
      </div>
    );
  }

  if (["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <FileImage className={`${iconSize} text-blue-500`} />
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <File className={`${iconSize} text-gray-400`} />
    </div>
  );
}

export function getFileTypeColor(mimeType: string): string {
  if (mimeType === "application/pdf") return "bg-red-50";
  if (["image/jpeg", "image/png", "image/webp"].includes(mimeType)) return "bg-blue-50";
  return "bg-gray-50";
}

export function getFileTypeBadgeColor(mimeType: string): string {
  if (mimeType === "application/pdf") return "bg-red-100 text-red-700";
  if (mimeType === "image/jpeg") return "bg-blue-100 text-blue-700";
  if (mimeType === "image/png") return "bg-green-100 text-green-700";
  if (mimeType === "image/webp") return "bg-purple-100 text-purple-700";
  return "bg-gray-100 text-gray-700";
}

export function getFileTypeLabel(mimeType: string): string {
  const labels: Record<string, string> = {
    "image/jpeg": "JPG",
    "image/png": "PNG",
    "image/webp": "WEBP",
    "application/pdf": "PDF",
  };
  return labels[mimeType] || "Dosya";
}
