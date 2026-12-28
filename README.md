# TrustLens AI

TrustLens AI is a monorepo application for classifying product review text as **computer-generated (`CG`)** or **original (`OR`)** using a scikit-learn TF-IDF + linguistic pipeline, served through a FastAPI backend, a Next.js web interface, and a user-triggered Chrome Manifest V3 extension.

## What TrustLens AI Actually Does

- Accepts individual review text via the Next.js web analyzer or the Chrome extension (`Scan this page`).
- Extracts 8 row-level linguistic features alongside TF-IDF unigrams/bigrams and scores the review with a `LogisticRegression` classifier.
- Returns `Likely Genuine` (`OR`-like) or `Suspicious` (`CG`-like), raw class `confidence`, a `0–100` CG suspicion `risk_score`, and observed linguistic tags.
- Persists submitted reviews and basic entity records (`Product`, `Seller`, `Marketplace`, `Reviewer`) to SQLite (verified default; PostgreSQL support remains unverified).

## Main Capabilities

- **FastAPI Backend (`services/api/`):** Health/readiness endpoint (`GET /health`), JWT registration/login (`/api/v1/auth/*` with strict 72-byte bcrypt validation), and single-review classification (`POST /api/v1/reviews/analyze`).
- **Next.js Web App (`apps/web/`):** Live single-review analyzer with real `/health` status integration, dedicated error states, CSV result export, and preview layouts for secondary analytics routes.
- **Chrome Extension (`apps/extension/`):** User-triggered Manifest V3 extension using least-privilege `activeTab` + `scripting` permissions, structural review-card extraction with aggregate-rating exclusion, per-tab `chrome.storage.local` state, XSS-safe DOM rendering, and the redesigned **TrustLens Intelligence Console** popup and side panel (separating extracted review text from model interpretation). Live manual testing on a tested Flipkart `/product-reviews/` page extracted and analyzed 6 individual customer reviews (universal marketplace compatibility is not claimed).
- **ML Pipeline (`services/ml/`):** Reproducible, leak-free training script (`production_training.py`) and experiment notebook (`review_fraud_experiments.ipynb`).

## Architecture

```text
Next.js Web App (apps/web) ──┐
                             ├──▶ FastAPI Backend (services/api) ──▶ review_fraud_model.joblib
Chrome Extension (MV3) ──────┘           │
                                         ▼
                              SQLite / SQLAlchemy ORM
```

See [docs/architecture.md](docs/architecture.md) for the full Mermaid diagram and request flow.

## Technology Stack

- **Backend:** Python 3.10+, FastAPI, SQLAlchemy 2, Pydantic v2, `bcrypt`, `python-jose`
- **ML:** scikit-learn `1.7.2`, pandas, NumPy, joblib
- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Extension:** Chrome Manifest V3 (`activeTab`, `scripting`, `storage`, `sidePanel`)

## Repository Structure

```text
trustlens-ai-main/
├── .github/workflows/ci.yml
├── api/openapi.yaml
├── apps/
│   ├── extension/          # Chrome MV3 extension + Node unit tests
│   └── web/                # Next.js 14 web app
├── db/schema.sql           # Target PostgreSQL schema (reference only)
├── docs/
│   ├── architecture.md
│   ├── model-methodology.md
│   └── limitations.md
├── scripts/smoke_test.py   # CLI smoke test for running FastAPI server
├── services/
│   ├── api/                # FastAPI app, ORM models, inference, pytest suite
│   └── ml/                 # Training pipeline, notebook, model artifact, ML tests
├── .env.example
├── Makefile
├── pyproject.toml
└── LICENSE
```

## Prerequisites

- Python 3.10+
- Node.js 20+ and npm
- Google Chrome (optional, for loading `apps/extension/` unpacked)

## Local Setup

1. **Copy environment template (optional for local SQLite dev):**
   ```bash
   cp .env.example .env
   ```
   *(In `development`, an unset `SECRET_KEY` generates an ephemeral per-process dev key. Set a strong `SECRET_KEY` when `ENVIRONMENT=production`.)*

2. **Install backend dependencies:**
   ```bash
   cd services/api
   python -m pip install -r requirements.txt
   ```

3. **Install frontend dependencies:**
   ```bash
   cd apps/web
   npm ci
   ```

## Running the Application

### 1. Start the FastAPI Backend

```bash
cd services/api
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

A pre-trained `services/ml/models/review_fraud_model.joblib` artifact is included, so backend inference works immediately without downloading any dataset.

### 2. Start the Next.js Frontend

```bash
cd apps/web
npm run dev
```

Open `http://localhost:3000`.

### 3. Chrome Extension Installation and Usage

