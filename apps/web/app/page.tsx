'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  analyzeReview,
  ApiError,
  fetchHealth,
  type HealthResponse,
  type ReviewAssessment,
} from '@/lib/api';
import { downloadCsv } from '@/lib/csv';

const SAMPLE_CG_REVIEW =
  'Love this! Well made, sturdy, and very comfortable. I love it! Best purchase ever, highly recommend to everyone!';
const SAMPLE_OR_REVIEW =
  'Bought this desk lamp two weeks ago. The base feels solid and the three brightness modes work as advertised, though the USB power cable is a bit short for my desk setup.';

type HealthState =
  | { status: 'checking' }
  | { status: 'ready'; data: HealthResponse }
  | { status: 'degraded'; data: HealthResponse }
  | { status: 'offline'; message: string };

type ErrorState = {
  kind: ApiError['kind'];
  title: string;
  message: string;
};

export default function HomePage() {
  const [reviewText, setReviewText] = useState(SAMPLE_CG_REVIEW);
  const [rating, setRating] = useState<number>(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [productId, setProductId] = useState('web-demo-product');
  const [showOptions, setShowOptions] = useState(false);

  const [result, setResult] = useState<ReviewAssessment | null>(null);
  const [errorState, setErrorState] = useState<ErrorState | null>(null);
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<HealthState>({ status: 'checking' });

  const trimmedText = reviewText.trim();
  const nonWhitespaceCount = reviewText.replace(/\s+/g, '').length;
  const isInputValid = trimmedText.length >= 5 && nonWhitespaceCount >= 5;

  const checkBackendHealth = useCallback(async (signal?: AbortSignal) => {
    setHealth({ status: 'checking' });
    try {
      const data = await fetchHealth(signal);
      if (data.model_ready) {
        setHealth({ status: 'ready', data });
      } else {
        setHealth({ status: 'degraded', data });
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to reach the TrustLens backend API.';
      setHealth({ status: 'offline', message });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkBackendHealth(controller.signal);
    return () => controller.abort();
  }, [checkBackendHealth]);

  const resultTone = useMemo(() => {
    if (!result) return 'border-slate-200 bg-slate-100 text-slate-700';
    if (result.label === 'Suspicious') return 'border-red-200 bg-red-50 text-red-800';
    if (result.label === 'Likely Genuine') return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    return 'border-amber-200 bg-amber-50 text-amber-800';
  }, [result]);

  async function handleAnalyze(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;

    if (!isInputValid) {
      setResult(null);
      setErrorState({
        kind: 'validation',
        title: 'Review text is too short',
        message: 'Enter at least 5 non-whitespace characters before running analysis.',
      });
      return;
    }

    setLoading(true);
    setErrorState(null);

    try {
      const assessment = await analyzeReview({
        product_id: productId.trim() || 'web-demo-product',
        review_text: trimmedText,
        rating,
        ...(reviewTitle.trim() ? { review_title: reviewTitle.trim() } : {}),
      });
      setResult(assessment);
    } catch (error) {
      setResult(null);
      if (error instanceof ApiError) {
        const titles: Record<ApiError['kind'], string> = {
          validation: 'Invalid review input',
          model_unavailable: 'Classification model unavailable',
          network: 'Backend API unreachable',
          server: 'Server error',
          invalid_response: 'Unexpected backend response',
        };
        setErrorState({
          kind: error.kind,
          title: titles[error.kind],
          message: error.message,
        });
      } else {
        setErrorState({
          kind: 'network',
          title: 'Request failed',
          message: 'An unexpected error occurred while contacting the backend.',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <section className="premium-surface rounded-[28px] p-6 md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#e7dfd6] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
              <span>CG vs. OR Review Classifier</span>
            </div>
            <h1 className="text-balance text-3xl font-semibold tracking-[-0.05em] text-slate-900 sm:text-4xl md:text-5xl">
              Inspect review text for synthetic patterns.
            </h1>
            <p className="mt-3 text-base leading-7 text-slate-600">
              TrustLens AI scores individual product reviews using a TF-IDF and linguistic Logistic Regression
              pipeline trained to distinguish computer-generated (CG) text from original (OR) human reviews.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-full border border-[#e5e0d9] bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              View preview dashboards
            </Link>
          </div>
        </div>
      </section>

      <section
        id="review-analyzer"
        className="mt-6 grid gap-6 lg:grid-cols-[1.65fr_0.85fr] lg:items-start"
      >
        <form onSubmit={handleAnalyze} noValidate className="premium-surface rounded-[28px] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Live analyzer</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-slate-900">
                Single-review trust scan
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewText(SAMPLE_CG_REVIEW);
                  setErrorState(null);
                }}
                className="rounded-full border border-[#e5e0d9] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#f3eee9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                Sample CG-style
              </button>
              <button
                type="button"
                onClick={() => {
                  setReviewText(SAMPLE_OR_REVIEW);
                  setErrorState(null);
                }}
                className="rounded-full border border-[#e5e0d9] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#f3eee9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                Sample original
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="review-input" className="block text-sm font-medium text-slate-700">
              Review text
            </label>
            <textarea
              id="review-input"
              value={reviewText}
              onChange={(e) => {
                setReviewText(e.target.value);
                if (errorState?.kind === 'validation') setErrorState(null);
              }}
              rows={7}
              maxLength={10000}
              aria-describedby="review-input-hint"
              className="mt-2 w-full rounded-[20px] border border-[#dfd7cd] bg-[#faf8f5] p-4 text-base leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:bg-white focus:ring-2 focus:ring-slate-900/10"
              placeholder="Paste a product review to classify..."
            />
            <div
              id="review-input-hint"
              className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
            >
              <span>
                {isInputValid
                  ? 'Ready to analyze (minimum 5 non-whitespace characters satisfied).'
                  : 'Enter at least 5 non-whitespace characters.'}
              </span>
              <span className="tabular-nums">
                {trimmedText.length} chars ({nonWhitespaceCount} non-whitespace)
              </span>
            </div>
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-expanded={showOptions}
              className="text-xs font-semibold text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {showOptions ? 'Hide optional metadata' : 'Optional metadata (rating, title, product ID)'}
            </button>

            {showOptions && (
              <div className="mt-3 grid gap-3 rounded-[18px] border border-[#e5e0d9] bg-[#f8f6f3] p-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="rating-select" className="block text-xs font-semibold text-slate-600">
                    Rating (1–5)
                  </label>
                  <select
                    id="rating-select"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-[#dfd7cd] bg-white px-3 py-2 text-sm text-slate-800 focus:border-slate-500 focus:outline-none"
                  >
                    {[5, 4, 3, 2, 1].map((val) => (
                      <option key={val} value={val}>
                        {val} {val === 1 ? 'star' : 'stars'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="review-title-input" className="block text-xs font-semibold text-slate-600">
                    Review title (optional)
                  </label>
                  <input
                    id="review-title-input"
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Optional headline"
                    className="mt-1.5 w-full rounded-xl border border-[#dfd7cd] bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="product-id-input" className="block text-xs font-semibold text-slate-600">
                    Product ID
                  </label>
                  <input
                    id="product-id-input"
                    type="text"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    placeholder="web-demo-product"
                    className="mt-1.5 w-full rounded-xl border border-[#dfd7cd] bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setReviewText('');
                setResult(null);
                setErrorState(null);
              }}
              className="rounded-full border border-[#e5e0d9] bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Clear
            </button>

            <button
              type="submit"
              disabled={loading || !isInputValid}
              className="inline-flex items-center gap-2 rounded-full bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(17,24,39,0.12)] transition hover:bg-[#1f2937] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
              )}
              <span>{loading ? 'Analyzing review...' : 'Analyze review'}</span>
            </button>
          </div>
        </form>

        <aside className="premium-surface rounded-[28px] p-6" aria-label="Backend system status">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">System status</p>
            <button
              type="button"
              onClick={() => checkBackendHealth()}
              disabled={health.status === 'checking'}
              className="rounded-full border border-[#e5e0d9] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-[#f3eee9] disabled:opacity-50"
            >
              {health.status === 'checking' ? 'Checking...' : 'Refresh'}
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-[16px] border border-[#e5e0d9] bg-[#f8f6f3] px-4 py-3">
              <span className="text-sm text-slate-600">FastAPI backend</span>
              <span
                className={`text-xs font-bold ${
                  health.status === 'offline'
                    ? 'text-red-700'
                    : health.status === 'checking'
                      ? 'text-slate-600'
                      : 'text-emerald-700'
                }`}
              >
                {health.status === 'checking'
                  ? 'Checking...'
                  : health.status === 'offline'
                    ? 'Unavailable'
                    : `Connected (${health.data.api})`}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-[16px] border border-[#e5e0d9] bg-[#f8f6f3] px-4 py-3">
              <span className="text-sm text-slate-600">Classifier model</span>
              <span
                className={`text-xs font-bold ${
                  health.status === 'ready'
                    ? 'text-emerald-700'
                    : health.status === 'degraded'
                      ? 'text-amber-700'
                      : 'text-slate-500'
                }`}
              >
                {health.status === 'ready'
                  ? 'Loaded'
                  : health.status === 'degraded'
                    ? 'Unavailable'
                    : health.status === 'checking'
                      ? 'Checking...'
                      : 'Unknown'}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-[16px] border border-[#e5e0d9] bg-[#f8f6f3] px-4 py-3">
              <span className="text-sm text-slate-600">Active task</span>
              <span className="text-xs font-semibold text-slate-700">
                {health.status === 'ready' || health.status === 'degraded'
                  ? health.data.task || 'CG-vs-OR classification'
                  : '—'}
              </span>
            </div>

            {(health.status === 'ready' || health.status === 'degraded') && health.data.scikit_learn_version && (
              <div className="flex items-center justify-between rounded-[16px] border border-[#e5e0d9] bg-[#f8f6f3] px-4 py-3">
                <span className="text-sm text-slate-600">scikit-learn</span>
                <span className="text-xs font-semibold text-slate-700">{health.data.scikit_learn_version}</span>
              </div>
            )}
          </div>

          {health.status === 'offline' && (
            <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-5 text-red-800">
              {health.message}
            </p>
          )}
          {health.status === 'degraded' && (
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-5 text-amber-900">
              Backend is reachable, but the ML model artifact is unavailable. Review scoring will return HTTP 503.
            </p>
          )}

          <div className="mt-4 rounded-[16px] border border-[#e5e0d9] bg-white/80 p-3.5 text-xs leading-5 text-slate-600">
            <strong className="text-slate-800">Stateless mode:</strong> Scores text and linguistic features only.
            Reviewer history, seller anomalies, burst detection, and graph signals are not active in this phase.
          </div>
        </aside>
      </section>

      {errorState && (
        <section
          role="alert"
          className={`mt-6 rounded-[24px] border p-5 ${
            errorState.kind === 'validation'
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-red-300 bg-red-50 text-red-950'
          }`}
        >
          <div className="flex flex-col gap-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">Analysis error</p>
            <h3 className="text-lg font-semibold">{errorState.title}</h3>
            <p className="text-sm leading-6 opacity-90">{errorState.message}</p>
          </div>
        </section>
      )}

      {result && !errorState && (
        <section aria-live="polite" className="mt-6 premium-surface rounded-[28px] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Prediction result</p>
              <h3 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-slate-900">
                Classification output
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex rounded-full border px-3.5 py-1.5 text-xs font-bold ${resultTone}`}>
                {result.label}
              </span>
              <button
                type="button"
                onClick={() =>
                  downloadCsv('trustlens-review-result.csv', [
                    {
                      review_id: result.review_id,
                      label: result.label,
                      class_confidence: result.confidence,
                      cg_suspicion_score: result.risk_score,
                      tags: result.explanation_tags.join('; '),
                    },
                  ])
                }
                className="rounded-full border border-[#e5e0d9] bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Export result CSV
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-[20px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Predicted class confidence
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-900 tabular-nums">
                {(result.confidence * 100).toFixed(1)}%
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Raw model probability for &ldquo;{result.label}&rdquo; (not post-hoc calibrated).
              </p>
            </div>

            <div className="rounded-[20px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                CG suspicion score
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tracking-[-0.04em] text-slate-900 tabular-nums">
                  {result.risk_score.toFixed(1)}
                </span>
                <span className="text-xs font-medium text-slate-500">/ 100</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#e5e0d9]">
                <div
                  className={`h-full rounded-full transition-all ${
                    result.risk_score >= 50 ? 'bg-red-600' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, result.risk_score))}%` }}
                />
              </div>
            </div>

            <div className="rounded-[20px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Behavioral &amp; graph signals
              </div>
              <div className="mt-2 text-sm font-semibold text-slate-700">Unavailable in stateless mode</div>
              <p className="mt-1.5 text-xs leading-5 text-slate-500">
                Burst, reviewer history, seller anomaly, and graph clustering are not computed for single-review scans.
              </p>
            </div>
          </div>

          {result.explanation_tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {result.explanation_tags.map((tag, idx) => (
                <span
                  key={`${idx}-${tag}`}
                  className="rounded-full border border-[#e5e0d9] bg-white px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 rounded-[20px] border border-[#e5e0d9] bg-[#f8f6f3] p-4">
            <div className="mb-2.5 text-sm font-semibold text-slate-800">Observed signals &amp; notes</div>
            <ul className="space-y-2 text-sm text-slate-700">
              {result.reasons.map((reason, idx) => (
                <li key={`${idx}-${reason}`} className="rounded-[12px] border border-[#e5e0d9] bg-white px-3.5 py-2.5">
                  {reason}
                </li>
              ))}
            </ul>
            {result.summary && <p className="mt-3 text-xs leading-5 text-slate-500">{result.summary}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
