export type ReviewAssessment = {
  review_id: string;
  label: string;
  confidence: number;
  risk_score: number;
  burst_score?: number;
  reviewer_risk?: number;
  seller_anomaly_score?: number;
  graph_suspicion_cluster?: number;
  explanation_tags?: string[];
  reasons: string[];
  summary: string | null;
  product: { id: string } | null;
  seller: { id: string } | null;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function analyzeReview(payload: {
  product_id: string;
  seller_id?: string;
  reviewer_id?: string;
  review_text: string;
  rating: number;
  review_title?: string;
  marketplace_id?: string;
}): Promise<ReviewAssessment> {
  const response = await fetch(`${API_URL}/api/v1/reviews/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error('Review analysis failed');
  }

  return response.json();
}
