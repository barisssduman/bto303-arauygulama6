// src/components/dashboard/storage-card.tsx
"use client";
import { formatBytes } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { HardDrive } from "lucide-react";

interface StorageCardProps {
  used: number;
  quota: number;
}

export function StorageCard({ used, quota }: StorageCardProps) {
  const percent = Math.min(100, Math.round((used / quota) * 100));
  const remaining = quota - used;

  const getColor = () => {
    if (percent >= 90) return "bg-red-500";
    if (percent >= 70) return "bg-amber-500";
    return "bg-blue-500";
  };

  return (
    <div className="bg-gradient-to-br from-navy-700 to-navy-800 rounded-xl p-5 text-white shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <HardDrive className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Depolama Alanı</h3>
            <p className="text-blue-200 text-sm">Mini Drive Kotası</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold">{percent}%</span>
          <p className="text-blue-200 text-xs">kullanımda</p>
        </div>
      </div>

      <div className="mb-3">
        <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${getColor()}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <div>
          <span className="text-white font-medium">{formatBytes(used)}</span>
          <span className="text-blue-200"> kullanıldı</span>
        </div>
        <div>
          <span className="text-blue-200">{formatBytes(remaining)} kaldı / </span>
          <span className="text-white font-medium">{formatBytes(quota)} toplam</span>
        </div>
      </div>
    </div>
  );
}
