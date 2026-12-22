'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { geserBulan, hariIni } from '@/lib/format';

export default function Toolbar({ bulan, q, jenis }: { bulan: string | null; q: string; jenis: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [search, setSearch] = useState(q);
  const [pending, startTransition] = useTransition();

  function setParam(patch: Record<string, string>) {
    const params = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  // debounce pencarian
  useEffect(() => {
    if (search === q) return;
    const t = setTimeout(() => setParam({ q: search.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const bulanIni = hariIni().slice(0, 7);
  const exportQs = new URLSearchParams({ bulan: bulan ?? 'semua', q, jenis }).toString();

  return (
    <div className="toolbar" style={{ opacity: pending ? 0.7 : 1 }}>
      <div className="month-nav">
        <button
          className="btn btn-ghost btn-icon"
          aria-label="Bulan sebelumnya"
          onClick={() => setParam({ bulan: geserBulan(bulan ?? bulanIni, -1) })}
        >
          ‹
        </button>
        <input
          type="month"
          aria-label="Pilih bulan"
          value={bulan ?? ''}
          onChange={(e) => e.target.value && setParam({ bulan: e.target.value })}
        />
        <button
          className="btn btn-ghost btn-icon"
          aria-label="Bulan berikutnya"
          onClick={() => setParam({ bulan: geserBulan(bulan ?? bulanIni, 1) })}
        >
          ›
        </button>
        <button
          className={`btn btn-sm ${bulan ? 'btn-ghost' : 'btn-primary'}`}
          onClick={() => setParam({ bulan: bulan ? 'semua' : '' })}
          title="Tampilkan semua bulan"
        >
          Semua
        </button>
      </div>

      <input
        type="search"
        className="search"
        placeholder="Cari keterangan / kategori…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <select value={jenis} onChange={(e) => setParam({ jenis: e.target.value })} aria-label="Jenis">
        <option value="">Semua jenis</option>
        <option value="masuk">Uang masuk</option>
        <option value="keluar">Uang keluar</option>
      </select>

      <div className="spacer" />

      <a className="btn btn-ghost btn-export" href={`/api/export?${exportQs}`}>
        ⇩ Export Excel<span className="hide-sm">&nbsp;(CSV)</span>
      </a>
    </div>
  );
}
