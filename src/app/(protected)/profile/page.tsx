// src/app/(protected)/profile/page.tsx
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { ProfileForm } from "@/components/profile/profile-form";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (
    <>
      <Topbar title="Profil" />
      <ProfileForm
        fullName={profile?.full_name ?? ""}
        email={profile?.email ?? user.email ?? ""}
        storageUsed={profile?.storage_used ?? 0}
        storageQuota={profile?.storage_quota ?? 20971520}
      />
    </>
  );
}
