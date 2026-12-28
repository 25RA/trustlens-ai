'use client';

import { PreviewBanner } from '@/components/preview-banner';
import { downloadCsv } from '@/lib/csv';

const alerts = [
  {
    title: 'Same reviewer pattern detected',
    product: 'NorthPeak Commerce',
    level: 'Critical',
    time: 'Sample event',
    description:
      'Example alert layout: multiple reviews with near-identical phrasing and clustered timestamps on a seller account.',
  },
  {
    title: 'Seller cluster anomaly',
    product: 'AeroSmart Bottle',
    level: 'High',
    time: 'Sample event',
    description:
      'Example alert layout: elevated review density from a synchronized seller group.',
  },
  {
    title: 'Temporary burst spike',
    product: 'Matrix Fitness Band',
    level: 'Medium',
    time: 'Sample event',
    description:
      'Example alert layout: short burst of high-rating reviews flagged for moderation.',
  },
];

const alertSummary = [
  ['Open incidents', '17', 'Sample'],
  ['Critical queue', '3', 'Sample'],
  ['Auto-resolved', '92', 'Sample'],
  ['Avg. response', '4m 12s', 'Sample'],
];

export default function AlertsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <PreviewBanner section="Alerts" />

      <section className="premium-surface mb-8 overflow-hidden rounded-[28px] p-6 md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500">Alerts preview</p>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-[-0.05em] text-slate-900 md:text-5xl">
              Fraud alert center
            </h1>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'trustlens-alerts-sample.csv',
                alerts.map((alert) => ({
                  title: alert.title,
                  product: alert.product,
                  level: alert.level,
                  time: alert.time,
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
        {alertSummary.map(([label, value, tag]) => (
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

      <section className="space-y-4">
        {alerts.map((alert) => (
          <div key={alert.title} className="premium-surface rounded-[24px] p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xl font-semibold text-slate-900">{alert.title}</p>
                <p className="mt-1 text-sm text-slate-500">{alert.product}</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                    alert.level === 'Critical'
                      ? 'bg-red-50 text-red-700'
                      : alert.level === 'High'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-sky-50 text-sky-700'
                  }`}
                >
                  {alert.level}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{alert.time}</span>
              </div>
            </div>
            <p className="mt-4 max-w-3xl text-slate-600">{alert.description}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
