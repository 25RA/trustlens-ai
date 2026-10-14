import Link from 'next/link';
import type { ReactNode } from 'react';

const navItems = [
  { href: '/', label: 'Overview' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/sellers', label: 'Sellers' },
  { href: '/products', label: 'Products' },
  { href: '/alerts', label: 'Alerts' }
];

function Trustmark() {
  return (
    <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-[20px] bg-[linear-gradient(145deg,#0f172a_0%,#202f47_100%)] shadow-[0_18px_32px_rgba(15,23,42,0.18)] ring-1 ring-white/10">
      <div className="absolute inset-0 rounded-[20px] border border-white/5" />
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-label="TrustLens mark" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M32 8L46 13.2V28.4C46 37.1 40.8 45.1 32 49.5C23.2 45.1 18 37.1 18 28.4V13.2L32 8Z" stroke="rgba(255,255,255,0.96)" strokeWidth="2.8" strokeLinejoin="round"/>
        <path d="M24 31.5L30.3 37.8L40.5 25.8" stroke="rgba(255,255,255,0.96)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#4c8dff] text-[8px] font-bold text-white">T</span>
    </div>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f2ed] text-slate-800">
      <header className="sticky top-0 z-40 border-b border-[#e7dfd6] bg-[#f6f2ed]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-6 py-4">
          <Link href="/" className="flex items-center gap-3.5">
            <Trustmark />
            <div className="leading-none">
              <div className="text-[10px] font-bold uppercase tracking-[0.32em] text-slate-500">TrustLens</div>
              <div className="mt-1.5 text-[1.05rem] font-medium tracking-[-0.04em] text-slate-800">Review intelligence</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 rounded-full border border-[#e7dfd6] bg-white/80 p-1.5 shadow-[0_8px_22px_rgba(15,23,42,0.02)] md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href as any}
                className="rounded-full px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-[#f3eee9] hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-[#e7dfd6] bg-white px-2.5 py-1.5 md:flex">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4c8dff] shadow-[0_0_0_5px_rgba(76,141,255,0.12)]" />
              <span className="text-xs font-semibold text-slate-600">Live</span>
            </div>
            <Link
              href="/dashboard"
              className="rounded-full bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_14px_26px_rgba(17,24,39,0.12)] transition hover:-translate-y-0.5 hover:bg-[#1b2233]"
            >
              Launch app
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
}
