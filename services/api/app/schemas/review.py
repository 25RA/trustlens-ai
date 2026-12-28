from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class ReviewAnalysisRequest(BaseModel):
    product_id: str = Field(..., min_length=1, max_length=255)
    seller_id: str | None = Field(default=None, max_length=255)
    reviewer_id: str | None = Field(default=None, max_length=255)
    review_text: str = Field(..., min_length=5, max_length=10000)
    rating: int = Field(..., ge=1, le=5)
    review_title: str | None = Field(default=None, max_length=500)
    marketplace_id: str | None = Field(default=None, max_length=255)

    @field_validator('review_text')
    @classmethod
    def validate_non_whitespace_text(cls, value: str) -> str:
        stripped = value.strip()
        if len(stripped) < 5:
            raise ValueError('review_text must contain at least 5 non-whitespace characters')
        return stripped


class ReviewAnalysisResponse(BaseModel):
    review_id: str
    label: str
    confidence: float = Field(
        ...,
        description='Raw predicted class probability from LogisticRegression (not post-hoc calibrated).',
    )
    risk_score: float = Field(
        ...,
        description='Raw model suspicion probability scaled 0-100 for CG-vs-OR classification.',
    )
    burst_score: float = Field(default=0.0, description='Unavailable in stateless single-review mode (0.0).')
    reviewer_risk: float = Field(default=0.0, description='Unavailable in stateless single-review mode (0.0).')
    seller_anomaly_score: float = Field(default=0.0, description='Unavailable in stateless single-review mode (0.0).')
    graph_suspicion_cluster: float = Field(default=0.0, description='Unavailable in stateless single-review mode (0.0).')
    explanation_tags: list[str] = []
    reasons: list[str]
    summary: str | None = None
    product: dict | None = None
    seller: dict | None = None
    created_at: datetime | None = None
