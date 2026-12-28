# TrustLens AI

TrustLens AI is a machine learning project that classifies product review text as computer-generated (CG) or original (OR).

The project combines TF-IDF text features with linguistic features and a Logistic Regression classifier. The model is exposed through a FastAPI backend, a Next.js web application, and a Chrome extension.


## Overview

TrustLens analyzes individual review text and returns a classification:

- **CG:** Classified as computer-generated.
- **OR:** Classified as original.

Each prediction includes the model's class confidence, a CG suspicion score, and linguistic indicators extracted from the review.

The classification reflects patterns learned from the training dataset. It does not independently establish whether a review is fraudulent or authentic.

## Features

### Review Classification
- TF-IDF word unigrams and bigrams.
- Eight linguistic features extracted from review text.
- Logistic Regression classifier.
- Individual review analysis through the REST API.

### Web Application
- Single-review text analysis.
- API health status and error handling.
- CSV export of analysis results.
- Dashboard, products, sellers, and alerts interfaces (static preview data).

### Chrome Extension
- Chrome Manifest V3.
- User-triggered review extraction from product pages.
- Duplicate and aggregate-rating filtering.
- Individual review analysis through the TrustLens API.
- Popup and side-panel interfaces.
- Separate display of extracted review text and model predictions.

The extension has been manually tested on Flipkart product-review pages. Extraction depends on page structure; compatibility with other marketplaces has not been established.

### Backend
- FastAPI REST API.
- JWT-based registration and login.
- SQLAlchemy database integration.
- Model inference endpoint.
- SQLite as the verified default database.

## Architecture

```mermaid
flowchart TB
    WEB["Next.js Web Application"]
    EXT["Chrome Extension (Manifest V3)"]

    API["FastAPI Backend"]

    MODEL["Trained ML Model<br/>TF-IDF + Linguistic Features<br/>Logistic Regression"]
    DB[("SQLite Database")]

    TRAIN["ML Training Pipeline"]
    METRICS["training_metrics.json"]
    ARTIFACT["review_fraud_model.joblib"]

    WEB -->|"HTTP requests"| API
    EXT -->|"Health check and review analysis"| API

    API -->|"Inference"| MODEL
    API -->|"SQLAlchemy ORM"| DB

    TRAIN -->|"Exports trained model"| ARTIFACT
    TRAIN -->|"Writes evaluation results"| METRICS
    ARTIFACT -->|"Loaded at API startup"| MODEL
```

The training pipeline generates the model artifact and evaluation metrics. The FastAPI application loads the trained model during startup and uses it for inference.

SQLite is the verified database configuration. PostgreSQL runtime and migration behaviour remain unverified.

For additional details, see [Architecture](docs/architecture.md).

## Screenshots

<!-- Add screenshots of the Chrome extension here -->

### Chrome Extension

| Extension Popup | Extension Side Panel |
|:---:|:---:|
| ![TrustLens extension popup](docs/images/extension-popup.png) | ![TrustLens extension side panel](docs/images/extension-sidepanel.png) |


## Technology Stack

| Component | Technologies |
|---|---|
| Machine Learning | Python, scikit-learn, pandas, NumPy, joblib |
| Backend | FastAPI, SQLAlchemy, Pydantic, JWT |
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS |
| Browser Extension | Chrome Manifest V3, JavaScript |
| Database | SQLite |
| Testing | pytest, Node.js test runner, ESLint |

## Machine Learning

The classification pipeline combines two feature groups.

**Text features**
- TF-IDF vectorization.
- Word unigrams and bigrams.
- Maximum vocabulary size of 10,000 features.

**Linguistic features**
- Eight numerical features extracted from review text.
- StandardScaler applied to the linguistic features.

The combined feature representation is passed to a Logistic Regression classifier.

### Evaluation Results

The model was evaluated on a balanced CG-vs-OR dataset containing 40,410 unique normalized reviews.

| Metric | Test Set | 5-Fold Cross-Validation |
|---|---:|---:|
| Accuracy | 94.27% | 93.99% ± 0.26% |
| F1-score | 94.23% | 93.95% ± 0.26% |
| ROC-AUC | 98.60% | 98.50% ± 0.11% |

These results apply to the dataset and classification task used during evaluation. They should not be interpreted as real-world marketplace fraud detection performance.

The CG suspicion score is derived from the model's raw class probability. It is not calibrated as a real-world fraud probability.

Further details: [Model Methodology](docs/model-methodology.md).

## Setup

### Requirements

- Python 3.10 or later
- Node.js 20 or later
- npm
- Google Chrome (for the browser extension)

### Clone the Repository

```bash
git clone https://github.com/25RA/trustlens-ai.git
cd trustlens-ai
```

### Backend

Create and activate a virtual environment:

```powershell
cd services/api
python -m venv .venv
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Start the API:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API runs at `http://127.0.0.1:8000`.

Health endpoint: `http://127.0.0.1:8000/health`

### Frontend

Open another terminal from the repository root:

```bash
cd apps/web
npm ci
npm run dev
```

Open `http://localhost:3000`.

### Chrome Extension

1. Start the FastAPI backend.
2. Open `chrome://extensions` in Chrome.
3. Enable Developer mode.
4. Select **Load unpacked**.
5. Select the `apps/extension/` directory.
6. Open a supported product-review page.
7. Click the TrustLens toolbar icon and select **Scan this page**.

The toolbar action is required to grant temporary `activeTab` permission for the current tab.

## Running Tests

Run the following commands from the repository root.

**Backend**

```bash
cd services/api
python -m pytest -v
```

**Machine Learning**

```bash
python -m pytest services/ml/tests -v
```

**Chrome Extension**

```bash
cd apps/extension
node --test tests/extension.test.mjs
```

**Frontend**

```bash
cd apps/web
npm run lint
npx tsc --noEmit
npm run build
```

## Dataset and Model

The trained model is included at:

`services/ml/models/review_fraud_model.joblib`

It can be used for inference without downloading the original training dataset.

The training dataset is not included in this repository because its upstream provenance and redistribution license have not been established.

Retraining requires an independently obtained and authorized dataset with the expected `label` and `text_` columns. The expected labels are `CG` and `OR`.

Training pipeline:

`services/ml/pipelines/production_training.py`

Experiment notebook:

`services/ml/notebooks/review_fraud_experiments.ipynb`

## Limitations

- The model classifies individual review text; it does not analyze reviewer history or purchasing behaviour.
- Seller anomaly detection, coordinated campaigns, burst detection, and graph-based detection are not implemented.
- Dashboard, products, sellers, and alerts pages currently display static sample data.
- Extension extraction depends on the structure of supported webpages.
- Model confidence scores are not calibrated real-world fraud probabilities.
- PostgreSQL runtime and migration behaviour have not been verified.
