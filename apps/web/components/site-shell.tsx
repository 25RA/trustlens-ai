'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { fetchHealth, type HealthResponse } from '@/lib/api';

const navItems: { href: Route; label: string; isPreview?: boolean }[] = [
  { href: '/', label: 'Overview' },
  { href: '/dashboard', label: 'Dashboard', isPreview: true },
  { href: '/sellers', label: 'Sellers', isPreview: true },
  { href: '/products', label: 'Products', isPreview: true },
  { href: '/alerts', label: 'Alerts', isPreview: true },
];

type ConnectionState =
  | { state: 'checking' }
  | { state: 'ready'; health: HealthResponse }
  | { state: 'degraded'; health: HealthResponse }
  | { state: 'offline' };

function Trustmark() {
  return (
    <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-[16px] bg-[linear-gradient(145deg,#0f172a_0%,#202f47_100%)] shadow-[0_12px_24px_rgba(15,23,42,0.16)] ring-1 ring-white/10">
      <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M32 8L46 13.2V28.4C46 37.1 40.8 45.1 32 49.5C23.2 45.1 18 37.1 18 28.4V13.2L32 8Z"
          stroke="rgba(255,255,255,0.96)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M24 31.5L30.3 37.8L40.5 25.8"
          stroke="rgba(255,255,255,0.96)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [connection, setConnection] = useState<ConnectionState>({ state: 'checking' });

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((health) => {
        if (health.model_ready) {
          setConnection({ state: 'ready', health });
        } else {
          setConnection({ state: 'degraded', health });
        }
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setConnection({ state: 'offline' });
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const statusBadge = (() => {
    switch (connection.state) {
      case 'ready':
        return {
          dotClass: 'bg-emerald-600 shadow-[0_0_0_4px_rgba(5,150,105,0.14)]',
          text: 'API Ready',
          textClass: 'text-emerald-800',
        };
      case 'degraded':
        return {
          dotClass: 'bg-amber-500 shadow-[0_0_0_4px_rgba(245,158,11,0.16)]',
          text: 'Model Unavailable',
          textClass: 'text-amber-800',
        };
      case 'offline':
        return {
          dotClass: 'bg-red-500 shadow-[0_0_0_4px_rgba(239,68,68,0.14)]',
          text: 'API Offline',
          textClass: 'text-red-800',
        };
      default:
        return {
          dotClass: 'bg-slate-400',
          text: 'Checking API',
          textClass: 'text-slate-600',
        };
    }
  })();

  return (
    <div className="min-h-screen bg-[#f6f2ed] text-slate-800">
      <header className="sticky top-0 z-40 border-b border-[#e7dfd6] bg-[#f6f2ed]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Trustmark />
            <div className="leading-none">
              <div className="text-[10px] font-bold uppercase tracking-[0.28em] text-slate-500">TrustLens AI</div>
              <div className="mt-1 text-base font-semibold tracking-[-0.03em] text-slate-900">Review intelligence</div>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1.5 rounded-full border border-[#e7dfd6] bg-white/85 p-1.5 shadow-[0_8px_22px_rgba(15,23,42,0.03)] md:flex"
          >
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                    isActive
                      ? 'bg-[#111827] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#f3eee9] hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.isPreview && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        isActive ? 'bg-white/15 text-slate-200' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Preview
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <div
              role="status"
              aria-live="polite"
              className="hidden items-center gap-2 rounded-full border border-[#e7dfd6] bg-white px-3 py-1.5 sm:flex"
            >
              <span className={`h-2 w-2 rounded-full ${statusBadge.dotClass}`} />
              <span className={`text-xs font-semibold ${statusBadge.textClass}`}>{statusBadge.text}</span>
            </div>

            <Link
              href="/#review-analyzer"
              className="hidden rounded-full bg-[#111827] px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(17,24,39,0.12)] transition hover:bg-[#1f2937] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 sm:inline-flex"
            >
              Scan review
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e7dfd6] bg-white text-slate-700 transition hover:bg-[#f3eee9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 md:hidden"
            >
              {mobileOpen ? (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="border-t border-[#e7dfd6] bg-white/95 px-4 py-4 md:hidden"
          >
            <div className="mb-3 flex items-center gap-2 rounded-full border border-[#e7dfd6] bg-[#f8f6f3] px-3 py-1.5 w-fit">
              <span className={`h-2 w-2 rounded-full ${statusBadge.dotClass}`} />
              <span className={`text-xs font-semibold ${statusBadge.textClass}`}>{statusBadge.text}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium transition ${
                      isActive ? 'bg-[#111827] text-white' : 'text-slate-700 hover:bg-[#f3eee9]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.isPreview && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isActive ? 'bg-white/15 text-slate-200' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Preview
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main>{children}</main>
    </div>
  );
}
