// src/app/about/page.tsx
import Link from "next/link";
import { HardDrive, Shield, Cloud, Database, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            Uygulamaya Dön
          </Link>
        </div>

        <div className="bg-gradient-to-br from-navy-700 to-navy-800 rounded-2xl p-8 text-white shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center">
              <HardDrive className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Mini Drive</h1>
              <p className="text-blue-200 text-sm">BTÖ-303 Ara Uygulama 6</p>
            </div>
          </div>
          <p className="text-blue-100 leading-relaxed">
            Mini Drive, kullanıcıların dosyalarını bulut ortamında güvenli biçimde saklamasını,
            düzenlemesini ve başkalarıyla paylaşmasını sağlayan modern bir dosya yönetim platformudur.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cloud className="h-5 w-5 text-blue-500" />
              Depolama Servisi Tercihi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 leading-relaxed">
              Mini Drive, dosya içeriklerini Supabase Storage üzerinde saklar. Supabase; PostgreSQL
              veri tabanı, kimlik doğrulama ve özel bulut dosya depolama hizmetlerini tek platformda
              sunması, Next.js ile kolay entegre edilebilmesi ve güvenlik politikalarını desteklemesi
              nedeniyle tercih edilmiştir.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4 text-green-500" />
                Güvenlik Mimarisi
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-1">
              <p>• Magic bytes ile gerçek dosya türü doğrulama</p>
              <p>• Row Level Security (RLS) ile satır bazlı erişim</p>
              <p>• Private Storage bucket ve kısa süreli Signed URL</p>
              <p>• Sunucu tarafında atomik kota rezervasyonu</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="h-4 w-4 text-purple-500" />
                Teknoloji Yığını
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-1">
              <p>• Next.js App Router + TypeScript</p>
              <p>• Tailwind CSS + Radix UI</p>
              <p>• Supabase Auth, PostgreSQL &amp; Storage</p>
              <p>• Vercel Production Deployment</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
