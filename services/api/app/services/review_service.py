from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from app.models.marketplace import Marketplace
from app.models.product import Product
from app.models.review import Review
from app.models.reviewer import Reviewer
from app.models.seller import Seller
from app.services.ml_inference import predict_review_suspicion


def _ensure_marketplace(db: Session, marketplace_id: str | None) -> str | None:
    if not marketplace_id:
        return None
    existing = db.query(Marketplace).filter(Marketplace.id == marketplace_id).first()
    if existing is None:
        db.add(Marketplace(id=marketplace_id, name=marketplace_id))
        db.flush()
    return marketplace_id


def _ensure_seller(db: Session, seller_id: str | None, marketplace_id: str | None) -> str | None:
    if not seller_id:
        return None
    existing = db.query(Seller).filter(Seller.id == seller_id).first()
    if existing is None:
        db.add(
            Seller(
                id=seller_id,
                marketplace_id=marketplace_id,
                external_seller_id=seller_id,
                name=seller_id,
            )
        )
        db.flush()
    return seller_id


def _ensure_product(
    db: Session,
    product_id: str | None,
    seller_id: str | None,
    marketplace_id: str | None,
) -> str | None:
    if not product_id:
        return None
    existing = db.query(Product).filter(Product.id == product_id).first()
    if existing is None:
        db.add(
            Product(
                id=product_id,
                marketplace_id=marketplace_id,
                external_product_id=product_id,
                title=product_id,
                seller_id=seller_id,
            )
        )
        db.flush()
    return product_id


class ReviewService:
    @staticmethod
    def analyze_review(db: Session, payload: dict) -> dict:
        review_text = (payload.get('review_text') or '').strip()
        if len(review_text) < 5:
            raise ValueError('Review text must contain at least 5 non-whitespace characters.')

        ml_result = predict_review_suspicion(
            review_text=review_text,
            rating=payload.get('rating'),
            seller_id=payload.get('seller_id'),
            reviewer_id=payload.get('reviewer_id'),
        )

        now = datetime.now(timezone.utc)
        review_id = str(uuid4())
        marketplace_id = _ensure_marketplace(db, payload.get('marketplace_id'))
        seller_id = _ensure_seller(db, payload.get('seller_id'), marketplace_id)
        product_id = _ensure_product(db, payload.get('product_id'), seller_id, marketplace_id)
        reviewer_id = payload.get('reviewer_id') or str(uuid4())

        reviewer = db.query(Reviewer).filter(Reviewer.id == reviewer_id).first()
        if reviewer is None:
            reviewer = Reviewer(
                id=reviewer_id,
                marketplace_id=marketplace_id,
                external_reviewer_id=reviewer_id,
                username='anonymous_user',
                review_count=1,
                first_review_date=now,
                last_review_date=now,
                risk_score=round(ml_result['risk_score'] / 100, 4),
            )
            db.add(reviewer)
            db.flush()
        else:
            reviewer.review_count = (reviewer.review_count or 0) + 1
            reviewer.last_review_date = now
            reviewer.risk_score = round(ml_result['risk_score'] / 100, 4)

        review = Review(
            id=review_id,
            product_id=product_id,
            seller_id=seller_id,
            marketplace_id=marketplace_id,
            reviewer_id=reviewer_id,
            review_title=payload.get('review_title'),
            review_text=review_text,
            rating=payload.get('rating'),
            sentiment_score=None,
            review_date=now,
            review_language='en',
            duplicate_group_id=None,
            is_deleted=False,
        )
        db.add(review)
        db.commit()
        db.refresh(review)

        return {
            'review_id': review_id,
            'label': ml_result['label'],
            'confidence': round(ml_result['confidence'], 4),
            'risk_score': round(ml_result['risk_score'], 2),
            'burst_score': 0.0,
            'reviewer_risk': 0.0,
            'seller_anomaly_score': 0.0,
            'graph_suspicion_cluster': 0.0,
            'explanation_tags': ml_result.get('explanation_tags', []),
            'reasons': ml_result['reasons'],
            'summary': ml_result['summary'],
            'product': {'id': product_id},
            'seller': {'id': seller_id},
            'created_at': now,
        }
