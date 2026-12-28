import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.db import Base, engine
from app.models import Marketplace, Product, Review, Reviewer, Seller, User  # noqa: F401
from app.routers.auth import router as auth_router
from app.routers.reviews import router as reviews_router
from app.services.ml_inference import get_model_status, init_model

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    model_loaded = init_model()
    if not model_loaded:
        logger.warning('API started in degraded mode: ML model artifact could not be loaded.')
    yield


app = FastAPI(title=settings.app_name, version='1.0.0', lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception('Unhandled server exception: %s', type(exc).__name__)
    return JSONResponse(status_code=500, content={'detail': 'Internal server error'})


app.include_router(auth_router, prefix=settings.api_prefix)
app.include_router(reviews_router, prefix=settings.api_prefix)


@app.get('/health')
def health_check():
    model_info = get_model_status()
    return {
        'status': 'ok' if model_info['model_ready'] else 'degraded',
        'api': 'ok',
        **model_info,
    }
