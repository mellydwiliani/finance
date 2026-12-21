import { getTransaksi } from '@/lib/data';
import { parseFilter } from '@/lib/params';

export const dynamic = 'force-dynamic';

function cell(v: string | number) {
  const s = String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const filter = parseFilter(Object.fromEntries(url.searchParams));
  const rows = await getTransaksi(filter);

  // Pemisah ";" supaya langsung rapi saat dibuka Excel versi Indonesia
  const lines = [['No', 'Tanggal', 'Keterangan', 'Kategori', 'Masuk', 'Keluar'].join(';')];
  rows.forEach((r, i) => {
    lines.push(
      [i + 1, r.tanggal, r.keterangan, r.kategori ?? '', r.jenis === 'masuk' ? r.jumlah : '', r.jenis === 'keluar' ? r.jumlah : '']
        .map(cell)
        .join(';'),
    );
  });

  const nama = `keuangan-${filter.bulan ?? 'semua'}.csv`;
  return new Response('\uFEFF' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nama}"`,
    },
  });
}
