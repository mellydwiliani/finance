import type { Filter } from './data';
import { hariIni } from './format';

type SP = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export function parseFilter(sp: SP): Filter {
  const b = first(sp.bulan);
  const bulan = b === 'semua' ? null : /^\d{4}-(0[1-9]|1[0-2])$/.test(b) ? b : hariIni().slice(0, 7);
  const j = first(sp.jenis);
  return {
    bulan,
    q: first(sp.q).trim().slice(0, 100),
    jenis: j === 'masuk' || j === 'keluar' ? j : '',
  };
}
