from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from app.models.review import Review
from app.models.reviewer import Reviewer
from app.services.ml_inference import predict_review_suspicion


class ReviewService:
    @staticmethod
    def analyze_review(db: Session, payload: dict) -> dict:
        review_text = payload.get("review_text", "")
        if not review_text or len(review_text.strip()) < 5:
            raise ValueError("Review text is too short for analysis")

        ml_result = predict_review_suspicion(
            review_text=review_text,
            rating=payload.get("rating"),
            seller_id=payload.get("seller_id"),
            reviewer_id=payload.get("reviewer_id"),
        )
        label = ml_result["label"]
        confidence = ml_result["confidence"]

        review_id = str(uuid4())
        reviewer_id = payload.get("reviewer_id") or str(uuid4())

        reviewer = db.query(Reviewer).filter(Reviewer.id == reviewer_id).first()
        if reviewer is None:
            reviewer = Reviewer(
                id=reviewer_id,
                marketplace_id=payload.get("marketplace_id"),
                external_reviewer_id=reviewer_id,
                username="anonymous_user",
                review_count=1,
                first_review_date=datetime.now(timezone.utc),
                last_review_date=datetime.now(timezone.utc),
                risk_score=ml_result["risk_score"] / 100,
            )
            db.add(reviewer)
            db.flush()

        review = Review(
            id=review_id,
            product_id=payload.get("product_id"),
            seller_id=payload.get("seller_id"),
            marketplace_id=payload.get("marketplace_id"),
            reviewer_id=reviewer_id,
            review_title=payload.get("review_title"),
            review_text=review_text,
            rating=payload.get("rating"),
            sentiment_score=confidence,
            review_date=datetime.now(timezone.utc),
            review_language="en",
            duplicate_group_id=None,
            is_deleted=False,
        )
        db.add(review)
        db.commit()
        db.refresh(review)

        return {
            "review_id": review_id,
            "label": label,
            "confidence": round(confidence, 4),
            "risk_score": round(ml_result["risk_score"], 2),
            "burst_score": round(ml_result.get("burst_score", 0.0), 4),
            "reviewer_risk": round(ml_result.get("reviewer_risk", 0.0), 4),
            "seller_anomaly_score": round(ml_result.get("seller_anomaly_score", 0.0), 4),
            "graph_suspicion_cluster": round(ml_result.get("graph_suspicion_cluster", 0.0), 4),
            "explanation_tags": ml_result.get("explanation_tags", []),
            "reasons": ml_result["reasons"],
            "summary": ml_result["summary"],
            "product": {"id": payload.get("product_id")},
            "seller": {"id": payload.get("seller_id")},
            "created_at": datetime.now(timezone.utc),
        }
