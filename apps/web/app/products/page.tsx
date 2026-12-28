'use client';

import { PreviewBanner } from '@/components/preview-banner';
import { downloadCsv } from '@/lib/csv';

const productRows = [
  { name: 'AeroSmart Bottle', risk: 'High', score: 89, reviews: 412, suspicious: 87 },
  { name: 'NovaDesk Lamp', risk: 'Medium', score: 64, reviews: 286, suspicious: 19 },
  { name: 'Glide Wireless Earbud', risk: 'Low', score: 23, reviews: 731, suspicious: 6 },
  { name: 'Matrix Fitness Band', risk: 'High', score: 92, reviews: 582, suspicious: 112 },
];

const productMetrics = [
  ['At-risk products', '186', 'Sample'],
  ['Seller clusters', '31', 'Sample'],
  ['Review bursts', '44', 'Sample'],
  ['Avg. trust score', '82.7', 'Sample'],
];

export default function ProductsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <PreviewBanner section="Products" />

      <section className="premium-surface mb-8 overflow-hidden rounded-[28px] p-6 md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500">Products preview</p>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-[-0.05em] text-slate-900 md:text-5xl">
              Product fraud monitoring
            </h1>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'trustlens-products-sample.csv',
                productRows.map((product) => ({
                  product: product.name,
                  risk: product.risk,
                  reviews: product.reviews,
                  suspicious: product.suspicious,
                  trust_score: product.score,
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
        {productMetrics.map(([label, value, tag]) => (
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
            <div className="grid grid-cols-[2.6fr_1fr_1fr_1fr] border-b border-[#e5e0d9] bg-[#f8f6f3]/80 px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              <span>Product (sample)</span>
              <span>Risk</span>
              <span>Reviews</span>
              <span>Suspicious</span>
            </div>
            {productRows.map((product) => (
              <div key={product.name} className="data-row grid grid-cols-[2.6fr_1fr_1fr_1fr] items-center px-6 py-5">
                <div>
                  <p className="font-semibold text-slate-900">{product.name}</p>
                  <p className="mt-1 text-xs text-slate-500">Sample trust score {product.score}</p>
                </div>
                <div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                      product.risk === 'High'
                        ? 'bg-red-50 text-red-700'
                        : product.risk === 'Medium'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {product.risk}
                  </span>
                </div>
                <div className="text-slate-700">{product.reviews}</div>
                <div className="text-slate-700">{product.suspicious}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
