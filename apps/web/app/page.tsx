'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { analyzeReview } from '@/lib/api';

const stats = [
  { label: 'Reviews scanned', value: '2.4M', trend: '+18.4%' },
  { label: 'Suspicious reviews', value: '31.8K', trend: '+7.1%' },
  { label: 'Seller risk alerts', value: '842', trend: '+12.9%' },
  { label: 'Trust score', value: '94.2', trend: '+1.8%' }
];

const defaultReview = 'This product is amazing! I bought it and it works perfectly. Best purchase ever!';

const signalBars = [48, 68, 52, 74, 88, 90, 70];

function downloadCsv(filename: string, rows: Record<string, string | number>[]) {
  const headers = Object.keys(rows[0] ?? {});
  const lines = [headers.join(',')];
  rows.forEach((row) => {
    lines.push(headers.map((header) => `"${String(row[header] ?? '').replace(/"/g, '""')}"`).join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function HomePage() {
  const [review, setReview] = useState(defaultReview);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const resultTone = useMemo(() => {
    if (!result) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (result.label === 'Suspicious') return 'bg-red-50 text-red-700 border-red-200';
    if (result.label === 'Likely Genuine') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }, [result]);

  async function handleAnalyze() {
    setLoading(true);
    try {
      const res = await analyzeReview({
        product_id: 'prod_1001',
        seller_id: 'sel_77',
        reviewer_id: 'rev_88',
        review_text: review,
        rating: 5,
        review_title: 'Amazing product',
        marketplace_id: 'amazon'
      });
      setResult(res);
    } catch (error) {
      setResult({ label: 'Error', reasons: ['Unable to reach backend API'] });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:py-12">
      <section className="premium-surface relative overflow-hidden rounded-[32px] p-6 md:p-8 lg:p-10">
        <div className="absolute inset-y-0 right-0 hidden w-[38%] bg-[radial-gradient(circle_at_center,_rgba(17,24,39,0.04),transparent_62%)] lg:block" />
        <div className="relative grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
          <div>
            <div className="mb-5 inline-flex rounded-full border border-[#e7dfd6] bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-600">
              TrustLens AI
            </div>
            <h1 className="max-w-xl text-balance text-4xl font-semibold tracking-[-0.08em] text-slate-900 md:text-6xl">
              Build trust before the market loses it.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 md:text-lg">
              Detect manipulated reviews, coordinated bursts, and seller-level fraud patterns before they quietly erode customer trust and conversion.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/dashboard" className="rounded-full border border-[#e5e0d9] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
                View dashboard
              </Link>
              <button
                onClick={() => downloadCsv('trustlens-summary.csv', [
                  { metric: 'Reviews scanned', value: '2.4M' },
                  { metric: 'Suspicious reviews', value: '31.8K' },
                  { metric: 'Trust score', value: '94.2' }
                ])}
                className="rounded-full bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_18px_30px_rgba(17,24,39,0.12)] transition hover:bg-[#1b2233]"
              >
                Export summary
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-[28px] p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Signal map</p>
                <h3 className="mt-2 text-xl font-semibold text-slate-900">Marketplace trust</h3>
              </div>
              <span className="metric-pill neutral">Live</span>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-[22px] border border-[#e7dfd6] bg-[#111827] p-4 text-white">
              <div className="signal-ring" style={{ background: 'conic-gradient(#4c8dff 0 82%, rgba(255,255,255,0.12) 82% 100%)' }}>
                <span className="signal-ring-label text-slate-900">82</span>
              </div>
              <div className="space-y-2 text-sm text-slate-300">
                <div className="flex justify-between gap-6"><span>Risk</span><strong className="text-white">Low</strong></div>
                <div className="flex justify-between gap-6"><span>Seller cluster</span><strong className="text-[#b7d0ff]">9 alerts</strong></div>
                <div className="flex justify-between gap-6"><span>Review burst</span><strong className="text-[#b6f0d7]">Stable</strong></div>
              </div>
            </div>

            <div className="mt-5 rounded-[22px] border border-[#e7dfd6] bg-white p-3">
              <svg className="chart-line" viewBox="0 0 240 140" preserveAspectRatio="none" aria-label="Review risk trend chart">
                <defs>
                  <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#111827" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#111827" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path d="M0 94 L28 88 L52 90 L76 76 L100 70 L128 48 L160 60 L188 38 L214 34 L240 20 L240 140 L0 140 Z" fill="url(#chartFill)"/>
                <path d="M0 94 L28 88 L52 90 L76 76 L100 70 L128 48 L160 60 L188 38 L214 34 L240 20" fill="none" stroke="#4c8dff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="metric-stat rounded-[24px] p-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{stat.label}</div>
            <div className="mt-4 flex items-end justify-between gap-2">
              <span className="text-3xl font-semibold tracking-[-0.05em] text-slate-900">{stat.value}</span>
              <span className="text-sm font-semibold text-emerald-700">{stat.trend}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_0.9fr]">
        <div className="premium-surface rounded-[30px] p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500">Review analyzer</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">Live trust scan</h2>
            </div>
            <span className="metric-pill success">AI scoring</span>
          </div>

          <textarea
            value={review}
            onChange={(e) => setReview(e.target.value)}
            rows={8}
            className="w-full rounded-[22px] border border-[#e5e0d9] bg-[#f8f6f3] p-4 text-base text-slate-800 outline-none placeholder:text-slate-400"
            placeholder="Paste a review here..."
          />

          <div className="mt-5 flex items-center justify-end">
            <button
              onClick={handleAnalyze}
              className="rounded-full bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(17,24,39,0.12)] transition hover:bg-[#1f2937] disabled:cursor-not-allowed disabled:opacity-70"
              disabled={loading}
            >
              {loading ? 'Analyzing...' : 'Analyze review'}
            </button>
          </div>
        </div>

        <div className="premium-surface rounded-[30px] p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500">System status</p>
          <div className="mt-6 space-y-3">
            {[
              ['Text model', 'Healthy'],
              ['Behavioral risk model', 'Healthy'],
              ['Graph fraud detector', 'Monitoring'],
              ['API latency', '122ms']
            ].map(([label, state]) => (
              <div key={label} className="flex items-center justify-between rounded-[18px] border border-[#e5e0d9] bg-[#f8f6f3] px-4 py-3">
                <span className="text-sm text-slate-600">{label}</span>
                <span className={`text-xs font-bold ${state === 'Healthy' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {state}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {result && (
        <section className="mt-8 premium-surface rounded-[30px] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500">Prediction result</p>
              <h3 className="mt-2 text-2xl font-semibold text-slate-900">Trust assessment</h3>
            </div>
            <div className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${resultTone}`}>
              {result.label || 'Unknown'}
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-4">
            {[
              ['Confidence', `${((result.confidence || 0) * 100).toFixed(1)}%`],
              ['Risk score', `${result.risk_score || 0}`],
              ['Burst score', `${(result.burst_score || 0).toFixed(2)}`],
              ['Seller anomaly', `${(result.seller_anomaly_score || 0).toFixed(2)}`]
            ].map(([label, value]) => (
              <div key={label} className="rounded-[20px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">{label}</div>
                <div className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-slate-900">{value}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {(result.explanation_tags || []).map((tag: string) => (
              <span key={tag} className="rounded-full border border-[#e5e0d9] bg-white px-3 py-1 text-xs font-bold text-slate-700">
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-6 rounded-[22px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
            <div className="mb-3 text-sm font-semibold text-slate-700">Top reasons</div>
            <ul className="space-y-2 text-sm text-slate-600">
              {(result.reasons || []).map((reason: string) => (
                <li key={reason} className="rounded-[14px] border border-[#e5e0d9] bg-white px-3 py-2">
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
