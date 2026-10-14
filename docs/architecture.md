# TrustLens AI Architecture

## 1. Product objective
TrustLens AI is an e-commerce trust intelligence product that detects suspicious or manipulated reviews by combining NLP, behavioral analytics, burst detection, and graph-based fraud analysis.

## 2. Unique market position
Most review fraud tools focus only on text classification. TrustLens goes further by combining:
- review text authenticity analysis
- reviewer behavior scoring
- product and seller monitoring
- review burst detection
- duplicate and paraphrased review clustering
- product-level trust score and seller risk score
- real-time browser extension analysis for shoppers

This makes it a real business platform, not a toy ML demo.

## 3. System architecture overview

Client Layer
- Website dashboard
- Chrome extension
- Admin portal
- API consumers

Application Layer
- User auth and roles
- Review ingestion
- Product and seller services
- Feature engineering and scoring
- Explainability service
- Reporting and alerts

Data Layer
- PostgreSQL: core transactional data
- Redis: cache, queue, rate limit
- Vector DB: embeddings and similarity search
- Object storage: raw imports and artifacts
- Event bus: async review processing

ML Layer
- text classifier
- tabular behavioral model
- graph anomaly model
- explainability engine
- drift and retraining pipeline

Ops Layer
- Docker
- CI/CD
- monitoring
- logging
- security

## 4. High-level flow
1. Reviews are uploaded or fetched from marketplaces.
2. Raw review records are normalized and stored.
3. Feature extraction creates text, timing, behavior, and graph features.
4. Prediction service scores each review.
5. Explanation layer turns scores into human-readable reasons.
6. Product and seller risk scores are recalculated.
7. Dashboard and extension display the results.

## 5. Recommended technology stack
### Frontend
- Next.js
- TypeScript
- Tailwind CSS
- Recharts / ECharts
- shadcn/ui

### Backend
- FastAPI
- SQLAlchemy
- Celery
- Redis
- Pydantic

### ML
- Python
- scikit-learn
- XGBoost / LightGBM / CatBoost
- Transformers
- sentence-transformers
- SHAP
- NetworkX

### Data
- PostgreSQL
- pgvector
- Redis
- S3 / MinIO
- Kafka or RabbitMQ (optional for larger scale)

### Deployment
- Docker
- Kubernetes or ECS
- GitHub Actions
- Prometheus
- Grafana
- Sentry

## 6. Service breakdown
### Auth service
- login, registration, roles
- JWT tokens and refresh handling
- API key generation for integrations

### Review ingestion service
- accepts uploads or marketplace feeds
- validates records
- queues processing jobs

### Feature engineering service
- calculates review length, sentiment, duplicate score, burst score
- infers user/product behavior patterns
- stores structured features

### Model inference service
- runs text model and tabular model
- combines outputs into a final risk score

### Graph analysis service
- detects related user clusters
- identifies suspicious product/seller networks
- calculates coordinated manipulation signals

### Explainability service
- outputs reasons for suspicious classification
- supports human review and audit

### Dashboard API service
- exposes metrics, product risk, alerts, recent suspicious reviews

### Worker service
- handles long-running jobs: retraining, batch scoring, alerts

## 7. ML design
### Model strategy
Use a hybrid ensemble with three layers:
1. Text model: detects suspicious wording and review phrasing
2. Behavioral model: detects bursty and anomalous review patterns
3. Graph model: detects coordinated seller/user networks

### Candidate models
- ModernBERT / DeBERTa for text classification
- LightGBM / XGBoost for metadata features
- NetworkX + graph anomaly scoring for coordination detection

### Final scoring formula
final_score =
- 0.35 * text_model_score
- 0.30 * behavioral_model_score
- 0.20 * graph_anomaly_score
- 0.15 * burst_similarity_score

## 8. Explainability outputs
Each flagged review should output:
- Likely Suspicious / Needs Review / Likely Genuine
- confidence score
- top reasons, for example:
  - same user pattern across many products
  - review burst in short time window
  - duplicate wording cluster
  - rating anomaly relative to product
  - mismatch between sentiment and product context

## 9. Chrome extension capability
- detects product page context
- retrieves product and review trust score
- highlights suspicious reviews
- shows top reasons in popup or side panel
- allows user to report suspicious content
- displays product-level review risk overview

## 10. Database design
Core relational tables include:
- users
- marketplaces
- products
- sellers
- reviewers
- reviews
- review_features
- review_predictions
- review_explanations
- product_risk_scores
- seller_risk_scores
- review_clusters
- alerts
- model_versions

See [db/schema.sql](../db/schema.sql) for the full SQL schema.

## 11. API design
The backend exposes REST endpoints for:
- auth
- review upload and analysis
- product trust and seller risk
- dashboard overview
- alerts and model metadata

See [api/openapi.yaml](../api/openapi.yaml).

## 12. Production-readiness features
- role-based access control
- API keys
- audit logs
- secure secrets management
- scalable async workers
- model versioning
- retraining pipeline
- metrics and alerting
- health checks
- rollback-ready deployment

## 13. Deployment model
Recommended deployment:
- Frontend: Vercel or AWS Amplify
- Backend: Kubernetes or ECS
- PostgreSQL: managed RDS/Aurora/Postgres
- Redis: managed Redis
- Object storage: S3/MinIO
- Monitoring: Prometheus + Grafana + Sentry

## 14. MVP and scale roadmap
### MVP
- review upload and analysis
- risk score output
- product trust dashboard
- basic extension

### Post-MVP
- seller graph risk analysis
- burst detection
- model retraining pipeline
- enterprise reporting
- marketplace API integrations

## 15. Summary
TrustLens AI solves a real market problem by combining AI, behavioral signals, graph analysis, and explainability to detect review manipulation at scale.

It is designed for both product trust and marketplace quality monitoring, making it unique and operationally valuable.
