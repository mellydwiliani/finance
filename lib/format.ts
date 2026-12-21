export const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function rupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n);
}

export function rp(n: number) {
  return (n < 0 ? '-Rp ' : 'Rp ') + rupiah(Math.abs(n));
}

/** '2026-12-18' -> '18 Des 2026' */
export function tanggalPendek(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${BULAN[m - 1].slice(0, 3)} ${y}`;
}

/** '2026-12' -> 'Desember 2026' */
export function namaBulan(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return `${BULAN[m - 1]} ${y}`;
}

/** Tanggal hari ini (zona Asia/Jakarta) dalam format YYYY-MM-DD */
export function hariIni() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

export function geserBulan(ym: string, delta: number) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
