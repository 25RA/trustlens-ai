# Model Methodology

## Task Definition

The TrustLens AI classifier performs **computer-generated (`CG`) versus original (`OR`) review text classification** on individual reviews. It does not model reviewer history, seller networks, or temporal bursts.

## Dataset & Label Mapping

- **Training Input:** `services/ml/data/fake_reviews.csv` (`40,432` rows, `4` columns: `category`, `rating`, `label`, `text_`; `0` missing values).
- **Label Mapping:** `CG` (Computer-Generated) → `1` (`20,216` raw), `OR` (Original) → `0` (`20,216` raw).
- **Deduplication:** Normalized lowercase text deduplication removes `22` duplicate texts, leaving `40,410` unique rows (`20,215` `OR`, `20,195` `CG`).

## Leakage Prevention

1. Deduplication on normalized lowercase `review_text` runs **before** splitting (`0` train/test text overlap verified).
2. Stratified 80/20 split (`random_state=42`): `32,328` train rows / `8,082` test rows.
3. `TfidfVectorizer` and `StandardScaler` are fitted exclusively on training data inside a scikit-learn `Pipeline` / `ColumnTransformer`.
4. No group aggregations (`reviewer_id`, `seller_id`, `category`, or dataset-source identity) are used as features.

## Features & Model Architecture

- **Text Branch:** `TfidfVectorizer(min_df=3, ngram_range=(1, 2), max_features=10000, strip_accents='unicode', sublinear_tf=True)`.
- **Linguistic Branch (8 row-level features, scaled with `StandardScaler`):**
  - `review_text_len`
  - `word_count`
  - `avg_word_length`
  - `repetition_ratio` (`total_tokens / unique_tokens`)
  - `exclamation_count`
  - `uppercase_ratio`
  - `digit_count`
  - `sentiment_boost` (binary indicator for 12 common promotional/extreme phrases)
- **Classifier:** `LogisticRegression(max_iter=2000, solver='liblinear', random_state=42)`.

## Evaluation Results (Held-Out Test Set, `n = 8,082`)

| Experiment | Accuracy | Precision | Recall | F1-Score | ROC-AUC | Confusion Matrix `[[TN, FP], [FN, TP]]` |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Experiment A:** Text-Only Baseline | `0.9336` | `0.9411` | `0.9250` | `0.9330` | `0.9835` | `[[3809, 234], [303, 3736]]` |
| **Experiment B:** Text + Linguistic Features | `0.9427` | `0.9490` | `0.9356` | `0.9423` | `0.9860` | `[[3840, 203], [260, 3779]]` |

### Five-Fold Stratified Cross-Validation (Experiment B)

- **Accuracy:** `0.9399 ± 0.0026`
- **F1-Score:** `0.9395 ± 0.0026`
- **ROC-AUC:** `0.9850 ± 0.0011`

*Note: These metrics are internal to the balanced `CG`-vs-`OR` dataset and do not represent external validation on live marketplace traffic.*

## Inference Alignment

[`services/api/app/services/ml_inference.py`](../services/api/app/services/ml_inference.py) implements `extract_single_review_features()` with the exact same 8 feature definitions and column order (`LINGUISTIC_FEATURE_COLUMNS`) as [`services/ml/pipelines/unified_dataset_pipeline.py`](../services/ml/pipelines/unified_dataset_pipeline.py). Feature parity was verified across 100 dataset rows and 6 edge cases.
