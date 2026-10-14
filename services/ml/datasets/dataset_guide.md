# Review fraud detection dataset strategy

This project uses a hybrid dataset strategy to support real e-commerce review analysis.

## Recommended public datasets

1. Amazon Reviews dataset
   - Main source: Kaggle or public e-commerce repositories
   - Use for authentic product, seller, reviewer, and review text signals
   - Key fields: product_id, user_id, rating, review_text, timestamp, category

2. Yelp Open Dataset
   - Use for time-burst and user-activity anomaly detection
   - Key fields: user_id, business_id, timestamp, review_text, rating

3. Public fake-review / opinion-spam corpora
   - Use for suspicious-label supervision
   - Examples include benchmark datasets for deceptive reviews and opinion spam detection

## Why this combination is important
A single review text dataset is not enough. We need both:
- real, authentic review behavior
- labeled suspicious review examples
- metadata for timing, user frequency, and product-level anomalies

## Data pipeline goal
The system should:
- load real review data from CSV/Parquet files
- normalize fields into a unified schema
- compute behavioral features
- train a suspicious-vs-genuine classifier
- call the backend analysis endpoint with production-ready payloads
