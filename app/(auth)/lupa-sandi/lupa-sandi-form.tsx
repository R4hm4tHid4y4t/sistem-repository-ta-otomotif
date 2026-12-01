"use client";

import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { validasiPassword } from "@/lib/password";

type Langkah = "email" | "kode" | "selesai";

function terjemahkan(pesan: string) {
  const p = pesan.toLowerCase();
  if (p.includes("expired") || p.includes("invalid")) return "Kode salah atau sudah kedaluwarsa. Periksa kodenya, atau minta kode baru.";
  if (p.includes("rate limit") || p.includes("security purposes") || p.includes("seconds")) return "Terlalu sering meminta kode. Tunggu sekitar 1 menit lalu coba lagi.";
  if (p.includes("different from the old")) return "Kata sandi baru harus berbeda dari kata sandi lama.";
  if (p.includes("weak") || p.includes("password should")) return "Kata sandi belum memenuhi syarat keamanan.";
  return "Terjadi kesalahan. Coba lagi beberapa saat lagi.";
}

const inputCls = "w-full rounded-lg border border-slate-300 px-3 py-2";

export function LupaSandiForm() {
  const supabase = createClient();
  const [langkah, setLangkah] = useState<Langkah>("email");
  const [email, setEmail] = useState("");
  const [kode, setKode] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [tunggu, setTunggu] = useState(0);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (tunggu <= 0) return;
    const t = setTimeout(() => setTunggu((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [tunggu]);

  function emailValid() {
    return /^\S+@\S+\.\S+$/.test(email.trim());
  }

  function kirimKode() {
    setError(null);
    setInfo(null);
    if (!emailValid()) return setError("Isi alamat email yang valid.");
    startTransition(async () => {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (err) {
        setError(terjemahkan(err.message));
        return;
      }
      setLangkah("kode");
      setTunggu(60);
      setInfo("Jika email terdaftar, kode telah dikirim. Periksa kotak masuk dan folder spam. Kode berlaku 10 menit.");
    });
  }

  function sudahPunyaKode() {
    setError(null);
    setInfo(null);
    if (!emailValid()) return setError("Isi alamat email yang valid.");
    setLangkah("kode");
  }

  function ganti(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{6,10}$/.test(kode.trim())) return setError("Kode terdiri dari angka (6 digit).");
    const pesanSandi = validasiPassword(baru);
    if (pesanSandi) return setError(pesanSandi);
    if (baru !== ulang) return setError("Konfirmasi kata sandi tidak sama.");

    startTransition(async () => {
      const { error: errKode } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: kode.trim(),
        type: "recovery",
      });
      if (errKode) {
        setError(terjemahkan(errKode.message));
        return;
      }
      const { error: errSandi } = await supabase.auth.updateUser({ password: baru });
      await supabase.auth.signOut();
      if (errSandi) {
        setKode("");
        setError(`${terjemahkan(errSandi.message)} Kode tadi sudah terpakai, silakan minta kode baru.`);
        return;
      }
      setLangkah("selesai");
    });
  }

  if (langkah === "selesai") {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.</p>
        <a href="/login" className="block rounded-lg bg-accent-500 py-2 text-center font-medium text-white hover:bg-accent-600">Masuk</a>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
      {error && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">{error}</p>}
      {info && <p className="rounded-lg bg-primary-50 p-2 text-sm text-primary-700">{info}</p>}

      {langkah === "email" && (
        <>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-primary-800">Email akun</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@gmail.com" className={inputCls} />
          </label>
          <button onClick={kirimKode} disabled={isPending} className="w-full rounded-lg bg-accent-500 py-2 font-medium text-white hover:bg-accent-600 disabled:opacity-50">
            {isPending ? "Mengirim..." : "Kirim Kode"}
          </button>
          <button type="button" onClick={sudahPunyaKode} className="w-full text-sm text-primary-700 hover:underline">
            Saya sudah punya kode
          </button>
          <a href="/login" className="block text-center text-sm text-slate-500 hover:underline">Kembali ke halaman masuk</a>
        </>
      )}

      {langkah === "kode" && (
        <form onSubmit={ganti} className="space-y-3">
          <p className="text-sm text-slate-500">Email: <strong>{email.trim()}</strong></p>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-primary-800">Kode dari email</span>
            <input value={kode} onChange={(e) => setKode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="6 digit" className={`${inputCls} tracking-widest`} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-primary-800">Kata sandi baru</span>
            <input type="password" value={baru} onChange={(e) => setBaru(e.target.value)} className={inputCls} />
            <span className="mt-1 block text-xs text-slate-500">Minimal 8 karakter, memuat huruf besar, huruf kecil, angka, dan simbol.</span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-primary-800">Ulangi kata sandi baru</span>
            <input type="password" value={ulang} onChange={(e) => setUlang(e.target.value)} className={inputCls} />
          </label>
          <button disabled={isPending} className="w-full rounded-lg bg-accent-500 py-2 font-medium text-white hover:bg-accent-600 disabled:opacity-50">
            {isPending ? "Memproses..." : "Ganti Kata Sandi"}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button type="button" onClick={kirimKode} disabled={tunggu > 0 || isPending} className="text-primary-700 hover:underline disabled:text-slate-400 disabled:no-underline">
              Kirim ulang kode{tunggu > 0 ? ` (${tunggu} dtk)` : ""}
            </button>
            <button type="button" onClick={() => { setLangkah("email"); setError(null); setInfo(null); }} className="text-slate-500 hover:underline">
              Ganti email
            </button>
          </div>
        </form>
      )}
    </div>
  );
}