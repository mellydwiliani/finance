'use client';

import { useState } from 'react';
import type { Tabungan } from '@/lib/data';
import { rp, rupiah, tanggalPendek } from '@/lib/format';
import TabunganModal from './TabunganModal';

export type BarisTabungan = Tabungan & { saldo: number };

export default function TabunganView({ rows, total }: { rows: BarisTabungan[]; total: number }) {
  const [modal, setModal] = useState<{ data: Tabungan | null } | null>(null);
  const tambah = () => setModal({ data: null });
  const ubah = (t: Tabungan) => setModal({ data: t });
  const ket = (r: Tabungan) => r.keterangan || (r.jenis === 'setor' ? 'Setor tabungan' : 'Ambil tabungan');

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
                      <tr key={r.id} onDoubleClick={() => ubah(r)}>
                        <td className="no">{i + 1}</td>
                        <td className="tgl">{tanggalPendek(r.tanggal)}</td>
                        <td className="ket">
                          {ket(r)}
                          {r.transaksi_id && (
                            <span className="badge badge-neutral" style={{ marginLeft: 8 }} title="Ikut tercatat di menu Catatan">
                              tercatat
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
                  <button className="tx-item" key={r.id} onClick={() => ubah(r)}>
                    <div className={`tx-dot ${r.jenis === 'setor' ? 'in' : 'out'}`}>{r.jenis === 'setor' ? '+' : '−'}</div>
                    <div className="tx-body">
                      <div className="tx-ket">{ket(r)}</div>
                      <div className="tx-meta">{tanggalPendek(r.tanggal)}</div>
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

      {modal && <TabunganModal data={modal.data} onClose={() => setModal(null)} />}
    </>
  );
}