1. Open `chrome://extensions` in Chrome and enable **Developer mode**.
2. Click **Load unpacked** and select `apps/extension/`.
3. Ensure the FastAPI backend is running at `http://127.0.0.1:8000`.
4. Navigate to a supported review page (for example, a Flipkart product-reviews page).
5. Click the **TrustLens** toolbar icon on that tab (toolbar invocation grants temporary `activeTab` access for that tab).
6. Click **Scan this page** in the popup, and optionally open **Workspace** for the detailed side panel.

## Model Overview and Verified Metrics

The included model ([`services/ml/models/review_fraud_model.joblib`](services/ml/models/review_fraud_model.joblib)) combines `TfidfVectorizer` (1–2 n-grams, 10k features) with 8 row-level linguistic features (`StandardScaler`) and `LogisticRegression` (`random_state=42`) trained on `40,410` deduplicated `CG`-vs-`OR` reviews (`32,328` train / `8,082` test).

| Metric | Experiment B (Text + Linguistic) | 5-Fold Stratified CV |
| :--- | :---: | :---: |
| Accuracy | `0.9427` | `0.9399 ± 0.0026` |
| F1-Score | `0.9423` | `0.9395 ± 0.0026` |
| ROC-AUC | `0.9860` | `0.9850 ± 0.0011` |

**Important:** These metrics reflect performance on the balanced `CG`-vs-`OR` dataset only. They are not evidence of equivalent real-world marketplace fraud detection, and `risk_score` is a raw model probability (`0–100`), not a calibrated real-world fraud probability. See [docs/model-methodology.md](docs/model-methodology.md).

## Test Commands

Run any command block below directly from the repository root:

```bash
# Backend tests (13 tests, isolated SQLite)
(cd services/api && python -m pytest -v)

# ML pipeline tests (2 tests, synthetic data fixture)
python -m pytest services/ml/tests -v

# Chrome extension manifest, syntax, and unit tests (12 tests)
(cd apps/extension && \
  node -e "JSON.parse(require('fs').readFileSync('manifest.json','utf8'))" && \
  node --check src/shared/logic.js src/shared/ui.js src/content/content.js src/background/service-worker.js src/popup/popup.js src/sidepanel/sidepanel.js && \
  node --test tests/extension.test.mjs)

# Frontend lint, typecheck, and build
(cd apps/web && npm run lint && npx tsc --noEmit && npm run build)
```

## Verification Status

- **Automated Tests:** Backend (`13` pytest tests), ML pipeline (`2` synthetic-data pytest tests), Chrome extension (`12` Node tests + manifest/syntax checks), and Next.js (`npm run lint`, `npx tsc --noEmit`, `npm run build`) all pass.
- **Website & Live API Checks:** Verified HTTP `200` SSR route rendering across `/`, `/dashboard`, `/products`, `/sellers`, and `/alerts`, plus live `GET /health` (`200`) and `POST /api/v1/reviews/analyze` (`200` valid / `422` invalid) responses against FastAPI. Interactive web UI click-through was not automated in a browser.
- **Manual Chrome Extension Testing:** Verified `activeTab` toolbar scanning, Flipkart `/product-reviews/` extraction (6 individual customer reviews extracted and scored; aggregate rating summary excluded), and the redesigned **TrustLens Intelligence Console** popup and side panel in Chrome.

## Implemented vs. Preview-Only Functionality

| Feature | Status |
| :--- | :--- |
| Single-review CG-vs-OR classification (`POST /api/v1/reviews/analyze`) | **Implemented** |
| API & model health check (`GET /health`) | **Implemented** |
| User registration & login (`POST /api/v1/auth/register`, `/login`) | **Implemented** |
| Live web analyzer & Chrome extension popup/side panel | **Implemented** |
| `/dashboard`, `/products`, `/sellers`, `/alerts` pages | **Preview-only (static sample data)** |
| Reviewer behaviour, seller anomaly, burst, and graph detection | **Not implemented** |

## Dataset Availability and Retraining

- **Included model:** You can run backend inference immediately using the committed `services/ml/models/review_fraud_model.joblib`.
- **Retraining from scratch:** The original `fake_reviews.csv` dataset is **not distributed** in this public repository because its upstream provenance and redistribution license have not been established. To retrain locally, place an independently obtained, authorized copy at `services/ml/data/fake_reviews.csv` (with columns `label` using `CG`/`OR` and `text_`) and run:
  ```bash
  python -m services.ml.pipelines.production_training
  ```

## Limitations

See [docs/limitations.md](docs/limitations.md) for full details on classification scope, stateless inference, uncalibrated probabilities, and selector/structure-dependent extension extraction.

## License

[MIT](LICENSE)
