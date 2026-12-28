# TrustLens AI Architecture

This document describes the **implemented** architecture of TrustLens AI.

## System Overview

TrustLens AI consists of four components:

1. **Next.js Web App (`apps/web/`):** Provides the live single-review analyzer (`/`) and static preview layouts for `/dashboard`, `/products`, `/sellers`, and `/alerts`.
2. **Chrome Extension (`apps/extension/`):** Manifest V3 extension with explicit user-triggered scanning (`activeTab` + `scripting`), popup, and side panel.
3. **FastAPI Backend (`services/api/`):** Exposes `/health`, `/api/v1/auth/register`, `/api/v1/auth/login`, and `/api/v1/reviews/analyze`, persisting records via SQLAlchemy (SQLite is the verified default; PostgreSQL support via `DATABASE_URL` remains unverified).
4. **ML Pipeline (`services/ml/`):** Trains and serializes the scikit-learn TF-IDF + linguistic `LogisticRegression` pipeline (`services/ml/models/review_fraud_model.joblib`), which FastAPI preloads at startup via `lifespan`.

## Architecture Diagram

```mermaid
flowchart LR
    Web["Next.js Web App (apps/web)"] -->|"GET /health, POST /api/v1/reviews/analyze"| API["FastAPI Backend (services/api)"]
    Ext["Chrome Extension MV3 (apps/extension)"] -->|"User-triggered scan: GET /health, POST /api/v1/reviews/analyze"| API
    API -->|"Lifespan preload & inference"| Model["review_fraud_model.joblib (scikit-learn)"]
    API -->|"SQLAlchemy ORM"| DB["SQLite (verified default)"]
    ML["ML Training Pipeline (services/ml)"] -->|"Trains & exports"| Model
    ML -->|"Writes metrics"| Metrics["training_metrics.json"]
```

## Request Data Flow (`POST /api/v1/reviews/analyze`)

1. The client (`apps/web` or `apps/extension`) sends JSON `{ product_id, review_text, rating, ... }`.
2. Pydantic (`ReviewAnalysisRequest`) validates `rating` (`1..5`) and `review_text` (at least `5` non-whitespace characters).
3. `ml_inference.predict_review_suspicion()` extracts 8 row-level linguistic features from `review_text` and runs the preloaded `ColumnTransformer` + `LogisticRegression` pipeline.
4. `ReviewService.analyze_review()` ensures parent `Marketplace`, `Seller`, `Product`, and `Reviewer` rows exist (incrementing `Reviewer.review_count` on repeat submissions) and persists the `Review` row.
5. FastAPI returns `label` (`Likely Genuine` or `Suspicious`), raw class `confidence`, `risk_score` (`0–100`), `explanation_tags`, `reasons`, and `0.0` compatibility placeholders for `burst_score`, `reviewer_risk`, `seller_anomaly_score`, and `graph_suspicion_cluster` (not actual measured signals).
