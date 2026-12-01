import { LupaSandiForm } from "./lupa-sandi-form";

export default function LupaSandiPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-1 text-xl font-semibold text-primary-800">Lupa Kata Sandi</h1>
      <p className="mb-4 text-sm text-slate-500">
        Kami mengirim kode verifikasi ke email akunmu, lalu kamu membuat kata sandi baru.
      </p>
      <LupaSandiForm />
    </div>
  );
}