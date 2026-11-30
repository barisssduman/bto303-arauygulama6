// src/components/drive/share-dialog.tsx
"use client";

import { useState, useTransition, useEffect } from "react";
import { Share2, Trash2, Loader2, UserCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  shareItemAction,
  getItemSharesAction,
  removeShareAction,
  updateSharePermissionAction,
} from "@/app/actions/shares";

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemType: "file" | "folder";
  itemId: string;
  itemName: string;
}

type ShareEntry = {
  id: string;
  shared_with: string;
  permission: "viewer" | "editor";
  sharedWithEmail: string;
  sharedWithName: string;
};

export function ShareDialog({ open, onOpenChange, itemType, itemId, itemName }: ShareDialogProps) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<"viewer" | "editor">("viewer");
  const [shares, setShares] = useState<ShareEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const loadShares = async () => {
    setLoading(true);
    const result = await getItemSharesAction(itemType, itemId);
    if (result.shares) setShares(result.shares);
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      loadShares();
      setEmail("");
    }
  }, [open]);

  const handleShare = () => {
    if (!email.trim()) return;
    startTransition(async () => {
      const result = await shareItemAction(itemType, itemId, email.trim(), permission);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Paylaşım oluşturuldu");
        setEmail("");
        loadShares();
      }
    });
  };

  const handleRemove = (shareId: string) => {
    startTransition(async () => {
      const result = await removeShareAction(shareId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Paylaşım kaldırıldı");
        setShares((prev) => prev.filter((s) => s.id !== shareId));
      }
    });
  };

  const handleUpdatePermission = (shareId: string, newPermission: "viewer" | "editor") => {
    startTransition(async () => {
      const result = await updateSharePermissionAction(shareId, newPermission);
      if (result.error) {
        toast.error(result.error);
      } else {
        setShares((prev) =>
          prev.map((s) => (s.id === shareId ? { ...s, permission: newPermission } : s))
        );
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-blue-500" />
            Paylaş: {itemName}
          </DialogTitle>
        </DialogHeader>

        {/* Add share */}
        <div className="space-y-3">
          <Label>Kişiyle paylaş</Label>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="ornek@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleShare()}
              className="flex-1"
            />
            <Select value={permission} onValueChange={(v) => setPermission(v as "viewer" | "editor")}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewer">Görüntüleyici</SelectItem>
                <SelectItem value="editor">Düzenleyici</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="primary"
            onClick={handleShare}
            disabled={isPending || !email.trim()}
            className="w-full"
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Paylaş"}
          </Button>
        </div>

        {/* Current shares */}
        <div>
          <Label className="mb-3 block">Paylaşılan kişiler</Label>
          {loading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-gray-300" />
            </div>
          ) : shares.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">
              Henüz kimseyle paylaşılmadı
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {shares.map((share) => (
                <div key={share.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                  <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-blue-600">
                      {share.sharedWithName?.charAt(0)?.toUpperCase() || "?"}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{share.sharedWithName || "Kullanıcı"}</p>
                    <p className="text-xs text-gray-400 truncate">{share.sharedWithEmail}</p>
                  </div>
                  <Select
                    value={share.permission}
                    onValueChange={(v) => handleUpdatePermission(share.id, v as "viewer" | "editor")}
                  >
                    <SelectTrigger className="h-7 w-32 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="viewer">Görüntüleyici</SelectItem>
                      <SelectItem value="editor">Düzenleyici</SelectItem>
                    </SelectContent>
                  </Select>
                  <button
                    onClick={() => handleRemove(share.id)}
                    className="text-gray-300 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
