'use client';

import { useState } from 'react';
import type { RiwayatTabungan, Tabungan, Transaksi } from '@/lib/data';
import { rp, rupiah, tanggalPendek } from '@/lib/format';
import TabunganModal from './TabunganModal';
import TransaksiModal from './TransaksiModal';

export type BarisTabungan = RiwayatTabungan & { saldo: number };

type Modal = { tipe: 'tabungan'; data: Tabungan | null } | { tipe: 'catatan'; data: Transaksi };

export default function TabunganView({ rows, total, kategori }: { rows: BarisTabungan[]; total: number; kategori: string[] }) {
  const [modal, setModal] = useState<Modal | null>(null);
  const tambah = () => setModal({ tipe: 'tabungan', data: null });
  const ubah = (r: RiwayatTabungan) => {
    if (r.tabungan_id) {
      setModal({
        tipe: 'tabungan',
        data: {
          id: r.tabungan_id,
          tanggal: r.tanggal,
          keterangan: r.ket_tabungan,
          jenis: r.jenis,
          jumlah: r.jumlah,
          transaksi_id: r.transaksi_id,
        },
      });
    } else if (r.transaksi_id) {
      // dicatat langsung dari menu Catatan
      setModal({
        tipe: 'catatan',
        data: {
          id: r.transaksi_id,
          tanggal: r.tanggal,
          keterangan: r.keterangan ?? '',
          kategori: 'Tabungan',
          jenis: r.jenis === 'setor' ? 'keluar' : 'masuk',
          jumlah: r.jumlah,
        },
      });
    }
  };
  const ket = (r: RiwayatTabungan) => r.keterangan || (r.jenis === 'setor' ? 'Setor tabungan' : 'Ambil tabungan');
  const key = (r: RiwayatTabungan) => `${r.tabungan_id ?? 'x'}-${r.transaksi_id ?? 'x'}`;
  const asal = (r: RiwayatTabungan) => (r.tabungan_id ? null : 'dari Catatan');

  return (
    <>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-head" style={{ padding: '18px 20px 0' }}>
          <div className="card-title">Riwayat Tabungan ({rows.length})</div>
          <button className="btn btn-primary header-actions" onClick={tambah}>
            + Tambah Tabungan
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="empty-state">
            <div className="emoji">🐷</div>
            <h3>Belum ada tabungan</h3>
            <p>Sisihkan uang dan catat di sini.</p>
            <button className="btn btn-primary" onClick={tambah}>+ Tambah Tabungan</button>
          </div>
        ) : (
          <>
            <div className="tx-table" style={{ padding: 20 }}>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Tanggal</th>
                      <th>Keterangan</th>
                      <th className="num">Setor (Rp)</th>
                      <th className="num">Ambil (Rp)</th>
                      <th className="num">Saldo Tabungan (Rp)</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={key(r)} onDoubleClick={() => ubah(r)}>
                        <td className="no">{i + 1}</td>
                        <td className="tgl">{tanggalPendek(r.tanggal)}</td>
                        <td className="ket">
                          {ket(r)}
                          {r.transaksi_id && (
                            <span
                              className="badge badge-neutral"
                              style={{ marginLeft: 8 }}
                              title={r.tabungan_id ? 'Ikut tercatat di menu Catatan' : 'Dicatat dari menu Catatan dengan kategori Tabungan'}
                            >
                              {r.tabungan_id ? 'tercatat' : 'dari Catatan'}
                            </span>
                          )}
                        </td>
                        <td className="num in-val">{r.jenis === 'setor' ? rupiah(r.jumlah) : ''}</td>
                        <td className="num out-val">{r.jenis === 'ambil' ? rupiah(r.jumlah) : ''}</td>
                        <td className="num saldo-val">{rupiah(r.saldo)}</td>
                        <td className="aksi">
                          <button className="btn btn-ghost btn-sm" onClick={() => ubah(r)}>✎ Ubah</button>
                        </td>
                      </tr>
                    ))}
                    <tr className="tbl-footer">
                      <td></td>
                      <td colSpan={4}>TOTAL TABUNGAN</td>
                      <td className="num saldo-val">{rupiah(total)}</td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="tx-list" style={{ padding: '14px 12px 4px' }}>
              <div className="tx-items" style={{ marginBottom: 14 }}>
                {[...rows].reverse().map((r) => (
                  <button className="tx-item" key={key(r)} onClick={() => ubah(r)}>
                    <div className={`tx-dot ${r.jenis === 'setor' ? 'in' : 'out'}`}>{r.jenis === 'setor' ? '+' : '−'}</div>
                    <div className="tx-body">
                      <div className="tx-ket">{ket(r)}</div>
                      <div className="tx-meta">
                        {tanggalPendek(r.tanggal)}
                        {asal(r) && ` · ${asal(r)}`}
                      </div>
                    </div>
                    <div className={`tx-amt ${r.jenis === 'setor' ? 'in' : 'out'}`}>
                      {r.jenis === 'setor' ? '+' : '−'}{rupiah(r.jumlah)}
                      <small>Saldo {rp(r.saldo)}</small>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <button className="fab" onClick={tambah} aria-label="Tambah tabungan">
        + Tabungan
      </button>

      {modal?.tipe === 'tabungan' && <TabunganModal data={modal.data} onClose={() => setModal(null)} />}
      {modal?.tipe === 'catatan' && (
        <TransaksiModal data={modal.data} kategori={kategori} bulan={null} onClose={() => setModal(null)} />
      )}
    </>
  );
}
