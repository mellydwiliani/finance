import type { Metadata } from 'next';
import Link from 'next/link';
import { getRekapKategori, getRekapTahun, getSaldoSebelum, getTahunTersedia, type RekapKategori } from '@/lib/data';
import { BULAN, hariIni, rp, rupiah } from '@/lib/format';
import TahunSelect from '@/components/TahunSelect';

export const metadata: Metadata = { title: 'Ringkasan' };
export const dynamic = 'force-dynamic';

function DaftarKategori({ items, jenis }: { items: RekapKategori[]; jenis: 'in' | 'out' }) {
  if (items.length === 0) return <p className="text-muted" style={{ fontSize: 13 }}>Belum ada data.</p>;
  const max = Math.max(...items.map((i) => i.total));
  const total = items.reduce((s, i) => s + i.total, 0);
  return (
    <div className="bar-list">
      {items.map((i) => (
        <div className="bar-item" key={i.kategori}>
          <div className="bar-head">
            <strong>{i.kategori}</strong>
            <span>
              {rp(i.total)} · {Math.round((i.total / total) * 100)}%
            </span>
          </div>
          <div className="bar-track">
            <div className={`bar-fill ${jenis}`} style={{ width: `${(i.total / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function RingkasanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const tahunIni = Number(hariIni().slice(0, 4));
  const t = Number(Array.isArray(sp.tahun) ? sp.tahun[0] : sp.tahun);
  const tahun = Number.isInteger(t) && t > 1900 && t < 3000 ? t : tahunIni;

  let rekap, kategori, saldoAwal, tahunList;
  try {
    [rekap, kategori, saldoAwal, tahunList] = await Promise.all([
      getRekapTahun(tahun),
      getRekapKategori(tahun),
      getSaldoSebelum(`${tahun}-01`),
      getTahunTersedia(),
    ]);
  } catch (e) {
    console.error(e);
    return <div className="alert alert-error">Tidak bisa terhubung ke database. Periksa DATABASE_URL.</div>;
  }
  if (!tahunList.includes(tahun)) tahunList = [...tahunList, tahun].sort((a, b) => b - a);

  const masuk = rekap.reduce((s, r) => s + r.masuk, 0);
  const keluar = rekap.reduce((s, r) => s + r.keluar, 0);
  let saldo = saldoAwal;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Ringkasan</h1>
          <p>Rekap uang masuk &amp; keluar per bulan · Tahun {tahun}</p>
        </div>
        <TahunSelect tahun={tahun} pilihan={tahunList} />
      </div>

      <div className="stats three">
        <div className="stat-card in">
          <div className="stat-label">Masuk {tahun}</div>
          <div className="stat-value positive">{rp(masuk)}</div>
        </div>
        <div className="stat-card out">
          <div className="stat-label">Keluar {tahun}</div>
          <div className="stat-value negative">{rp(keluar)}</div>
        </div>
        <div className="stat-card saldo">
          <div className="stat-label">Saldo Akhir {tahun}</div>
          <div className={`stat-value ${saldoAwal + masuk - keluar < 0 ? 'negative' : ''}`}>
            {rp(saldoAwal + masuk - keluar)}
          </div>
          <div className="stat-sub">Saldo awal tahun {rp(saldoAwal)}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Rekap per Bulan</div>
        <div className="tbl-wrap">
          <table className="ringkasan-table">
            <thead>
              <tr>
                <th>Bulan</th>
                <th className="num">Masuk (Rp)</th>
                <th className="num">Keluar (Rp)</th>
                <th className="num">Selisih (Rp)</th>
                <th className="num">Saldo (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {BULAN.map((nama, idx) => {
                const r = rekap.find((x) => x.bulan === idx + 1);
                const m = r?.masuk ?? 0;
                const k = r?.keluar ?? 0;
                saldo += m - k;
                const ym = `${tahun}-${String(idx + 1).padStart(2, '0')}`;
                return (
                  <tr key={nama} className={r ? '' : 'muted'}>
                    <td>
                      {r ? <Link className="link" href={`/?bulan=${ym}`}>{nama}</Link> : nama}
                      {r && <span className="text-muted" style={{ fontSize: 11 }}> · {r.jumlah} catatan</span>}
                    </td>
                    <td className="num in-val">{m ? rupiah(m) : '–'}</td>
                    <td className="num out-val">{k ? rupiah(k) : '–'}</td>
                    <td className={`num ${m - k < 0 ? 'out-val' : ''}`}>{r ? rupiah(m - k) : '–'}</td>
                    <td className="num saldo-val">{rupiah(saldo)}</td>
                  </tr>
                );
              })}
              <tr className="tbl-footer">
                <td>TOTAL</td>
                <td className="num in-val">{rupiah(masuk)}</td>
                <td className="num out-val">{rupiah(keluar)}</td>
                <td className="num">{rupiah(masuk - keluar)}</td>
                <td className="num saldo-val">{rupiah(saldoAwal + masuk - keluar)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Pengeluaran per Kategori</div>
          <DaftarKategori items={kategori.filter((k) => k.jenis === 'keluar')} jenis="out" />
        </div>
        <div className="card">
          <div className="card-title">Pemasukan per Kategori</div>
          <DaftarKategori items={kategori.filter((k) => k.jenis === 'masuk')} jenis="in" />
        </div>
      </div>
    </>
  );
}
