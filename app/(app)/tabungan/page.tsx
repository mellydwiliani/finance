import type { Metadata } from 'next';
import { getKategori, getTabungan } from '@/lib/data';
import { rp } from '@/lib/format';
import TabunganView, { type BarisTabungan } from '@/components/TabunganView';

export const metadata: Metadata = { title: 'Tabungan' };
export const dynamic = 'force-dynamic';

export default async function TabunganPage() {
  let rows, kategori;
  try {
    [rows, kategori] = await Promise.all([getTabungan(), getKategori()]);
  } catch (e) {
    console.error(e);
    return <div className="alert alert-error">Tidak bisa terhubung ke database. Periksa DATABASE_URL.</div>;
  }

  let saldo = 0;
  let setor = 0;
  let ambil = 0;
  const baris: BarisTabungan[] = rows.map((r) => {
    if (r.jenis === 'setor') setor += r.jumlah;
    else ambil += r.jumlah;
    saldo += r.jenis === 'setor' ? r.jumlah : -r.jumlah;
    return { ...r, saldo };
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Tabungan</h1>
          <p>Dari menu ini, atau dari Catatan dengan kategori &quot;Tabungan&quot;</p>
        </div>
      </div>

      <div className="saldo-hero tabungan">
        <div className="saldo-hero-main">
          <div className="saldo-hero-label">Total Tabungan</div>
          <div className="saldo-hero-value">{rp(saldo)}</div>
          <div className="saldo-hero-sub">{rows.length} kali setor / ambil</div>
        </div>
      </div>

      <div className="stats two">
        <div className="stat-card in">
          <div className="stat-label">Total Disetor</div>
          <div className="stat-value positive">{rp(setor)}</div>
          <div className="stat-sub">{rows.filter((r) => r.jenis === 'setor').length} kali</div>
        </div>
        <div className="stat-card out">
          <div className="stat-label">Total Diambil</div>
          <div className="stat-value negative">{rp(ambil)}</div>
          <div className="stat-sub">{rows.filter((r) => r.jenis === 'ambil').length} kali</div>
        </div>
      </div>

      <TabunganView rows={baris} total={saldo} kategori={kategori} />
    </>
  );
}
