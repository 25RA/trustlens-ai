export const API_BASE_URL = 'http://127.0.0.1:8000';
export const STORAGE_KEY_PREFIX = 'tabResult:';
export const MAX_REVIEWS_PER_SCAN = 8;

export function getTabStorageKey(tabId) {
  return `${STORAGE_KEY_PREFIX}${tabId}`;
}

export function truncateText(value, maxLength = 140) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

export function parseFastApiDetail(body) {
  if (!body || typeof body !== 'object') return null;
  if (typeof body.detail === 'string' && body.detail.trim()) {
    return body.detail.trim();
  }
  if (Array.isArray(body.detail) && body.detail.length > 0) {
    const msgs = body.detail
      .map((item) => (item && typeof item === 'object' && typeof item.msg === 'string' ? item.msg : null))
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(' ');
  }
  return null;
}

export function classifyHttpError(status, detail) {
  if (status === 422) {
    return {
      kind: 'validation',
      title: 'Invalid review input',
      message: detail || 'Extracted review text failed backend validation.',
    };
  }
  if (status === 503) {
    return {
      kind: 'model_unavailable',
      title: 'Model unavailable',
      message: detail || 'The TrustLens classifier model is currently unavailable on the backend.',
    };
  }
  if (status >= 500) {
    return {
      kind: 'server',
      title: 'Server error',
      message: 'The TrustLens backend encountered an unexpected server error.',
    };
  }
  return {
    kind: 'invalid_response',
    title: 'Unexpected backend response',
    message: detail || `Backend returned HTTP ${status}.`,
  };
}

export async function checkBackendHealth(fetchFn = fetch, baseUrl = API_BASE_URL) {
  let response;
  try {
    response = await fetchFn(`${baseUrl}/health`, { method: 'GET', cache: 'no-store' });
  } catch {
    return {
      ok: false,
      error: {
        kind: 'network',
        title: 'Backend unavailable',
        message: 'Unable to reach the TrustLens API at http://127.0.0.1:8000. Start FastAPI and retry.',
      },
    };
  }

  let data;
  try {
    data = await response.json();
  } catch {
    return {
      ok: false,
      error: {
        kind: 'invalid_response',
        title: 'Invalid health response',
        message: 'Backend /health endpoint returned non-JSON data.',
      },
    };
  }

  if (!response.ok || !data || typeof data !== 'object' || typeof data.model_ready !== 'boolean') {
    return {
      ok: false,
      error: classifyHttpError(response.status, parseFastApiDetail(data)),
    };
  }

  if (!data.model_ready) {
    return {
      ok: false,
      health: data,
      error: {
        kind: 'model_unavailable',
        title: 'Model unavailable',
        message: 'Backend is running, but the ML classification model is not loaded.',
      },
    };
  }

  return { ok: true, health: data };
}

export async function analyzeSingleReview(payload, fetchFn = fetch, baseUrl = API_BASE_URL) {
  let response;
  try {
    response = await fetchFn(`${baseUrl}/api/v1/reviews/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    return {
      ok: false,
      error: {
        kind: 'network',
        title: 'Backend unavailable',
        message: 'Unable to reach the TrustLens API while analyzing a review.',
      },
    };
  }

  let data;
  try {
    data = await response.json();
  } catch {
    return {
      ok: false,
      error: response.ok
        ? {
            kind: 'invalid_response',
            title: 'Invalid response',
            message: 'Backend returned malformed JSON.',
          }
        : classifyHttpError(response.status, null),
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: classifyHttpError(response.status, parseFastApiDetail(data)),
    };
  }

  if (
    !data ||
    typeof data !== 'object' ||
    typeof data.label !== 'string' ||
    typeof data.risk_score !== 'number' ||
    typeof data.confidence !== 'number'
  ) {
    return {
      ok: false,
      error: {
        kind: 'invalid_response',
        title: 'Malformed backend response',
        message: 'Response is missing required label, confidence, or risk_score fields.',
      },
    };
  }

  return { ok: true, data };
}

export function classifyScriptInjectionError(errorMessage) {
  const msg = String(errorMessage || '');
  if (/cannot access contents of the page|must request permission|missing host permission|permission/i.test(msg)) {
    return {
      kind: 'permission_denied',
      title: 'Page access denied',
      message:
        'Chrome denied activeTab access for this action. Click the TrustLens toolbar icon on this page and select "Scan this page".',
    };
  }
  return {
    kind: 'extraction_failed',
    title: 'Extraction failed',
    message: msg ? `Unable to extract reviews from this page: ${msg}` : 'Unable to extract reviews from this page.',
  };
}

export function aggregateResults(extractedCount, analyzedItems, options = {}) {
  const successful = analyzedItems.filter((item) => item.status === 'ok');
  const failed = analyzedItems.filter((item) => item.status === 'failed');

  if (extractedCount === 0) {
    if (options.hasReviewSection) {
      return {
        state: 'unsupported',
        aggregation: {
          extractedCount: 0,
          analyzedCount: 0,
          failedCount: 0,
          cgCount: 0,
          orCount: 0,
          averageRiskScore: null,
          summary:
            'A reviews section was detected, but this page structure is not supported for automatic extraction.',
        },
        items: [],
      };
    }
    return {
      state: 'empty',
      aggregation: {
        extractedCount: 0,
        analyzedCount: 0,
        failedCount: 0,
        cgCount: 0,
        orCount: 0,
        averageRiskScore: null,
        summary: 'No review elements were detected on this page.',
      },
      items: [],
    };
  }

  if (successful.length === 0) {
    const firstError = failed[0]?.error || {
      kind: 'server',
      title: 'Analysis failed',
      message: 'All extracted reviews failed backend analysis.',
    };
    return {
      state: 'error',
      error: firstError,
      aggregation: {
        extractedCount,
        analyzedCount: 0,
        failedCount: failed.length,
        cgCount: 0,
        orCount: 0,
        averageRiskScore: null,
        summary: firstError.message,
      },
      items: analyzedItems,
    };
  }

  const cgCount = successful.filter((item) => item.label === 'Suspicious').length;
  const orCount = successful.filter((item) => item.label === 'Likely Genuine').length;
  const averageRiskScore = Number(
    (successful.reduce((sum, item) => sum + Number(item.risk_score || 0), 0) / successful.length).toFixed(1),
  );

  const summary =
    `Analyzed ${successful.length} of ${extractedCount} extracted reviews: ` +
    `${cgCount} classified as CG-like (Suspicious) and ${orCount} as OR-like (Likely Genuine).`;

  return {
    state: 'ready',
    aggregation: {
      extractedCount,
      analyzedCount: successful.length,
      failedCount: failed.length,
      cgCount,
      orCount,
      averageRiskScore,
      summary,
    },
    items: analyzedItems,
  };
}

export function validateRuntimeMessage(message, sender, runtimeId) {
  if (!sender || sender.id !== runtimeId) {
    return { valid: false, reason: 'Untrusted message sender.' };
  }
  if (!message || typeof message !== 'object' || typeof message.type !== 'string') {
    return { valid: false, reason: 'Malformed message.' };
  }

  const allowedTypes = new Set(['scan-active-tab', 'get-tab-result']);
  if (!allowedTypes.has(message.type)) {
    return { valid: false, reason: `Unsupported message type: ${message.type}` };
  }

  if (message.tabId !== undefined && (!Number.isInteger(message.tabId) || message.tabId < 0)) {
    return { valid: false, reason: 'Invalid tabId.' };
  }

  return { valid: true };
}
