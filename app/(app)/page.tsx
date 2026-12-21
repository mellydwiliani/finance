import type { Metadata } from 'next';
import { getKategori, getSaldoSebelum, getTransaksi } from '@/lib/data';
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

  let rows, saldoAwal, kategori;
  try {
    [rows, saldoAwal, kategori] = await Promise.all([
      getTransaksi(filter),
      getSaldoSebelum(filter.bulan),
      getKategori(),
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

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Catatan Keuangan</h1>
          <p>Uang masuk &amp; keluar · {periode}</p>
        </div>
      </div>

      <div className={`stats ${difilter ? 'three' : ''}`}>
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
        <div className="stat-card saldo">
          <div className="stat-label">{difilter ? 'Selisih' : 'Saldo Akhir'}</div>
          <div className={`stat-value ${(difilter ? masuk - keluar : saldo) < 0 ? 'negative' : ''}`}>
            {rp(difilter ? masuk - keluar : saldo)}
          </div>
          <div className="stat-sub">{difilter ? 'Masuk − keluar (hasil filter)' : 'Sisa uang saat ini'}</div>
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
