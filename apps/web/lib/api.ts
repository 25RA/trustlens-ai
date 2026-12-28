export type ReviewAssessment = {
  review_id: string;
  label: string;
  confidence: number;
  risk_score: number;
  burst_score: number;
  reviewer_risk: number;
  seller_anomaly_score: number;
  graph_suspicion_cluster: number;
  explanation_tags: string[];
  reasons: string[];
  summary: string | null;
  product: { id: string | null } | null;
  seller: { id: string | null } | null;
  created_at?: string | null;
};

export type ReviewAnalysisPayload = {
  product_id: string;
  seller_id?: string;
  reviewer_id?: string;
  review_text: string;
  rating: number;
  review_title?: string;
  marketplace_id?: string;
};

export type HealthResponse = {
  status: 'ok' | 'degraded' | string;
  api: string;
  model_ready: boolean;
  model_status: string;
  task?: string;
  scikit_learn_version?: string | null;
};

export type ApiErrorKind = 'validation' | 'model_unavailable' | 'server' | 'network' | 'invalid_response';

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;

  constructor(message: string, status: number, kind: ApiErrorKind) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

function parseFastApiDetail(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const detail = (body as { detail?: unknown }).detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (item && typeof item === 'object' && 'msg' in item && typeof item.msg === 'string') {
          return item.msg;
        }
        return null;
      })
      .filter((msg): msg is string => Boolean(msg));
    if (messages.length > 0) {
      return messages.join(' ');
    }
  }
  return null;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/health`, {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      'Unable to reach the TrustLens backend API. Verify that FastAPI is running.',
      0,
      'network',
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiError('Received an invalid JSON response from /health.', response.status, 'invalid_response');
  }

  if (!response.ok) {
    throw new ApiError(
      parseFastApiDetail(data) || `Health check failed with HTTP ${response.status}.`,
      response.status,
      response.status >= 500 ? 'server' : 'invalid_response',
    );
  }

  if (!data || typeof data !== 'object' || typeof (data as HealthResponse).model_ready !== 'boolean') {
    throw new ApiError('Health response is missing required readiness fields.', response.status, 'invalid_response');
  }

  return data as HealthResponse;
}

export async function analyzeReview(payload: ReviewAnalysisPayload): Promise<ReviewAssessment> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1/reviews/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiError(
      'Unable to connect to the TrustLens backend API. Start the FastAPI server and try again.',
      0,
      'network',
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    if (!response.ok) {
      throw new ApiError(
        `Backend returned HTTP ${response.status} without a valid JSON body.`,
        response.status,
        response.status >= 500 ? 'server' : 'invalid_response',
      );
    }
    throw new ApiError('Backend returned an invalid JSON response.', response.status, 'invalid_response');
  }

  if (!response.ok) {
    const detail = parseFastApiDetail(data);
    if (response.status === 422) {
      throw new ApiError(
        detail || 'Review input failed validation. Enter at least 5 non-whitespace characters.',
        422,
        'validation',
      );
    }
    if (response.status === 503) {
      throw new ApiError(
        detail || 'The review classification model is currently unavailable on the backend.',
        503,
        'model_unavailable',
      );
    }
    if (response.status >= 500) {
      throw new ApiError(
        'The backend encountered an unexpected server error while analyzing this review.',
        response.status,
        'server',
      );
    }
    throw new ApiError(detail || `Request failed with HTTP ${response.status}.`, response.status, 'invalid_response');
  }

  if (
    !data ||
    typeof data !== 'object' ||
    typeof (data as ReviewAssessment).label !== 'string' ||
    typeof (data as ReviewAssessment).risk_score !== 'number'
  ) {
    throw new ApiError('Backend response did not match the expected assessment schema.', response.status, 'invalid_response');
  }

  return data as ReviewAssessment;
}
