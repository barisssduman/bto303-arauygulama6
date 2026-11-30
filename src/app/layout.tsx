// src/app/layout.tsx
import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mini Drive — Bulut Dosya Yönetimi",
  description:
    "Mini Drive, kullanıcıların dosyalarını bulut ortamında güvenli biçimde saklamasını, düzenlemesini ve başkalarıyla paylaşmasını sağlayan modern bir dosya yönetim platformudur.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              borderRadius: "10px",
              border: "1px solid #e5e7eb",
            },
          }}
        />
      </body>
    </html>
  );
}
