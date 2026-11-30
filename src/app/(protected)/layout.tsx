// src/app/(protected)/layout.tsx
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, storage_used, storage_quota")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar
        storageUsed={profile?.storage_used ?? 0}
        storageQuota={profile?.storage_quota ?? 20971520}
        userEmail={profile?.email ?? user.email ?? ""}
        userName={profile?.full_name ?? user.email ?? "Kullanıcı"}
      />
      <main className="flex-1 ml-64 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
