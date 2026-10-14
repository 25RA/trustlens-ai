from datetime import datetime

from pydantic import BaseModel, Field


class ReviewAnalysisRequest(BaseModel):
    product_id: str
    seller_id: str | None = None
    reviewer_id: str | None = None
    review_text: str = Field(..., min_length=5)
    rating: int = Field(..., ge=1, le=5)
    review_title: str | None = None
    marketplace_id: str | None = None


class ReviewAnalysisResponse(BaseModel):
    review_id: str
    label: str
    confidence: float
    risk_score: float
    burst_score: float | None = None
    reviewer_risk: float | None = None
    seller_anomaly_score: float | None = None
    graph_suspicion_cluster: float | None = None
    explanation_tags: list[str] = []
    reasons: list[str]
    summary: str | None = None
    product: dict | None = None
    seller: dict | None = None
    created_at: datetime | None = None
