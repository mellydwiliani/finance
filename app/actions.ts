'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { sql, withTransaction } from '@/lib/db';
import { AUTH_COOKIE, authToken } from '@/lib/auth';
import { SQL_TOTAL_TABUNGAN } from '@/lib/data';

export type SimpanInput = {
  id?: number;
  tanggal: string;
  keterangan: string;
  kategori: string;
  jenis: string;
  jumlah: number;
};

export type HasilAksi = { ok: true } | { ok: false, error: string };

function validasi(d: SimpanInput): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal)) return 'Tanggal tidak valid.';
  if (!d.keterangan.trim()) return 'Keterangan wajib diisi.';
  if (d.keterangan.length > 500) return 'Keterangan terlalu panjang.';
  if (d.kategori.length > 100) return 'Kategori maksimal 100 karakter.';
  if (d.jenis !== 'masuk' && d.jenis !== 'keluar') return 'Pilih jenis: uang masuk atau keluar.';
  if (!Number.isFinite(d.jumlah) || d.jumlah <= 0) return 'Jumlah harus lebih dari 0.';
  if (d.jumlah >= 1e13) return 'Jumlah terlalu besar.';
  return null;
}

export async function simpanTransaksi(d: SimpanInput): Promise<HasilAksi> {
  const error = validasi(d);
  if (error) return { ok: false, error };
  const kat = d.kategori.trim();
  const kategori = kat.toLowerCase() === 'tabungan' ? 'Tabungan' : kat || null;
  try {
    if (d.id) {
      const [linked] = await sql(`SELECT 1 FROM tabungan WHERE transaksi_id = $1`, [d.id]);
      if (linked) return { ok: false, error: 'Catatan ini dibuat dari menu Tabungan. Ubah lewat menu Tabungan.' };
      await sql(
        `UPDATE transaksi
            SET tanggal = $1, keterangan = $2, kategori = $3, jenis = $4, jumlah = $5, updated_at = NOW()
          WHERE id = $6`,
        [d.tanggal, d.keterangan.trim(), kategori, d.jenis, d.jumlah, d.id],
      );
    } else {
      await sql(
        `INSERT INTO transaksi (tanggal, keterangan, kategori, jenis, jumlah) VALUES ($1, $2, $3, $4, $5)`,
        [d.tanggal, d.keterangan.trim(), kategori, d.jenis, d.jumlah],
      );
    }
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'Gagal menyimpan ke database.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function hapusTransaksi(id: number): Promise<HasilAksi> {
  try {
    const [linked] = await sql(`SELECT 1 FROM tabungan WHERE transaksi_id = $1`, [id]);
    if (linked) return { ok: false, error: 'Catatan ini dibuat dari menu Tabungan. Hapus lewat menu Tabungan.' };
    await sql(`DELETE FROM transaksi WHERE id = $1`, [id]);
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'Gagal menghapus.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  const expected = process.env.APP_PASSWORD;
  const password = String(form.get('password') ?? '');
  if (!expected) redirect('/');
  if (password !== expected) return 'Password salah.';
  const jar = await cookies();
  jar.set(AUTH_COOKIE, await authToken(expected), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect('/');
}

export async function logout() {
  const jar = await cookies();
  jar.delete(AUTH_COOKIE);
  redirect('/login');
}

// ── Tabungan ────────────────────────────────────────────────────

export type SimpanTabunganInput = {
  id?: number;
  tanggal: string;
  keterangan: string;
  jenis: string;
  jumlah: number;
  /** true = ikut dicatat di Catatan (setor = uang keluar, ambil = uang masuk) */
  catat: boolean;
};

class GagalValidasi extends Error {}

export async function simpanTabungan(d: SimpanTabunganInput): Promise<HasilAksi> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal)) return { ok: false, error: 'Tanggal tidak valid.' };
  if (d.jenis !== 'setor' && d.jenis !== 'ambil') return { ok: false, error: 'Pilih setor atau ambil.' };
  if (!Number.isFinite(d.jumlah) || d.jumlah <= 0) return { ok: false, error: 'Jumlah harus lebih dari 0.' };
  if (d.jumlah >= 1e13) return { ok: false, error: 'Jumlah terlalu besar.' };
  if (d.keterangan.length > 500) return { ok: false, error: 'Keterangan terlalu panjang.' };

  const keterangan = d.keterangan.trim() || null;
  const ketCatatan = keterangan ?? (d.jenis === 'setor' ? 'Setor ke tabungan' : 'Ambil dari tabungan');
  const jenisCatatan = d.jenis === 'setor' ? 'keluar' : 'masuk';

  try {
    await withTransaction(async (q) => {
      let transaksiId: number | null = null;
      if (d.id) {
        const [lama] = await q<{ transaksi_id: number | null }>(
          `SELECT transaksi_id FROM tabungan WHERE id = $1 FOR UPDATE`,
          [d.id],
        );
        if (!lama) throw new GagalValidasi('Data tabungan tidak ditemukan.');
        transaksiId = lama.transaksi_id;
      }

      // Saldo tabungan tidak boleh minus (hitung tanpa data yang sedang diubah)
      const [{ total }] = await q<{ total: number }>(`SELECT ${SQL_TOTAL_TABUNGAN} AS total`, [
        d.id ?? null,
        transaksiId,
      ]);
      const sesudah = total + (d.jenis === 'setor' ? d.jumlah : -d.jumlah);
      if (sesudah < 0) {
        throw new GagalValidasi(
          `Saldo tabungan tidak cukup. Saldo tabungan: Rp ${new Intl.NumberFormat('id-ID').format(total)}.`,
        );
      }

      if (d.catat) {
        if (transaksiId) {
          await q(
            `UPDATE transaksi SET tanggal = $1, keterangan = $2, kategori = 'Tabungan', jenis = $3, jumlah = $4,
                    updated_at = NOW() WHERE id = $5`,
            [d.tanggal, ketCatatan, jenisCatatan, d.jumlah, transaksiId],
          );
        } else {
          const [baru] = await q<{ id: number }>(
            `INSERT INTO transaksi (tanggal, keterangan, kategori, jenis, jumlah)
             VALUES ($1, $2, 'Tabungan', $3, $4) RETURNING id`,
            [d.tanggal, ketCatatan, jenisCatatan, d.jumlah],
          );
          transaksiId = baru.id;
        }
      } else if (transaksiId) {
        await q(`DELETE FROM transaksi WHERE id = $1`, [transaksiId]);
        transaksiId = null;
      }

      if (d.id) {
        await q(
          `UPDATE tabungan SET tanggal = $1, keterangan = $2, jenis = $3, jumlah = $4, transaksi_id = $5,
                  updated_at = NOW() WHERE id = $6`,
          [d.tanggal, keterangan, d.jenis, d.jumlah, transaksiId, d.id],
        );
      } else {
        await q(
          `INSERT INTO tabungan (tanggal, keterangan, jenis, jumlah, transaksi_id) VALUES ($1, $2, $3, $4, $5)`,
          [d.tanggal, keterangan, d.jenis, d.jumlah, transaksiId],
        );
      }
    });
  } catch (e) {
    if (e instanceof GagalValidasi) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: 'Gagal menyimpan ke database.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function hapusTabungan(id: number): Promise<HasilAksi> {
  try {
    await withTransaction(async (q) => {
      const [lama] = await q<{ transaksi_id: number | null }>(
        `DELETE FROM tabungan WHERE id = $1 RETURNING transaksi_id`,
        [id],
      );
      // catatan otomatis ikut dihapus
      if (lama?.transaksi_id) await q(`DELETE FROM transaksi WHERE id = $1`, [lama.transaksi_id]);
    });
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'Gagal menghapus.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}
