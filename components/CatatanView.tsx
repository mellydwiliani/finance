'use client';

import { useState } from 'react';
import type { Transaksi } from '@/lib/data';
import { rp, rupiah, tanggalPendek } from '@/lib/format';
import TransaksiModal from './TransaksiModal';

export type Baris = Transaksi & { saldo: number | null };

type Props = {
  rows: Baris[];
  saldoAwal: number | null;
  totalMasuk: number;
  totalKeluar: number;
  kategori: string[];
  bulan: string | null;
};

export default function CatatanView({ rows, saldoAwal, totalMasuk, totalKeluar, kategori, bulan }: Props) {
  const [modal, setModal] = useState<{ data: Transaksi | null } | null>(null);
  const tampilSaldo = saldoAwal !== null;

  // Kelompokkan per tanggal untuk tampilan HP (terbaru di atas)
  const perHari: { tanggal: string; items: Baris[] }[] = [];
  for (const r of [...rows].reverse()) {
    const last = perHari[perHari.length - 1];
    if (last && last.tanggal === r.tanggal) last.items.push(r);
    else perHari.push({ tanggal: r.tanggal, items: [r] });
  }

  const tambah = () => setModal({ data: null });
  const ubah = (t: Transaksi) => setModal({ data: t });

  return (
    <>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-head" style={{ padding: '18px 20px 0' }}>
          <div className="card-title">Daftar Catatan ({rows.length})</div>
          <button className="btn btn-primary header-actions" onClick={tambah}>
            + Tambah Catatan
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="empty-state">
            <div className="emoji">📝</div>
            <h3>Belum ada catatan</h3>
            <p>Mulai catat uang masuk atau keluar kamu.</p>
            <button className="btn btn-primary" onClick={tambah}>+ Tambah Catatan</button>
          </div>
        ) : (
          <>
            {/* ── Desktop: tabel seperti Excel ── */}
            <div className="tx-table" style={{ padding: 20 }}>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Tanggal</th>
                      <th>Keterangan</th>
                      <th>Kategori</th>
                      <th className="num">Masuk (Rp)</th>
                      <th className="num">Keluar (Rp)</th>
                      {tampilSaldo && <th className="num">Saldo (Rp)</th>}
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tampilSaldo && bulan && (
                      <tr className="row-opening">
                        <td className="no"></td>
                        <td colSpan={5}>Saldo awal</td>
                        <td className="num saldo-val">{rupiah(saldoAwal!)}</td>
                        <td></td>
                      </tr>
                    )}
                    {rows.map((r, i) => (
                      <tr key={r.id} onDoubleClick={() => ubah(r)}>
                        <td className="no">{i + 1}</td>
                        <td className="tgl">{tanggalPendek(r.tanggal)}</td>
                        <td className="ket">{r.keterangan}</td>
                        <td>{r.kategori && <span className="badge badge-neutral">{r.kategori}</span>}</td>
                        <td className="num in-val">{r.jenis === 'masuk' ? rupiah(r.jumlah) : ''}</td>
                        <td className="num out-val">{r.jenis === 'keluar' ? rupiah(r.jumlah) : ''}</td>
                        {tampilSaldo && <td className="num saldo-val">{rupiah(r.saldo ?? 0)}</td>}
                        <td className="aksi">
                          <button className="btn btn-ghost btn-sm" onClick={() => ubah(r)} title="Ubah">
                            ✎ Ubah
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="tbl-footer">
                      <td></td>
                      <td colSpan={3}>TOTAL</td>
                      <td className="num in-val">{rupiah(totalMasuk)}</td>
                      <td className="num out-val">{rupiah(totalKeluar)}</td>
                      {tampilSaldo && (
                        <td className="num saldo-val">{rupiah(saldoAwal! + totalMasuk - totalKeluar)}</td>
                      )}
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-muted" style={{ fontSize: 11, marginTop: 8 }}>
                Tips: klik dua kali pada baris untuk mengubah.
              </p>
            </div>

            {/* ── HP: daftar kartu per tanggal ── */}
            <div className="tx-list" style={{ padding: '14px 12px 4px' }}>
              {perHari.map((g) => {
                const net = g.items.reduce((s, r) => s + (r.jenis === 'masuk' ? r.jumlah : -r.jumlah), 0);
                return (
                  <div className="tx-day" key={g.tanggal}>
                    <div className="tx-day-head">
                      <span>{tanggalPendek(g.tanggal)}</span>
                      <span className="mono">{net >= 0 ? '+' : '−'}{rupiah(Math.abs(net))}</span>
                    </div>
                    <div className="tx-items">
                      {g.items.map((r) => (
                        <button className="tx-item" key={r.id} onClick={() => ubah(r)}>
                          <div className={`tx-dot ${r.jenis === 'masuk' ? 'in' : 'out'}`}>
                            {r.jenis === 'masuk' ? '↓' : '↑'}
                          </div>
                          <div className="tx-body">
                            <div className="tx-ket">{r.keterangan}</div>
                            <div className="tx-meta">{r.kategori || (r.jenis === 'masuk' ? 'Uang masuk' : 'Uang keluar')}</div>
                          </div>
                          <div className={`tx-amt ${r.jenis === 'masuk' ? 'in' : 'out'}`}>
                            {r.jenis === 'masuk' ? '+' : '−'}{rupiah(r.jumlah)}
                            {r.saldo !== null && <small>Saldo {rp(r.saldo)}</small>}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <button className="fab" onClick={tambah} aria-label="Tambah catatan">
        + Tambah
      </button>

      {modal && (
        <TransaksiModal
          data={modal.data}
          kategori={kategori}
          bulan={bulan}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
