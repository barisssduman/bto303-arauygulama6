// src/components/layout/sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HardDrive,
  Home,
  FolderOpen,
  Share2,
  Clock,
  Star,
  Trash2,
  Info,
  LogOut,
  User,
  ChevronRight,
} from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { logoutAction } from "@/app/actions/auth";

interface SidebarProps {
  storageUsed: number;
  storageQuota: number;
  userEmail: string;
  userName: string;
}

const navItems = [
  { href: "/dashboard", icon: Home, label: "Ana Sayfa" },
  { href: "/my-drive", icon: FolderOpen, label: "Dosyalarım" },
  { href: "/shared", icon: Share2, label: "Benimle Paylaşılanlar" },
  { href: "/recent", icon: Clock, label: "Son Kullanılanlar" },
  { href: "/starred", icon: Star, label: "Yıldızlılar" },
  { href: "/trash", icon: Trash2, label: "Çöp Kutusu" },
];

export function Sidebar({ storageUsed, storageQuota, userEmail, userName }: SidebarProps) {
  const pathname = usePathname();
  const usagePercent = Math.round((storageUsed / storageQuota) * 100);

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-navy-700 flex flex-col z-40">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-white/10">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center shadow-lg">
            <HardDrive className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-white font-bold text-lg leading-none">Mini Drive</span>
            <p className="text-blue-200 text-xs mt-0.5">Bulut Depolama</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <div className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname.startsWith(item.href + "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "sidebar-link",
                  isActive ? "active bg-white/15 text-white" : "inactive text-blue-100 hover:bg-white/10 hover:text-white"
                )}
              >
                <item.icon className={cn("h-4 w-4 flex-shrink-0", isActive ? "text-blue-300" : "text-blue-300/70")} />
                <span>{item.label}</span>
                {isActive && <ChevronRight className="ml-auto h-3 w-3 text-blue-300" />}
              </Link>
            );
          })}
        </div>

        {/* Divider */}
        <div className="mt-4 mb-4 border-t border-white/10" />

        {/* Profile & About */}
        <div className="space-y-1">
          <Link
            href="/profile"
            className={cn(
              "sidebar-link",
              pathname === "/profile" ? "active bg-white/15 text-white" : "inactive text-blue-100 hover:bg-white/10 hover:text-white"
            )}
          >
            <User className="h-4 w-4 text-blue-300/70" />
            <span>Profil</span>
          </Link>
          <Link
            href="/about"
            className={cn(
              "sidebar-link",
              pathname === "/about" ? "active bg-white/15 text-white" : "inactive text-blue-100 hover:bg-white/10 hover:text-white"
            )}
          >
            <Info className="h-4 w-4 text-blue-300/70" />
            <span>Hakkında</span>
          </Link>
        </div>
      </nav>

      {/* Storage usage */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="mb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-blue-200 font-medium">Depolama</span>
            <span className="text-xs text-blue-100">{usagePercent}%</span>
          </div>
          <Progress
            value={usagePercent}
            className="h-1.5 bg-white/20"
          />
          <p className="text-xs text-blue-200 mt-1.5">
            {formatBytes(storageUsed)} / {formatBytes(storageQuota)}
          </p>
        </div>

        {/* User info & logout */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/10">
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">
              {userName?.charAt(0)?.toUpperCase() || "?"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">{userName}</p>
            <p className="text-blue-200 text-xs truncate">{userEmail}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="text-blue-200 hover:text-white transition-colors p-1 rounded"
              title="Çıkış yap"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
