import Link from 'next/link';

export function PreviewBanner({ section }: { section: string }) {
  return (
    <div
      role="note"
      className="mb-6 flex flex-col gap-3 rounded-[22px] border border-amber-300/80 bg-amber-50/90 px-5 py-4 text-sm text-amber-950 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex shrink-0 rounded-full border border-amber-400/70 bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-900">
          Sample Preview
        </span>
        <p className="leading-6">
          This <strong>{section}</strong> view displays static demonstration data. Backend aggregation endpoints for
          historical products, sellers, and alerts are not yet implemented.
        </p>
      </div>
      <Link
        href="/"
        className="shrink-0 self-start rounded-full border border-amber-400/70 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-900 md:self-auto"
      >
        Go to live analyzer
      </Link>
    </div>
  );
}
