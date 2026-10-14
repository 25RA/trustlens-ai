'use client';

const alerts = [
  {
    title: 'Same reviewer pattern detected',
    product: 'NorthPeak Commerce',
    level: 'Critical',
    time: '2 mins ago',
    description: 'Multiple reviews with near-identical phrasing and clustered validation timestamps were detected on the same seller account.'
  },
  {
    title: 'Seller cluster anomaly',
    product: 'AeroSmart Bottle',
    level: 'High',
    time: '18 mins ago',
    description: 'High review density from a synchronized seller network suggests coordinated amplification behaviour.'
  },
  {
    title: 'Temporary burst spike',
    product: 'Matrix Fitness Band',
    level: 'Medium',
    time: '1 hour ago',
    description: 'A short burst of high-score and near-identical sentiment reviews was flagged for human review.'
  }
];

const alertSummary = [
  ['Open incidents', '17', '+4'],
  ['Critical queue', '3', '+1'],
  ['Auto-resolved', '92', '-6%'],
  ['Avg. response', '4m 12s', '-18s']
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

export default function AlertsPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 md:py-12">
      <section className="premium-surface mb-8 overflow-hidden rounded-[32px] p-6 md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500">Alerts</p>
            <h1 className="mt-3 text-balance text-4xl font-semibold tracking-[-0.05em] text-slate-900 md:text-5xl">Fraud alert center</h1>
          </div>
          <button
            onClick={() => downloadCsv('trustlens-alerts.csv', alerts.map((alert) => ({ title: alert.title, product: alert.product, level: alert.level, time: alert.time })))}
            className="rounded-full bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_26px_rgba(17,24,39,0.12)] transition hover:bg-[#1f2937]"
          >
            Review queue
          </button>
        </div>
      </section>

      <section className="mb-8 grid gap-4 md:grid-cols-4">
        {alertSummary.map(([label, value, delta]) => (
          <div key={label} className="metric-stat rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{label}</span>
              <span className="kpi-dot bg-[#0f8a5f]" />
            </div>
            <div className="mt-4 flex items-end justify-between">
              <span className="text-3xl font-semibold tracking-[-0.05em] text-slate-900">{value}</span>
              <span className="text-sm font-semibold text-emerald-700">{delta}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-5">
        {alerts.map((alert) => (
          <div key={alert.title} className="premium-surface rounded-[28px] p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xl font-semibold text-slate-900">{alert.title}</p>
                <p className="mt-1 text-sm text-slate-500">{alert.product}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${alert.level === 'Critical' ? 'bg-red-50 text-red-700' : alert.level === 'High' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700'}`}>
                  {alert.level}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{alert.time}</span>
              </div>
            </div>
            <p className="mt-5 max-w-3xl text-slate-600">{alert.description}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
