"use client";

import { useState, useTransition } from "react";
import { kirimKodeResetAdmin } from "@/lib/actions/reset-sandi";

type Pengguna = {
  id: string;
  nama_lengkap: string;
  nim: string | null;
  nidn: string | null;
  role: string;
  email_samar: string;
};

export function DaftarReset({ pengguna }: { pengguna: Pengguna[] }) {
  const [q, setQ] = useState("");
  const [hasil, setHasil] = useState<Record<string, { error?: string; sukses?: string }>>({});
  const [sedang, setSedang] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const kata = q.trim().toLowerCase();
  const cocok = pengguna.filter(
    (p) => !kata || [p.nama_lengkap, p.nim, p.nidn].some((v) => (v ?? "").toLowerCase().includes(kata))
  );
  const tampil = cocok.slice(0, 50);

  function kirim(p: Pengguna) {
    if (!window.confirm(`Kirim kode reset kata sandi ke ${p.nama_lengkap}?`)) return;
    setSedang(p.id);
    startTransition(async () => {
      const r = await kirimKodeResetAdmin(p.id);
      setHasil((h) => ({ ...h, [p.id]: r }));
      setSedang(null);
    });
  }

  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari nama, NIM, atau NIDN"
        className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2"
      />
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        {tampil.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
            <div>
              <p className="font-medium text-primary-800">{p.nama_lengkap}</p>
              <p className="text-xs text-slate-500">
                {p.role === "dosen" ? `Dosen · NIDN ${p.nidn ?? "-"}` : `Mahasiswa · NIM ${p.nim ?? "-"}`} · {p.email_samar}
              </p>
              {hasil[p.id]?.error && <p className="mt-1 text-xs text-amber-700">{hasil[p.id].error}</p>}
              {hasil[p.id]?.sukses && <p className="mt-1 text-xs text-green-700">{hasil[p.id].sukses}</p>}
            </div>
            <button
              onClick={() => kirim(p)}
              disabled={sedang === p.id}
              className="rounded-lg border border-primary-600 px-3 py-1.5 text-sm text-primary-700 hover:bg-primary-50 disabled:opacity-50"
            >
              {sedang === p.id ? "Mengirim..." : "Kirim kode reset"}
            </button>
          </li>
        ))}
        {tampil.length === 0 && <li className="p-3 text-sm text-slate-500">Tidak ada pengguna yang cocok.</li>}
      </ul>
      {cocok.length > tampil.length && (
        <p className="mt-2 text-xs text-slate-400">Menampilkan 50 dari {cocok.length} pengguna. Persempit pencarian untuk melihat yang lain.</p>
      )}
    </div>
  );
}