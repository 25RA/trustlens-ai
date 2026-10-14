'use client';

const riskRows = [
  { product: 'NoiseCanceller Pro', risk: 'High', score: 92, label: 'Suspicious' },
  { product: 'AeroSmart Bottle', risk: 'Medium', score: 68, label: 'Needs review' },
  { product: 'PixelFold Stand', risk: 'Low', score: 14, label: 'Likely genuine' }
];

const metricCards = [
  { label: 'Flagged products', value: '1,284', delta: '+11.8%' },
  { label: 'Suspicious reviews', value: '48,920', delta: '+3.7%' },
  { label: 'Active seller clusters', value: '213', delta: '+36' }
];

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

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:py-12">
      <section className="premium-surface mb-8 overflow-hidden rounded-[32px] p-6 md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-slate-500">Operations</p>
            <h1 className="mt-3 text-balance text-4xl font-semibold tracking-[-0.06em] text-slate-900 md:text-5xl">Marketplace trust dashboard</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-full border border-[#e5e0d9] bg-[#f8f6f3] px-3 py-1.5 text-[11px] font-semibold text-slate-600">
              4.8k reviews / hr
            </div>
            <button
              onClick={() => downloadCsv('trustlens-dashboard.csv', riskRows.map((row) => ({ product: row.product, risk: row.risk, score: row.score, status: row.label }))) }
              className="rounded-full bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_16px_28px_rgba(17,24,39,0.12)] transition hover:bg-[#1f2937]"
            >
              Export report
            </button>
          </div>
        </div>
      </section>

      <section className="mb-8 grid gap-4 md:grid-cols-3">
        {metricCards.map((card) => (
          <div key={card.label} className="metric-stat rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">{card.label}</span>
              <span className="kpi-dot bg-[#0f8a5f]" />
            </div>
            <div className="mt-4 flex items-end justify-between">
              <span className="text-3xl font-semibold tracking-[-0.05em] text-slate-900">{card.value}</span>
              <span className="text-sm font-semibold text-emerald-700">{card.delta}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="mb-8 grid gap-4 lg:grid-cols-[1.45fr_0.75fr]">
        <div className="premium-surface rounded-[30px] p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Risk overview</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-slate-900">Integrity pulse</h2>
            </div>
            <span className="metric-pill success">Stable</span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              ['Review burst', '23%', '3.2%'],
              ['Seller anomaly', '61', '12 flagged'],
              ['Graph cluster', '8.4', 'High risk']
            ].map(([label, value, meta]) => (
              <div key={label} className="rounded-[22px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</div>
                <div className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-slate-900">{value}</div>
                <div className="mt-2 text-xs font-medium text-slate-500">{meta}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="premium-surface rounded-[30px] p-6">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Risk score</p>
            <span className="metric-pill warning">Live</span>
          </div>
          <div className="mt-6 flex items-center justify-center">
            <div className="signal-ring">
              <span className="signal-ring-label">72</span>
            </div>
          </div>
          <div className="mt-6 space-y-3 text-sm text-slate-600">
            <div className="flex items-center justify-between"><span>Trust</span><strong className="text-slate-900">Moderate</strong></div>
            <div className="flex items-center justify-between"><span>Seller risk</span><strong className="text-amber-700">11 alerts</strong></div>
            <div className="flex items-center justify-between"><span>Review quality</span><strong className="text-emerald-700">94.2</strong></div>
          </div>
        </div>
      </section>

      <section className="premium-surface overflow-hidden rounded-[30px]">
        <div className="flex items-center justify-between border-b border-[#e5e0d9] px-6 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Detection list</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-slate-900">Risk watchlist</h2>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Updated 5 min ago</span>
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
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${row.label === 'Suspicious' ? 'bg-red-50 text-red-700' : row.label === 'Likely genuine' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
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
