import type { Metadata } from 'next';
import Link from 'next/link';
import { getKategori, getSaldoSebelum, getTotalTabungan, getTransaksi } from '@/lib/data';
import { parseFilter } from '@/lib/params';
import { namaBulan, rp } from '@/lib/format';
import Toolbar from '@/components/Toolbar';
import CatatanView, { type Baris } from '@/components/CatatanView';

export const metadata: Metadata = { title: 'Catatan' };
export const dynamic = 'force-dynamic';

export default async function CatatanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filter = parseFilter(await searchParams);
  const difilter = Boolean(filter.q || filter.jenis);

  let rows, saldoAwal, kategori, tabungan;
  try {
    [rows, saldoAwal, kategori, tabungan] = await Promise.all([
      getTransaksi(filter),
      getSaldoSebelum(filter.bulan),
      getKategori(),
      getTotalTabungan(),
    ]);
  } catch (e) {
    console.error(e);
    return (
      <div className="card">
        <div className="alert alert-error">Tidak bisa terhubung ke database.</div>
        <p className="text-muted" style={{ fontSize: 13 }}>
          Pastikan <code>DATABASE_URL</code> sudah diisi dengan benar (lihat <code>.env.example</code>).
        </p>
      </div>
    );
  }

  let saldo = saldoAwal;
  let masuk = 0;
  let keluar = 0;
  const baris: Baris[] = rows.map((r) => {
    if (r.jenis === 'masuk') masuk += r.jumlah;
    else keluar += r.jumlah;
    saldo += r.jenis === 'masuk' ? r.jumlah : -r.jumlah;
    return { ...r, saldo: difilter ? null : saldo };
  });
  const periode = filter.bulan ? namaBulan(filter.bulan) : 'Semua waktu';
  const hasil = difilter ? masuk - keluar : saldo;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Catatan Keuangan</h1>
          <p>Uang masuk &amp; keluar · {periode}</p>
        </div>
      </div>

      {/* Saldo akhir: kartu utama, paling besar */}
      <div className="saldo-hero">
        <div className="saldo-hero-main">
          <div className="saldo-hero-label">{difilter ? 'Selisih (hasil filter)' : 'Saldo Akhir'}</div>
          <div className={`saldo-hero-value ${hasil < 0 ? 'negative' : ''}`}>{rp(hasil)}</div>
          <div className="saldo-hero-sub">
            {difilter ? 'Uang masuk − uang keluar dari catatan yang tampil' : `Sisa uang · ${periode}`}
          </div>
        </div>
        <Link href="/tabungan" className="saldo-hero-side">
          <span className="saldo-hero-label">Tabungan</span>
          <span className="saldo-hero-tab">{rp(tabungan)}</span>
          <span className="saldo-hero-sub">Lihat tabungan ›</span>
        </Link>
      </div>

      <div className={`stats ${difilter ? 'two' : 'three'}`}>
        {!difilter && (
          <div className="stat-card">
            <div className="stat-label">Saldo Awal</div>
            <div className={`stat-value ${saldoAwal < 0 ? 'negative' : ''}`}>{rp(saldoAwal)}</div>
            <div className="stat-sub">{filter.bulan ? 'Sisa bulan lalu' : '—'}</div>
          </div>
        )}
        <div className="stat-card in">
          <div className="stat-label">Uang Masuk</div>
          <div className="stat-value positive">{rp(masuk)}</div>
          <div className="stat-sub">{rows.filter((r) => r.jenis === 'masuk').length} catatan</div>
        </div>
        <div className="stat-card out">
          <div className="stat-label">Uang Keluar</div>
          <div className="stat-value negative">{rp(keluar)}</div>
          <div className="stat-sub">{rows.filter((r) => r.jenis === 'keluar').length} catatan</div>
        </div>
      </div>

      <Toolbar bulan={filter.bulan} q={filter.q} jenis={filter.jenis} />

      <CatatanView
        rows={baris}
        saldoAwal={difilter ? null : saldoAwal}
        totalMasuk={masuk}
        totalKeluar={keluar}
        kategori={kategori}
        bulan={filter.bulan}
      />
    </>
  );
}
