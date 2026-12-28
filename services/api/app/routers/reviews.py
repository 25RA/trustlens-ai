import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.schemas.review import ReviewAnalysisRequest, ReviewAnalysisResponse
from app.services.ml_inference import ModelNotReadyError
from app.services.review_service import ReviewService

logger = logging.getLogger(__name__)

router = APIRouter(prefix='/reviews', tags=['reviews'])


@router.post('/analyze', response_model=ReviewAnalysisResponse)
def analyze_review(payload: ReviewAnalysisRequest, db: Session = Depends(get_db)):
    try:
        return ReviewService.analyze_review(db, payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    except ModelNotReadyError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception('Database error while persisting review analysis.')
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail='Unable to persist review analysis.',
        ) from exc


@router.get('/health')
def review_health():
    return {'status': 'ok'}
