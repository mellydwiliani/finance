'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { hapusTransaksi, simpanTransaksi } from '@/app/actions';
import type { Jenis, Transaksi } from '@/lib/data';
import { hariIni, rupiah } from '@/lib/format';

type Props = {
  data: Transaksi | null;
  kategori: string[];
  bulan: string | null;
  onClose: () => void;
};

/** Tanggal default: hari ini, atau tanggal 1 bila sedang melihat bulan lain */
function tanggalDefault(bulan: string | null) {
  const today = hariIni();
  if (!bulan || today.startsWith(bulan)) return today;
  return `${bulan}-01`;
}

const parseAngka = (s: string) => Number(s.replace(/[^\d]/g, '') || 0);

export default function TransaksiModal({ data, kategori, bulan, onClose }: Props) {
  const edit = Boolean(data);
  const terkunci = Boolean(data?.dari_tabungan);
  const [jenis, setJenis] = useState<Jenis>(data?.jenis ?? 'keluar');
  const [tanggal, setTanggal] = useState(data?.tanggal ?? tanggalDefault(bulan));
  const [keterangan, setKeterangan] = useState(data?.keterangan ?? '');
  const [kat, setKat] = useState(data?.kategori ?? '');
  const [jumlah, setJumlah] = useState(data ? rupiah(Math.round(data.jumlah)) : '');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ketRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  function simpan(lagi: boolean) {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const res = await simpanTransaksi({
        id: data?.id,
        tanggal,
        keterangan,
        kategori: kat,
        jenis,
        jumlah: parseAngka(jumlah),
      });
      if (!res.ok) return setError(res.error);
      if (lagi) {
        setKeterangan('');
        setJumlah('');
        setInfo('Tersimpan. Silakan isi catatan berikutnya.');
        ketRef.current?.focus();
      } else {
        onClose();
      }
    });
  }

  function hapus() {
    if (!data || !confirm(`Hapus catatan "${data.keterangan}"?`)) return;
    startTransition(async () => {
      const res = await hapusTransaksi(data.id);
      if (!res.ok) return setError(res.error);
      onClose();
    });
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <h3 id="modal-title">{edit ? 'Ubah Catatan' : 'Tambah Catatan'}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Tutup">×</button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            simpan(false);
          }}
        >
          {terkunci && (
            <div className="alert alert-warn">
              Catatan ini dibuat otomatis dari menu Tabungan. Untuk mengubah atau menghapusnya, buka{' '}
              <Link href="/tabungan" className="link">Tabungan</Link>.
            </div>
          )}
          {error && <div className="alert alert-error">{error}</div>}
          <fieldset disabled={terkunci} className="plain-fieldset">
          {info && <div className="alert alert-success">{info}</div>}

          <div className="form-group">
            <label>Jenis</label>
            <div className="jenis-toggle">
              <button type="button" className={`in ${jenis === 'masuk' ? 'active' : ''}`} onClick={() => setJenis('masuk')}>
                ↓ Uang Masuk
              </button>
              <button type="button" className={`out ${jenis === 'keluar' ? 'active' : ''}`} onClick={() => setJenis('keluar')}>
                ↑ Uang Keluar
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="jumlah">Jumlah</label>
            <div className="input-prefix">
              <span>Rp</span>
              <input
                id="jumlah"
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

          <div className="form-group">
            <label htmlFor="keterangan">Keterangan</label>
            <input
              id="keterangan"
              ref={ketRef}
              type="text"
              placeholder={jenis === 'masuk' ? 'Contoh: Gaji bulan ini' : 'Contoh: Belanja sayur'}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              maxLength={500}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tanggal">Tanggal</label>
              <input id="tanggal" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="kategori">Kategori (opsional)</label>
              <input
                id="kategori"
                type="text"
                list="daftar-kategori"
                placeholder="Makan, Transport…"
                value={kat}
                onChange={(e) => setKat(e.target.value)}
                maxLength={100}
              />
              <datalist id="daftar-kategori">
                {(kategori.includes('Tabungan') ? kategori : [...kategori, 'Tabungan']).map((k) => (
                  <option key={k} value={k} />
                ))}
              </datalist>
            </div>
          </div>

          </fieldset>

          {!terkunci && kat.trim().toLowerCase() === 'tabungan' && (
            <div className="alert alert-success" style={{ marginBottom: 0 }}>
              {jenis === 'keluar'
                ? 'Kategori Tabungan: uang ini akan masuk ke Tabungan dan mengurangi saldo.'
                : 'Kategori Tabungan: uang ini dianggap diambil dari Tabungan dan menambah saldo.'}
            </div>
          )}

          <div className="modal-footer">
            {terkunci && (
              <Link href="/tabungan" className="btn btn-primary">Buka Tabungan</Link>
            )}
            {edit && !terkunci && (
              <button type="button" className="btn btn-danger" onClick={hapus} disabled={pending} style={{ marginRight: 'auto' }}>
                Hapus
              </button>
            )}
            {!edit && (
              <button type="button" className="btn btn-ghost" onClick={() => simpan(true)} disabled={pending}>
                Simpan &amp; Tambah Lagi
              </button>
            )}
            {!terkunci && (
              <button type="submit" className="btn btn-primary" disabled={pending}>
                {pending ? 'Menyimpan…' : 'Simpan'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
