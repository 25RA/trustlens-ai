from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.schemas.review import ReviewAnalysisRequest, ReviewAnalysisResponse
from app.services.review_service import ReviewService

router = APIRouter(prefix="/reviews", tags=["reviews"])


@router.post("/analyze", response_model=ReviewAnalysisResponse)
def analyze_review(payload: ReviewAnalysisRequest, db: Session = Depends(get_db)):
    result = ReviewService.analyze_review(db, payload.model_dump())
    return result


@router.get("/health")
def review_health():
    return {"status": "ok"}
