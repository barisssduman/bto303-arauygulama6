// src/app/(auth)/register/page.tsx
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { HardDrive, Mail, Lock, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { registerAction, type AuthFormState } from "@/app/actions/auth";

const initialState: AuthFormState = {};

export default function RegisterPage() {
  const [state, formAction, isPending] = useActionState(registerAction, initialState);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-navy-700 flex items-center justify-center shadow-lg mb-3">
            <HardDrive className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Mini Drive</h1>
          <p className="text-sm text-gray-500 mt-1">Ücretsiz 20 MB bulut depolama alanı</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Hesap Oluştur</CardTitle>
            <CardDescription>
              Bilgilerinizi girerek hemen başlayın.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              {state.error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
                  {state.error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="fullName">Ad Soyad</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Adınız Soyadınız"
                    className="pl-9"
                    required
                  />
                </div>
                {state.fieldErrors?.fullName && (
                  <p className="text-xs text-red-500">{state.fieldErrors.fullName[0]}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">E-posta</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="ornek@email.com"
                    className="pl-9"
                    required
                  />
                </div>
                {state.fieldErrors?.email && (
                  <p className="text-xs text-red-500">{state.fieldErrors.email[0]}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Şifre</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="En az 8 karakter, 1 büyük harf, 1 rakam"
                    className="pl-9"
                    required
                  />
                </div>
                {state.fieldErrors?.password && (
                  <p className="text-xs text-red-500">{state.fieldErrors.password[0]}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Şifre Tekrar</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <Button type="submit" variant="primary" className="w-full" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Kayıt yapılıyor...
                  </>
                ) : (
                  "Kayıt Ol"
                )}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm text-gray-500">
              Zaten hesabınız var mı?{" "}
              <Link href="/login" className="text-blue-600 font-medium hover:underline">
                Giriş Yap
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
