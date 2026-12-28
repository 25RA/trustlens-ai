# Known Limitations

1. **CG-vs-OR Classification Scope:** The model is trained to distinguish synthetic computer-generated (`CG`) reviews from original (`OR`) Amazon-style reviews. It is not trained on real-world human-written paid spam, incentivized reviews, or coordinated review rings.
2. **Dataset Provenance & Redistribution:** The training file `services/ml/data/fake_reviews.csv` is excluded from the public repository because its upstream redistribution license and provenance have not been established.
3. **Balanced Training Distribution:** The dataset is balanced (~50% `CG` / 50% `OR`), whereas real e-commerce review streams have a much lower base rate of synthetic reviews.
4. **Uncalibrated Probabilities:** `confidence` and `risk_score` are derived directly from `LogisticRegression.predict_proba()` on the balanced training distribution; they are not calibrated real-world fraud probabilities.
5. **Stateless Single-Review Inference:** The backend does **not** currently implement:
   - Reviewer behaviour or velocity profiling
   - Seller anomaly scoring
   - Graph-based fraud network detection
   - Temporal review-burst detection
   The API returns `0.0` for `burst_score`, `reviewer_risk`, `seller_anomaly_score`, and `graph_suspicion_cluster` for schema compatibility, and the UI marks these signals as unavailable.
6. **Preview-Only Secondary Pages:** In `apps/web/`, `/dashboard`, `/products`, `/sellers`, and `/alerts` display static sample data and client-side sample CSV exports; no backend aggregation endpoints exist for them.
7. **Chrome Extension Extraction & Verification:**
   - DOM extraction relies on generic CSS selectors (`.review`, `[data-hook="review-body"]`, etc.) and is not tuned for comprehensive marketplace compatibility.
   - Extension logic, manifest, and syntax are verified with automated Node tests, but interactive Chrome browser UI testing remains a manual verification step.
