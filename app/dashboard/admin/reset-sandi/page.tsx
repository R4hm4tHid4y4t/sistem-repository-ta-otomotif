import { createClient } from "@/lib/supabase/server";
import { DaftarReset } from "./daftar-reset";

function samarkanEmail(email: string) {
  const [lokal, domain] = email.split("@");
  return domain ? `${lokal.slice(0, 2)}***@${domain}` : "***";
}

export default async function ResetSandiAdminPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, nama_lengkap, nim, nidn, email, role")
    .in("role", ["mahasiswa", "dosen"])
    .not("email", "is", null)
    .order("nama_lengkap");

  const pengguna = (data ?? []).map((p: any) => ({
    id: p.id as string,
    nama_lengkap: p.nama_lengkap as string,
    nim: (p.nim ?? null) as string | null,
    nidn: (p.nidn ?? null) as string | null,
    role: p.role as string,
    email_samar: samarkanEmail(p.email as string),
  }));

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-primary-800">Reset Kata Sandi Pengguna</h1>
      <p className="mb-4 text-sm text-slate-500">
        Mengirim kode verifikasi ke email pengguna. Kode tidak ditampilkan di sini; pengguna memasukkannya sendiri di halaman Lupa Kata Sandi.
        Dosen tanpa akun login tidak muncul di daftar ini.
      </p>
      <DaftarReset pengguna={pengguna} />
    </div>
  );
}