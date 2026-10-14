# TrustLens AI

TrustLens AI is a production-style review trust intelligence platform built to detect fake, manipulated, and coordinated product reviews across e-commerce ecosystems.

<div align="center">

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js&logoColor=white)](https://nextjs.org)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

## Overview

Fake reviews are one of the biggest trust problems in online commerce. They manipulate buying decisions, damage brand reputation, and reduce customer confidence in digital marketplaces.

TrustLens AI solves this by combining:
- review text analysis
- behavioral anomaly detection
- burst and timing analysis
- seller and reviewer risk scoring
- explainable AI outputs
- live browser-based review inspection

The result is a practical platform that helps consumers, marketplace teams, and merchants spot suspicious review activity before it causes real damage.

## Why this matters

Online shoppers often trust star ratings without understanding whether the reviews are authentic. In reality, a product can appear highly rated because of coordinated manipulation rather than genuine customer feedback.

TrustLens gives a clearer answer:
- Is this review likely genuine?
- Is this product being boosted by suspicious activity?
- Does this seller show abnormal review patterns?
- Are multiple reviews clustered in unusual time windows?

## Product vision

TrustLens is not just a fake-review classifier. It is a review trust intelligence platform that helps organizations monitor review integrity across products, sellers, and consumer trust signals.

## Core features

- Review authenticity scoring with explainable reasoning
- Suspicious review flagging for duplicate text, burst patterns, and anomaly behavior
- Seller risk dashboards and product-level trust alerts
- Review burst and timing pattern detection
- Reviewer behavior profiling and suspicious pattern tracking
- Live marketplace review analysis via Chrome extension
- Premium SaaS-style analytics dashboard
- Designed for production-ready deployment and future scaling

## Solution architecture

```text
Marketplace / Product Pages
        |
        v
Chrome Extension (live review capture + live analysis)
        |
        v
FastAPI Backend
  - review ingestion
  - scoring API
  - risk explanation engine
  - seller/product insights
        |
        v
ML + Feature Pipeline
  - NLP risk features
  - review behavior features
  - burst/timing anomaly features
  - seller/reviewer anomaly features
        |
        v
PostgreSQL / Redis / Model Artifact Store
        |
        v
Dashboard + Alerts + Reporting
```

For the full system design, see:
- [docs/architecture.md](docs/architecture.md)
- [docs/trustlens-complete-technical-document.md](docs/trustlens-complete-technical-document.md)
- [docs/trustlens-presentation-pack.md](docs/trustlens-presentation-pack.md)

## ML and intelligence model

This project uses a hybrid fraud-detection approach that combines:

- text-based signals from review content
- sentiment irregularity and rating mismatch checks
- duplicate and repeated phrasing detection
- timestamp burst analysis
- reviewer-level risk profiling
- seller-level anomaly behavior
- graph-like suspicious coordination patterns

The core model is built around a practical production-oriented pipeline using:
- scikit-learn
- TF-IDF vectorization
- logistic regression / ensemble-style scoring approach
- engineered behavioral features for suspicious review patterns

This makes the model more useful than a plain text-only detector because user actions and timing patterns are often more informative than review wording alone.

## Dataset strategy

The project is designed around real-world review data sources such as:
- Amazon product review datasets
- marketplace review corpora
- opinion spam / fake-review benchmarks
- behavioral review metadata patterns from public e-commerce data

The data is used to simulate realistic trust-analysis pipelines and to train a fraud-detection model that can generalize to real marketplace conditions.

## Tech stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend
- FastAPI
- SQLAlchemy
- PostgreSQL
- Redis
- Celery

### ML / intelligence
- Python
- scikit-learn
- pandas
- NumPy
- joblib
- Transformers / NLP tooling
- graph and anomaly features

### Browser extension
- Chrome extension manifest v3
- content scripts
- service worker
- side panel + popup UI

### Deployment / infrastructure
- Docker
- Docker Compose
- production-ready monorepo structure

## Project structure

```text
trustlens-project/
├── apps/
│   ├── web/                # SaaS dashboard (Next.js)
│   └── extension/          # Chrome extension for live review detection
├── services/
│   ├── api/                # FastAPI backend
│   ├── ml/                 # ML training and inference pipeline
│   └── worker/             # asynchronous jobs / future background processing
├── db/
│   └── schema.sql          # database schema
├── docs/
│   ├── architecture.md
│   ├── trustlens-full-project-script.md
│   ├── trustlens-presentation-pack.md
│   └── trustlens-complete-technical-document.md
├── api/
│   └── openapi.yaml        # API specification
├── infra/
│   └── docker/
├── .env.example
├── docker-compose.yml
├── pyproject.toml
├── README.md
├── project-structure.txt
└── LICENSE
```

## How the product works

### 1. Review ingestion
Reviews can come from:
- dashboard upload
- marketplace scraping or API connectors
- browser extension payloads
- product pages inspected by the extension

### 2. Feature extraction
For each review, the system evaluates:
- word patterns and suspicious repetition
- sentiment irregularity
- review-time clustering
- rating deviation
- reviewer consistency / anomaly score
- seller-level risk profile
- product-level suspicious review patterns

### 3. Risk scoring
The model outputs a trust classification such as:
- Likely Genuine
- Needs Review
- Suspicious

It also returns explanation tags such as:
- duplicate phrase pattern
- timestamp burst cluster
- unusual reviewer behavior
- seller anomaly pattern

### 4. Dashboard and alerting
The web app visualizes:
- overall risk trends
- suspicious products and sellers
- flagged review examples
- score distribution
- alert summaries

### 5. Live extension detection
The Chrome extension watches product pages and sends review data to the backend for live evaluation. It then shows trust signals directly to the user inside the browser.

## API overview

The backend exposes review-analysis endpoints for both the dashboard and the browser extension.

Core routes include:
- review analysis
- seller risk retrieval
- product trust summaries
- alert data
- health checks

API contract details are documented in:
- [api/openapi.yaml](api/openapi.yaml)

## Local development

### Prerequisites
- Python 3.11+
- Node.js 18+
- npm
- Docker + Docker Compose (optional, for local services)

### 1. Clone the repository

```bash
git clone <repository-url>
cd trustlens-project
```

### 2. Set up backend environment

```bash
cd services/api
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Set up ML environment

```bash
cd ../ml
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 4. Install frontend dependencies

```bash
cd ../../apps/web
npm install
```

### 5. Run backend

```bash
cd ../../services/api
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 6. Run frontend

```bash
cd ../../apps/web
npm run dev
```

### 7. Run Docker services (optional)

```bash
docker-compose up --build
```

## Chrome extension usage

The extension is designed to work as a live review trust assistant on e-commerce sites.

How it works:
- reads reviews from the current product page
- extracts review text, star ratings, and timestamps
- packages the review data into a request payload
- sends that payload to the backend API
- displays trust classification, score, and reasoning in the extension popup or side panel

## Current project status

This project is currently structured as a strong MVP / startup-grade proof of concept with:
- premium dashboard UX
- live browser-analysis flow
- explainable review trust logic
- real-data-oriented ML pipeline design
- production-ready monorepo architecture foundation

This is a credible product foundation for a real market problem and can be extended into a larger monitoring platform.

## Future roadmap

The next growth stages include:
- deeper marketplace integrations
- multi-store seller intelligence
- graph-based fraud network detection
- enterprise compliance and audit logging
- multi-tenant capabilities
- richer model retraining pipelines
- deployment automation and production observability

## Documentation

- [docs/architecture.md](docs/architecture.md) — system architecture and flow
- [docs/trustlens-full-project-script.md](docs/trustlens-full-project-script.md) — project journey and narrative
- [docs/trustlens-presentation-pack.md](docs/trustlens-presentation-pack.md) — client, professor, and demo presentation pack
- [docs/trustlens-complete-technical-document.md](docs/trustlens-complete-technical-document.md) — full technical deep dive
- [api/openapi.yaml](api/openapi.yaml) — API design contract
- [db/schema.sql](db/schema.sql) — database schema

## Why TrustLens is different

This project is built for real-world trust problems, not just a generic demo. It blends:
- business value
- technical depth
- explainability
- e-commerce relevance
- premium product presentation

That combination makes it more realistic, more persuasive, and more relevant to the current market problem.

## License

This project is currently distributed under the MIT license unless otherwise specified.

## Final note

TrustLens AI is positioned as a serious review trust intelligence platform for e-commerce ecosystems, helping brands, marketplaces, and customers detect deceptive review patterns early and protect digital trust.
