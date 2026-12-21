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
  -- catatan uang keluar/masuk yang dibuat otomatis (opsional)
  transaksi_id  INTEGER REFERENCES transaksi (id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tabungan_tanggal ON tabungan (tanggal);
