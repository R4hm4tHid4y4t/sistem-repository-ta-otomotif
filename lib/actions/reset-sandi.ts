"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as buatKlienPublik } from "@supabase/supabase-js";

function samarkanEmail(email: string) {
  const [lokal, domain] = email.split("@");
  return domain ? `${lokal.slice(0, 2)}***@${domain}` : "***";
}

export async function kirimKodeResetAdmin(userId: string): Promise<{ error?: string; sukses?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Harus login." };

  const { data: pemanggil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (pemanggil?.role !== "admin") return { error: "Hanya admin yang boleh melakukan ini." };

  const { data: target } = await supabase
    .from("profiles")
    .select("email, role, nama_lengkap")
    .eq("id", userId)
    .single();
  if (!target) return { error: "Pengguna tidak ditemukan." };
  if (target.role !== "mahasiswa" && target.role !== "dosen") {
    return { error: "Hanya akun mahasiswa dan dosen yang dapat direset dari sini." };
  }
  if (!target.email) return { error: "Pengguna ini tidak punya email atau akun login." };

  // Klien polos tanpa sesi: tidak menyentuh sesi admin
  const klien = buatKlienPublik(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await klien.auth.resetPasswordForEmail(target.email);
  if (error) {
    console.error("kirimKodeResetAdmin gagal:", error);
    if (error.status === 429 || /rate limit|security purposes|seconds/i.test(error.message)) {
      return { error: "Terlalu sering meminta kode untuk pengguna ini. Tunggu sekitar 1 menit, atau lebih lama bila batas email per jam tercapai." };
    }
    return { error: "Gagal mengirim kode. Periksa pengaturan SMTP di Supabase." };
  }

  // Catatan aktivitas (upaya terbaik: bila kolom tabel log berbeda, baris ini diabaikan)
  await supabase.from("log_aktivitas").insert({
    user_id: user.id,
    aksi: "reset_sandi",
    deskripsi: `Admin mengirim kode reset kata sandi ke ${target.nama_lengkap}`,
  });

  return {
    sukses: `Kode dikirim ke ${samarkanEmail(target.email)}. Minta pengguna membuka halaman Lupa Kata Sandi dan memilih "Saya sudah punya kode".`,
  };
}