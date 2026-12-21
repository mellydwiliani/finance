import { Pool, types, type PoolClient } from 'pg';

// DATE -> string 'YYYY-MM-DD' (hindari geser zona waktu), NUMERIC -> number
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1700, (v) => parseFloat(v));
types.setTypeParser(20, (v) => parseInt(v, 10));

const globalForDb = globalThis as unknown as { pool?: Pool; schemaReady?: Promise<void> };

/**
 * Cari alamat database. Integrasi Vercel (Neon/Supabase) bisa memberi nama berbeda,
 * mis. DATABASE_URL, POSTGRES_URL, atau dengan awalan: STORAGE_DATABASE_URL.
 */
export function databaseUrl() {
  const env = process.env;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.POSTGRES_URL) return env.POSTGRES_URL;
  const key =
    Object.keys(env).find((k) => k.endsWith('_DATABASE_URL') && !k.includes('UNPOOLED')) ??
    Object.keys(env).find((k) => k.endsWith('_POSTGRES_URL'));
  return key ? env[key] : undefined;
}

function createPool() {
  const url = databaseUrl();
  if (!url) throw new Error('DATABASE_URL belum diisi. Lihat file .env.example');
  const isLocal = /@(localhost|127\.0\.0\.1)/.test(url);
  return new Pool({
    connectionString: url,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 5,
  });
}

export function getPool() {
  if (!globalForDb.pool) globalForDb.pool = createPool();
  return globalForDb.pool;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS transaksi (
  id          SERIAL PRIMARY KEY,
  tanggal     DATE NOT NULL,
  keterangan  TEXT NOT NULL,
  kategori    VARCHAR(100),
  jenis       VARCHAR(10) NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
  jumlah      NUMERIC(15, 2) NOT NULL CHECK (jumlah > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_transaksi_tanggal ON transaksi (tanggal);
CREATE TABLE IF NOT EXISTS tabungan (
  id            SERIAL PRIMARY KEY,
  tanggal       DATE NOT NULL,
  keterangan    TEXT,
  jenis         VARCHAR(10) NOT NULL CHECK (jenis IN ('setor', 'ambil')),
  jumlah        NUMERIC(15, 2) NOT NULL CHECK (jumlah > 0),
  transaksi_id  INTEGER REFERENCES transaksi (id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tabungan_tanggal ON tabungan (tanggal);
`;

/** Membuat tabel otomatis saat pertama kali dipakai. */
function ensureSchema() {
  if (!globalForDb.schemaReady) {
    globalForDb.schemaReady = getPool()
      .query(SCHEMA)
      .then(() => undefined)
      .catch((err) => {
        globalForDb.schemaReady = undefined;
        throw err;
      });
  }
  return globalForDb.schemaReady;
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  await ensureSchema();
  const res = await getPool().query(text, params);
  return res.rows as T[];
}


/** Jalankan beberapa query sebagai satu transaksi database (semua berhasil atau batal semua). */
export async function withTransaction<T>(fn: (q: <R = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<R[]>) => Promise<T>) {
  await ensureSchema();
  const client: PoolClient = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(async (text, params = []) => (await client.query(text, params)).rows);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
