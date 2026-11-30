// scripts/seed-demo.mjs
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local manually if running directly
try {
  const envFile = readFileSync(resolve(process.cwd(), ".env.local"), "utf-8");
  for (const line of envFile.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
} catch {
  // ignore
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("HATA: NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlanmalıdır.");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensureUser(email, password, fullName) {
  const { data: list } = await admin.auth.admin.listUsers();
  let user = list?.users?.find((u) => u.email === email);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    user = data.user;
    console.log(`Kullanıcı oluşturuldu: ${email}`);
  } else {
    console.log(`Kullanıcı zaten mevcut: ${email}`);
  }

  await admin.from("profiles").upsert({
    id: user.id,
    full_name: fullName,
    email,
  });

  return user;
}

async function seed() {
  console.log("Demo seed başlatılıyor...");

  const userA = await ensureUser("a@demo.com", "Demo1234", "Demo Kullanıcı A");
  const userB = await ensureUser("b@demo.com", "Demo1234", "Demo Kullanıcı B");

  // Create 2-level nested folders for User A
  let { data: rootFolder } = await admin
    .from("folders")
    .select("*")
    .eq("owner_id", userA.id)
    .eq("name", "Projelerim")
    .is("parent_id", null)
    .is("deleted_at", null)
    .single();

  if (!rootFolder) {
    const { data } = await admin
      .from("folders")
      .insert({ name: "Projelerim", owner_id: userA.id, parent_id: null })
      .select()
      .single();
    rootFolder = data;
  }

  let { data: subFolder } = await admin
    .from("folders")
    .select("*")
    .eq("owner_id", userA.id)
    .eq("name", "BTÖ-303")
    .eq("parent_id", rootFolder.id)
    .is("deleted_at", null)
    .single();

  if (!subFolder) {
    const { data } = await admin
      .from("folders")
      .insert({ name: "BTÖ-303", owner_id: userA.id, parent_id: rootFolder.id })
      .select()
      .single();
    subFolder = data;
  }

  // Upload a sample PDF for User A
  const samplePdfContent = Buffer.from(
    "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF",
    "utf-8"
  );
  const sampleFileName = "ornek-rapor.pdf";

  const { data: existingFile } = await admin
    .from("files")
    .select("*")
    .eq("owner_id", userA.id)
    .eq("name", sampleFileName)
    .eq("folder_id", subFolder.id)
    .is("deleted_at", null)
    .single();

  if (!existingFile) {
    const fileId = crypto.randomUUID();
    const storagePath = `${userA.id}/${fileId}.pdf`;

    const { error: uploadErr } = await admin.storage
      .from("mini-drive-files")
      .upload(storagePath, samplePdfContent, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (!uploadErr) {
      await admin.from("files").insert({
        id: fileId,
        name: sampleFileName,
        mime_type: "application/pdf",
        size: samplePdfContent.length,
        owner_id: userA.id,
        folder_id: subFolder.id,
        storage_path: storagePath,
      });
      await admin.rpc("sync_storage_used", { p_user_id: userA.id });
      console.log("Örnek PDF dosyası yüklendi.");
    }
  }

  // Share rootFolder from User A to User B
  await admin.from("shares").upsert(
    {
      item_type: "folder",
      item_id: rootFolder.id,
      owner_id: userA.id,
      shared_with: userB.id,
      permission: "editor",
    },
    { onConflict: "item_type,item_id,shared_with" }
  );

  console.log("Demo seed başarıyla tamamlandı!");
}

seed().catch((err) => {
  console.error("Seed hatası:", err);
  process.exit(1);
});
