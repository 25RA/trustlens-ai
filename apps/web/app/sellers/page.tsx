'use client';

import { PreviewBanner } from '@/components/preview-banner';
import { downloadCsv } from '@/lib/csv';

const sellerRows = [
  { name: 'NorthPeak Commerce', risk: 'High', reviews: 1842, anomaly: 0.87, flagged: 64 },
  { name: 'UrbanNest Goods', risk: 'Medium', reviews: 1231, anomaly: 0.63, flagged: 27 },
  { name: 'AeroCart Labs', risk: 'Low', reviews: 944, anomaly: 0.21, flagged: 3 },
  { name: 'Nexa Market', risk: 'High', reviews: 2210, anomaly: 0.92, flagged: 88 },
];

const sellerMetrics = [
  ['High-risk sellers', '24', 'Sample'],
  ['Total reviews', '318k', 'Sample'],
  ['Anomaly clusters', '9', 'Sample'],
  ['Avg. risk score', '61.4', 'Sample'],
];

export default function SellersPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <PreviewBanner section="Sellers" />

      <section className="premium-surface mb-8 overflow-hidden rounded-[28px] p-6 md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500">Sellers preview</p>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-[-0.05em] text-slate-900 md:text-5xl">
              Seller risk intelligence
            </h1>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'trustlens-sellers-sample.csv',
                sellerRows.map((seller) => ({
                  name: seller.name,
                  risk: seller.risk,
                  reviews: seller.reviews,
                  anomaly: seller.anomaly,
                  flagged: seller.flagged,
                })),
                { isSampleData: true },
              )
            }
            className="rounded-full bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_26px_rgba(17,24,39,0.12)] transition hover:bg-[#1f2937] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Export sample CSV
          </button>
        </div>
      </section>

      <section className="mb-8 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        {sellerMetrics.map(([label, value, tag]) => (
          <div key={label} className="metric-stat rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{label}</span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                {tag}
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <span className="text-3xl font-semibold tracking-[-0.05em] text-slate-900">{value}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="premium-surface overflow-hidden rounded-[28px]">
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-[2.2fr_1fr_1fr_1fr] border-b border-[#e5e0d9] bg-[#f8f6f3]/80 px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              <span>Seller (sample)</span>
              <span>Risk</span>
              <span>Review volume</span>
              <span>Flagged</span>
            </div>
            {sellerRows.map((seller) => (
              <div key={seller.name} className="data-row grid grid-cols-[2.2fr_1fr_1fr_1fr] items-center px-6 py-5">
                <div>
                  <p className="font-semibold text-slate-900">{seller.name}</p>
                  <p className="mt-1 text-xs text-slate-500">Sample anomaly score {seller.anomaly.toFixed(2)}</p>
                </div>
                <div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                      seller.risk === 'High'
                        ? 'bg-red-50 text-red-700'
                        : seller.risk === 'Medium'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {seller.risk}
                  </span>
                </div>
                <div className="text-slate-700">{seller.reviews.toLocaleString()}</div>
                <div className="text-slate-700">{seller.flagged}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
