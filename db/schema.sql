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
