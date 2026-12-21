'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { logout } from '@/app/actions';

const MENU = [
  { href: '/', label: 'Catatan', icon: '▤' },
  { href: '/tabungan', label: 'Tabungan', icon: '◎' },
  { href: '/ringkasan', label: 'Ringkasan', icon: '▧' },
];

function Logo() {
  return (
    <div className="logo-mark">
      <div className="logo-icon">K</div>
      <span className="logo-text">Keuangan</span>
    </div>
  );
}

export default function Sidebar({ authEnabled }: { authEnabled: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <header className="topbar">
        <Logo />
        <button className="menu-btn" aria-label="Buka menu" onClick={() => setOpen(true)}>
          ☰
        </button>
      </header>

      <div className={`sidebar-backdrop ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <Logo />
          <div className="logo-sub">Catatan Uang</div>
        </div>

        <nav className="nav">
          <div className="nav-group">
            <div className="nav-label">Menu</div>
            {MENU.map((m) => (
              <Link key={m.href} href={m.href} className={pathname === m.href ? 'active' : ''}>
                <span className="nav-icon">{m.icon}</span>
                {m.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-currency">
            Mata Uang: <strong>IDR (Rp)</strong>
          </div>
          {authEnabled && (
            <form action={logout}>
              <button className="btn btn-ghost btn-sm" type="submit">Keluar</button>
            </form>
          )}
        </div>
      </aside>
    </>
  );
}
