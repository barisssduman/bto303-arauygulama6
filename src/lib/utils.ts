// src/lib/utils.ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDateShort(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Bugün";
  if (diffDays === 1) return "Dün";
  if (diffDays < 7) return `${diffDays} gün önce`;

  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function sanitizeFileName(name: string): string {
  // Remove path traversal and dangerous characters
  return name
    .replace(/\.\.\//g, "")
    .replace(/\.\.\\/g, "")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
    .trim()
    .substring(0, 255);
}

export function getFileExtension(filename: string): string {
  return filename.slice(((filename.lastIndexOf(".") - 1) >>> 0) + 2);
}

export function getFileTypeLabel(mimeType: string): string {
  const types: Record<string, string> = {
    "image/jpeg": "JPEG Görüntü",
    "image/png": "PNG Görüntü",
    "image/webp": "WebP Görüntü",
    "application/pdf": "PDF Belgesi",
  };
  return types[mimeType] || mimeType;
}

export function getMimeTypeFromExtension(ext: string): string | null {
  const map: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    pdf: "application/pdf",
  };
  return map[ext.toLowerCase()] || null;
}

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB
export const MAX_STORAGE_QUOTA = 20 * 1024 * 1024; // 20 MB

// Magic bytes for file type validation
export const MAGIC_BYTES: Record<string, number[][]> = {
  "image/jpeg": [[0xff, 0xd8, 0xff]],
  "image/png": [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  "image/webp": [[0x52, 0x49, 0x46, 0x46]], // RIFF header (need to check offset 8 for WEBP)
  "application/pdf": [[0x25, 0x50, 0x44, 0x46]], // %PDF
};

export async function validateFileType(
  file: File
): Promise<{ valid: boolean; mimeType: string | null; error?: string }> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer.slice(0, 16));

  // Check JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    if (!["image/jpeg"].includes(file.type)) {
      return { valid: false, mimeType: "image/jpeg", error: "MIME türü uyuşmuyor" };
    }
    return { valid: true, mimeType: "image/jpeg" };
  }

  // Check PNG
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    if (!["image/png"].includes(file.type)) {
      return { valid: false, mimeType: "image/png", error: "MIME türü uyuşmuyor" };
    }
    return { valid: true, mimeType: "image/png" };
  }

  // Check WebP (RIFF....WEBP)
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    if (!["image/webp"].includes(file.type)) {
      return { valid: false, mimeType: "image/webp", error: "MIME türü uyuşmuyor" };
    }
    return { valid: true, mimeType: "image/webp" };
  }

  // Check PDF
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    if (!["application/pdf"].includes(file.type)) {
      return { valid: false, mimeType: "application/pdf", error: "MIME türü uyuşmuyor" };
    }
    return { valid: true, mimeType: "application/pdf" };
  }

  return {
    valid: false,
    mimeType: null,
    error: "Desteklenmeyen dosya türü. Sadece JPG, PNG, WEBP ve PDF kabul edilir.",
  };
}

export function generateStoragePath(userId: string, fileId: string, ext: string): string {
  return `${userId}/${fileId}.${ext}`;
}
