// src/components/profile/profile-form.tsx
"use client";

import { useActionState, useEffect, useTransition } from "react";
import { toast } from "sonner";
import { User, Mail, Trash2, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { updateProfileAction, deleteAccountAction, type AuthFormState } from "@/app/actions/auth";
import { StorageCard } from "@/components/dashboard/storage-card";

interface ProfileFormProps {
  fullName: string;
  email: string;
  storageUsed: number;
  storageQuota: number;
}

const initialState: AuthFormState = {};

export function ProfileForm({
  fullName,
  email,
  storageUsed,
  storageQuota,
}: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(updateProfileAction, initialState);
  const [isDeleting, startDelete] = useTransition();

  useEffect(() => {
    if (state.success) toast.success("Profil güncellendi");
    if (state.error) toast.error(state.error);
  }, [state]);

  const handleDeleteAccount = () => {
    startDelete(async () => {
      const res = await deleteAccountAction();
      if (res?.error) {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Profil ve Ayarlar</h1>
        <p className="text-sm text-gray-500 mt-1">
          Hesap bilgilerinizi ve depolama kotanızı yönetin.
        </p>
      </div>

      <StorageCard used={storageUsed} quota={storageQuota} />

      <Card>
        <CardHeader>
          <CardTitle>Kişisel Bilgiler</CardTitle>
          <CardDescription>Ad soyad bilgilerinizi güncelleyebilirsiniz.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Ad Soyad</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="fullName"
                  name="fullName"
                  defaultValue={fullName}
                  className="pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">E-posta</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="email"
                  value={email}
                  disabled
                  className="pl-9 bg-gray-50"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" disabled={isPending} className="gap-2">
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Değişiklikleri Kaydet
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-red-100">
        <CardHeader>
          <CardTitle className="text-red-600">Tehlikeli Bölge</CardTitle>
          <CardDescription>
            Hesabınızı sildiğinizde tüm dosyalarınız, klasörleriniz ve paylaşımlarınız kalıcı olarak silinir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={isDeleting} className="gap-2">
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Hesabımı Sil
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Hesabınızı silmek istediğinize emin misiniz?</AlertDialogTitle>
                <AlertDialogDescription>
                  Bu işlem geri alınamaz. Tüm verileriniz kalıcı olarak silinecektir.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>İptal</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteAccount}>
                  Evet, Hesabımı Sil
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
