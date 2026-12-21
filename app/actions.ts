'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { sql } from '@/lib/db';
import { AUTH_COOKIE, authToken } from '@/lib/auth';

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
  const kategori = d.kategori.trim() || null;
  try {
    if (d.id) {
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
