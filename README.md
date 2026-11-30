# Mini Drive

Mini Drive, kullanıcıların dosyalarını bulut ortamında güvenli biçimde saklamasını, düzenlemesini ve başkalarıyla paylaşmasını sağlayan modern bir bulut dosya yönetim platformudur.

> **BTÖ-303 Ara Uygulama 6** kapsamında geliştirilmiştir.

## Teknolojiler

- **Frontend & Backend:** Next.js (App Router), TypeScript, React, Tailwind CSS, Radix UI, Lucide React
- **Veri Tabanı & Kimlik Doğrulama:** Supabase Authentication, Supabase PostgreSQL (RLS), Supabase Storage (`@supabase/ssr`)
- **Doğrulama & Bildirimler:** Zod, Sonner, React Dropzone
- **Yayın:** Vercel

## Yerel Kurulum

1. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```

2. `.env.example` dosyasını `.env.local` olarak kopyalayın ve Supabase bilgilerinizi girin:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

3. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```

## Supabase Kurulumu

1. [Supabase](https://supabase.com) üzerinden yeni bir proje oluşturun.
2. **SQL Editor** bölümünde sırasıyla şu migration dosyalarını çalıştırın:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_storage_policies.sql`
3. **Storage** bölümünde `mini-drive-files` adında **Private** bir bucket oluştuğunu doğrulayın.

## Demo Hesapları Oluşturma

`.env.local` dosyanızda `SUPABASE_SERVICE_ROLE_KEY` tanımlıktan sonra aşağıdaki komutu çalıştırın:

```bash
node scripts/seed-demo.mjs
```

Bu işlem idempotenttir ve şu iki demo hesabı oluşturur:
- **Demo A:** `a@demo.com` / `Demo1234`
- **Demo B:** `b@demo.com` / `Demo1234`

## Güvenlik Mimarisi

- **Row Level Security (RLS):** Tüm tablolarda (`profiles`, `folders`, `files`, `shares`, `stars`, `recent_files`) aktif.
- **Magic Bytes Doğrulama:** Yüklenen dosyaların yalnızca uzantısı değil, gerçek dosya imzası (JPG, PNG, WEBP, PDF) sunucu tarafında kontrol edilir.
- **Atomik Kota Yönetimi:** Her kullanıcı için 20 MB kota `reserve_storage_quota` RPC fonksiyonu ile satır kilitleme (`FOR UPDATE`) kullanılarak korunur.
- **Private Storage:** Dosyalar herkese açık değildir; kısa süreli Signed URL ile erişilir.

## Vercel Yayını

1. Projeyi GitHub'a pushlayın.
2. Vercel üzerinde projeyi import edin.
3. Environment Variables bölümüne `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` ve `SUPABASE_SERVICE_ROLE_KEY` değişkenlerini ekleyin.
4. Deploy butonuna tıklayın.
