'use client';

import { useEffect, useState, useTransition } from 'react';
import { hapusTabungan, simpanTabungan } from '@/app/actions';
import type { JenisTabungan, Tabungan } from '@/lib/data';
import { hariIni, rupiah } from '@/lib/format';

const parseAngka = (s: string) => Number(s.replace(/[^\d]/g, '') || 0);

export default function TabunganModal({ data, onClose }: { data: Tabungan | null; onClose: () => void }) {
  const edit = Boolean(data);
  const [jenis, setJenis] = useState<JenisTabungan>(data?.jenis ?? 'setor');
  const [tanggal, setTanggal] = useState(data?.tanggal ?? hariIni());
  const [keterangan, setKeterangan] = useState(data?.keterangan ?? '');
  const [jumlah, setJumlah] = useState(data ? rupiah(Math.round(data.jumlah)) : '');
  const [catat, setCatat] = useState(data ? Boolean(data.transaksi_id) : true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  function simpan() {
    setError(null);
    startTransition(async () => {
      const res = await simpanTabungan({ id: data?.id, tanggal, keterangan, jenis, jumlah: parseAngka(jumlah), catat });
      if (!res.ok) return setError(res.error);
      onClose();
    });
  }

  function hapus() {
    if (!data) return;
    const pesan = data.transaksi_id
      ? 'Hapus data tabungan ini? Catatan uang keluar/masuk yang terkait juga ikut terhapus.'
      : 'Hapus data tabungan ini?';
    if (!confirm(pesan)) return;
    startTransition(async () => {
      const res = await hapusTabungan(data.id);
      if (!res.ok) return setError(res.error);
      onClose();
    });
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="tab-title">
        <div className="modal-header">
          <h3 id="tab-title">{edit ? 'Ubah Tabungan' : 'Tambah Tabungan'}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Tutup">×</button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            simpan();
          }}
        >
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label>Jenis</label>
            <div className="jenis-toggle">
              <button type="button" className={`in ${jenis === 'setor' ? 'active' : ''}`} onClick={() => setJenis('setor')}>
                + Setor
              </button>
              <button type="button" className={`out ${jenis === 'ambil' ? 'active' : ''}`} onClick={() => setJenis('ambil')}>
                − Ambil
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tab-jumlah">Nominal</label>
            <div className="input-prefix">
              <span>Rp</span>
              <input
                id="tab-jumlah"
                type="text"
                inputMode="numeric"
                className="input-amount"
                placeholder="0"
                value={jumlah}
                onChange={(e) => {
                  const n = parseAngka(e.target.value);
                  setJumlah(n ? rupiah(n) : '');
                }}
                autoFocus={!edit}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tab-tanggal">Tanggal</label>
              <input id="tab-tanggal" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="tab-ket">Keterangan (opsional)</label>
              <input
                id="tab-ket"
                type="text"
                placeholder={jenis === 'setor' ? 'Contoh: Sisihkan gaji' : 'Contoh: Beli HP'}
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                maxLength={500}
              />
            </div>
          </div>

          <label className="check-row">
            <input type="checkbox" checked={catat} onChange={(e) => setCatat(e.target.checked)} />
            <span>
              {jenis === 'setor'
                ? 'Catat juga sebagai uang keluar di Catatan (saldo berkurang)'
                : 'Catat juga sebagai uang masuk di Catatan (saldo bertambah)'}
            </span>
          </label>

          <div className="modal-footer">
            {edit && (
              <button type="button" className="btn btn-danger" onClick={hapus} disabled={pending} style={{ marginRight: 'auto' }}>
                Hapus
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={pending}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
