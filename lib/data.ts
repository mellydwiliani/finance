import { sql } from './db';

export type Jenis = 'masuk' | 'keluar';

export type Transaksi = {
  id: number;
  tanggal: string;
  keterangan: string;
  kategori: string | null;
  jenis: Jenis;
  jumlah: number;
  /** true bila catatan ini dibuat otomatis dari menu Tabungan */
  dari_tabungan?: boolean;
};

export type Filter = {
  bulan: string | null; // 'YYYY-MM' atau null = semua
  q: string;
  jenis: Jenis | '';
};

function rangeBulan(bulan: string) {
  const [y, m] = bulan.split('-').map(Number);
  const start = `${bulan}-01`;
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return { start, next };
}

export async function getTransaksi(f: Filter) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.bulan) {
    const { start, next } = rangeBulan(f.bulan);
    params.push(start, next);
    where.push(`tanggal >= $${params.length - 1} AND tanggal < $${params.length}`);
  }
  if (f.q) {
    params.push(`%${f.q}%`);
    where.push(`(keterangan ILIKE $${params.length} OR kategori ILIKE $${params.length})`);
  }
  if (f.jenis) {
    params.push(f.jenis);
    where.push(`jenis = $${params.length}`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return sql<Transaksi>(
    `SELECT id, tanggal, keterangan, kategori, jenis, jumlah,
            EXISTS (SELECT 1 FROM tabungan tb WHERE tb.transaksi_id = transaksi.id) AS dari_tabungan
       FROM transaksi ${clause}
      ORDER BY tanggal ASC, id ASC`,
    params,
  );
}

/** Saldo sebelum bulan tertentu (untuk saldo awal) */
export async function getSaldoSebelum(bulan: string | null) {
  if (!bulan) return 0;
  const { start } = rangeBulan(bulan);
  const [row] = await sql<{ saldo: number }>(
    `SELECT COALESCE(SUM(CASE WHEN jenis = 'masuk' THEN jumlah ELSE -jumlah END), 0) AS saldo
       FROM transaksi WHERE tanggal < $1`,
    [start],
  );
  return row.saldo;
}

export async function getKategori() {
  const rows = await sql<{ kategori: string }>(
    `SELECT kategori FROM transaksi
      WHERE kategori IS NOT NULL AND kategori <> ''
      GROUP BY kategori ORDER BY COUNT(*) DESC, kategori LIMIT 100`,
  );
  return rows.map((r) => r.kategori);
}

export type RekapBulan = { bulan: number; masuk: number; keluar: number; jumlah: number };

export async function getRekapTahun(tahun: number) {
  return sql<RekapBulan>(
    `SELECT EXTRACT(MONTH FROM tanggal)::int AS bulan,
            COALESCE(SUM(jumlah) FILTER (WHERE jenis = 'masuk'), 0)  AS masuk,
            COALESCE(SUM(jumlah) FILTER (WHERE jenis = 'keluar'), 0) AS keluar,
            COUNT(*)::int AS jumlah
       FROM transaksi
      WHERE tanggal >= $1 AND tanggal < $2
      GROUP BY 1 ORDER BY 1`,
    [`${tahun}-01-01`, `${tahun + 1}-01-01`],
  );
}

export type RekapKategori = { kategori: string; jenis: Jenis; total: number; jumlah: number };

export async function getRekapKategori(tahun: number) {
  return sql<RekapKategori>(
    `SELECT COALESCE(NULLIF(kategori, ''), 'Tanpa kategori') AS kategori, jenis,
            SUM(jumlah) AS total, COUNT(*)::int AS jumlah
       FROM transaksi
      WHERE tanggal >= $1 AND tanggal < $2
      GROUP BY 1, 2 ORDER BY total DESC`,
    [`${tahun}-01-01`, `${tahun + 1}-01-01`],
  );
}

export async function getTahunTersedia() {
  const rows = await sql<{ tahun: number }>(
    `SELECT DISTINCT EXTRACT(YEAR FROM tanggal)::int AS tahun FROM transaksi ORDER BY 1 DESC`,
  );
  return rows.map((r) => r.tahun);
}

// ── Tabungan ────────────────────────────────────────────────────

export type JenisTabungan = 'setor' | 'ambil';

export type Tabungan = {
  id: number;
  tanggal: string;
  keterangan: string | null;
  jenis: JenisTabungan;
  jumlah: number;
  transaksi_id: number | null;
};

/** Kategori catatan yang dihitung sebagai tabungan (huruf besar/kecil diabaikan) */
export const KATEGORI_TABUNGAN = 'Tabungan';
export const SQL_IS_TABUNGAN = `LOWER(TRIM(COALESCE(kategori, ''))) = 'tabungan'`;

/**
 * Satu baris riwayat tabungan. Sumbernya:
 *  - menu Tabungan tanpa catatan      -> tabungan_id terisi, transaksi_id null
 *  - menu Tabungan + catatan otomatis -> keduanya terisi
 *  - menu Catatan, kategori "Tabungan" -> tabungan_id null, transaksi_id terisi
 * Uang keluar berkategori Tabungan = setor, uang masuk = ambil.
 */
export type RiwayatTabungan = {
  tabungan_id: number | null;
  transaksi_id: number | null;
  tanggal: string;
  keterangan: string | null;
  /** keterangan asli di tabel tabungan (untuk form ubah) */
  ket_tabungan: string | null;
  jenis: JenisTabungan;
  jumlah: number;
};

export async function getTabungan() {
  return sql<RiwayatTabungan>(
    `SELECT id AS tabungan_id, NULL::int AS transaksi_id, tanggal, keterangan,
            keterangan AS ket_tabungan, jenis, jumlah, created_at
       FROM tabungan WHERE transaksi_id IS NULL
     UNION ALL
     SELECT tb.id, t.id, t.tanggal, t.keterangan, tb.keterangan,
            CASE WHEN t.jenis = 'keluar' THEN 'setor' ELSE 'ambil' END, t.jumlah, t.created_at
       FROM transaksi t LEFT JOIN tabungan tb ON tb.transaksi_id = t.id
      WHERE LOWER(TRIM(COALESCE(t.kategori, ''))) = 'tabungan'
     ORDER BY tanggal ASC, created_at ASC`,
  );
}

/**
 * Total tabungan = data menu Tabungan yang tidak tercatat
 *                + catatan berkategori Tabungan (keluar = +, masuk = −).
 * Bisa mengecualikan satu data (dipakai saat mengubah).
 */
export const SQL_TOTAL_TABUNGAN = `
  (SELECT COALESCE(SUM(CASE WHEN jenis = 'setor' THEN jumlah ELSE -jumlah END), 0)
     FROM tabungan WHERE transaksi_id IS NULL AND id IS DISTINCT FROM $1)
  +
  (SELECT COALESCE(SUM(CASE WHEN jenis = 'keluar' THEN jumlah ELSE -jumlah END), 0)
     FROM transaksi WHERE ${SQL_IS_TABUNGAN} AND id IS DISTINCT FROM $2)`;

export async function getTotalTabungan() {
  const [row] = await sql<{ total: number }>(`SELECT ${SQL_TOTAL_TABUNGAN} AS total`, [null, null]);
  return row.total;
}
