'use client';

import { PreviewBanner } from '@/components/preview-banner';
import { downloadCsv } from '@/lib/csv';

const riskRows = [
  { product: 'NoiseCanceller Pro', risk: 'High', score: 92, label: 'Suspicious' },
  { product: 'AeroSmart Bottle', risk: 'Medium', score: 68, label: 'Needs review' },
  { product: 'PixelFold Stand', risk: 'Low', score: 14, label: 'Likely genuine' },
];

const metricCards = [
  { label: 'Flagged products', value: '1,284', delta: 'Sample' },
  { label: 'Suspicious reviews', value: '48,920', delta: 'Sample' },
  { label: 'Active seller clusters', value: '213', delta: 'Sample' },
];

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <PreviewBanner section="Dashboard" />

      <section className="premium-surface mb-8 overflow-hidden rounded-[28px] p-6 md:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-slate-500">Operations preview</p>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-[-0.05em] text-slate-900 md:text-5xl">
              Marketplace trust dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-full border border-[#e5e0d9] bg-[#f8f6f3] px-3 py-1.5 text-[11px] font-semibold text-slate-600">
              Sample UI layout
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'trustlens-dashboard-sample.csv',
                  riskRows.map((row) => ({
                    product: row.product,
                    risk: row.risk,
                    score: row.score,
                    status: row.label,
                  })),
                  { isSampleData: true },
                )
              }
              className="rounded-full bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_14px_24px_rgba(17,24,39,0.12)] transition hover:bg-[#1f2937] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Export sample CSV
            </button>
          </div>
        </div>
      </section>

      <section className="mb-8 grid gap-4 md:grid-cols-3">
        {metricCards.map((card) => (
          <div key={card.label} className="metric-stat rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">{card.label}</span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                {card.delta}
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <span className="text-3xl font-semibold tracking-[-0.05em] text-slate-900">{card.value}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="mb-8 grid gap-4 lg:grid-cols-[1.45fr_0.75fr]">
        <div className="premium-surface rounded-[28px] p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Risk overview</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-slate-900">Integrity pulse</h2>
            </div>
            <span className="metric-pill neutral">Preview</span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              ['Review burst', '23%', 'Sample metric'],
              ['Seller anomaly', '61', 'Sample metric'],
              ['Graph cluster', '8.4', 'Sample metric'],
            ].map(([label, value, meta]) => (
              <div key={label} className="rounded-[20px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</div>
                <div className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-slate-900">{value}</div>
                <div className="mt-2 text-xs font-medium text-slate-500">{meta}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="premium-surface rounded-[28px] p-6">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Risk score</p>
            <span className="metric-pill warning">Sample</span>
          </div>
          <div className="mt-6 flex items-center justify-center">
            <div className="signal-ring">
              <span className="signal-ring-label">72</span>
            </div>
          </div>
          <div className="mt-6 space-y-3 text-sm text-slate-600">
            <div className="flex items-center justify-between">
              <span>Trust</span>
              <strong className="text-slate-900">Moderate (sample)</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>Seller risk</span>
              <strong className="text-amber-700">11 alerts (sample)</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>Review quality</span>
              <strong className="text-emerald-700">94.2 (sample)</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="premium-surface overflow-hidden rounded-[28px]">
        <div className="flex items-center justify-between border-b border-[#e5e0d9] px-6 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Detection list</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-slate-900">Sample risk watchlist</h2>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Static sample rows</span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#f8f6f3] text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Product</th>
                <th className="px-6 py-4 font-semibold">Risk level</th>
                <th className="px-6 py-4 font-semibold">Score</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {riskRows.map((row) => (
                <tr key={row.product} className="data-row">
                  <td className="px-6 py-4 text-slate-800">{row.product}</td>
                  <td className="px-6 py-4 text-slate-600">{row.risk}</td>
                  <td className="px-6 py-4 text-slate-800">{row.score}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                        row.label === 'Suspicious'
                          ? 'bg-red-50 text-red-700'
                          : row.label === 'Likely genuine'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {row.label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
