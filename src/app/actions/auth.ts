"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { z } from "zod";

const registerSchema = z.object({
  fullName: z.string().min(2, "Ad soyad en az 2 karakter olmalıdır"),
  email: z.string().email("Geçerli bir e-posta adresi giriniz"),
  password: z
    .string()
    .min(8, "Şifre en az 8 karakter olmalıdır")
    .regex(/[A-Z]/, "Şifre en az bir büyük harf içermelidir")
    .regex(/[0-9]/, "Şifre en az bir rakam içermelidir"),
  confirmPassword: z.string(),
});

export type AuthFormState = {
  error?: string;
  success?: boolean;
  fieldErrors?: Record<string, string[]>;
};

export async function registerAction(
  prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const raw = {
    fullName: formData.get("fullName") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    confirmPassword: formData.get("confirmPassword") as string,
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  if (raw.password !== raw.confirmPassword) {
    return { error: "Şifreler eşleşmiyor" };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: raw.email,
    password: raw.password,
    options: {
      data: { full_name: raw.fullName },
    },
  });

  if (error) {
    if (error.message.includes("already registered") || error.message.includes("already been registered")) {
      return { error: "Bu e-posta adresi zaten kayıtlı" };
    }
    return { error: "Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin." };
  }

  if (!data.user) {
    return { error: "Kayıt sırasında beklenmeyen bir hata oluştu" };
  }

  // Create profile record
  await supabase.from("profiles").upsert({
    id: data.user.id,
    full_name: raw.fullName,
    email: raw.email,
  });

  redirect("/dashboard");
}

export async function loginAction(
  prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "E-posta ve şifre gereklidir" };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (
      error.message.includes("Invalid login credentials") ||
      error.message.includes("invalid credentials")
    ) {
      return { error: "E-posta veya şifre hatalı" };
    }
    return { error: "Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin." };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateProfileAction(
  prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const fullName = formData.get("fullName") as string;

  if (!fullName || fullName.trim().length < 2) {
    return { error: "Ad soyad en az 2 karakter olmalıdır" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Oturum süresi dolmuş. Lütfen tekrar giriş yapın." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName.trim() })
    .eq("id", user.id);

  if (error) {
    return { error: "Profil güncellenirken bir hata oluştu" };
  }

  return { success: true };
}

export async function deleteAccountAction(): Promise<AuthFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Oturum bulunamadı" };
  }

  const admin = createAdminClient();

  try {
    // 1. Get all files to delete from storage
    const { data: files } = await supabase
      .from("files")
      .select("storage_path")
      .eq("owner_id", user.id);

    // 2. Delete all storage files
    if (files && files.length > 0) {
      const paths = files.map((f) => f.storage_path);
      await admin.storage.from("mini-drive-files").remove(paths);
    }

    // 3. Delete all database records (cascade via foreign key)
    await admin.from("files").delete().eq("owner_id", user.id);
    await admin.from("folders").delete().eq("owner_id", user.id);
    await admin.from("shares").delete().eq("owner_id", user.id);
    await admin.from("stars").delete().eq("user_id", user.id);
    await admin.from("recent_files").delete().eq("user_id", user.id);
    await admin.from("profiles").delete().eq("id", user.id);

    // 4. Delete auth user
    await admin.auth.admin.deleteUser(user.id);
  } catch (err) {
    console.error("Account deletion error:", err);
    return { error: "Hesap silinirken bir hata oluştu" };
  }

  redirect("/login");
}
