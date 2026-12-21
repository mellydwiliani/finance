'use client';

import { useRouter } from 'next/navigation';

export default function TahunSelect({ tahun, pilihan }: { tahun: number; pilihan: number[] }) {
  const router = useRouter();
  return (
    <select
      aria-label="Pilih tahun"
      value={tahun}
      style={{ width: 'auto', minWidth: 120 }}
      onChange={(e) => router.replace(`/ringkasan?tahun=${e.target.value}`)}
    >
      {pilihan.map((t) => (
        <option key={t} value={t}>Tahun {t}</option>
      ))}
    </select>
  );
}
