from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from services.ml.pipelines.unified_dataset_pipeline import compute_behavioral_features

NUMERIC_FEATURES = [
    'review_text_len',
    'sentiment_boost',
    'repetition_ratio',
    'rating_deviation',
    'review_count_per_reviewer',
    'reviewer_burst_score',
    'seller_burst_score',
    'seller_anomaly_score',
    'reviewer_risk_score',
    'timestamp_burst_score',
    'suspicion_signal_score',
]


def prepare_training_data(data_path: str | Path, max_samples: int | None = None) -> pd.DataFrame:
    data = pd.read_parquet(data_path)
    data = compute_behavioral_features(data)
    if 'review_text' not in data.columns:
        raise ValueError('Dataset is missing the review_text column required for training.')

    data = data[data['review_text'].notna()].copy()
    data['review_text'] = data['review_text'].astype(str).str.strip()
    data['label_numeric'] = pd.to_numeric(data['label_numeric'], errors='coerce')
    data = data.dropna(subset=['label_numeric']).copy()
    data['label_numeric'] = data['label_numeric'].astype(int)

    if max_samples is not None and len(data) > max_samples:
        data = data.sample(n=max_samples, random_state=42)
    return data


def train_model(data_path: str | Path, output_dir: str | Path, max_samples: int | None = 200000) -> dict:
    df = prepare_training_data(data_path, max_samples=max_samples)
    if len(df) < 100:
        raise ValueError('Dataset is too small to train a reliable model.')

    y = df['label_numeric'].astype(int)
    train_df, test_df = train_test_split(
        df,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    text_vectorizer = TfidfVectorizer(
        min_df=3,
        ngram_range=(1, 2),
        max_features=5000,
        strip_accents='unicode',
        sublinear_tf=True,
    )
    preprocessor = ColumnTransformer(
        transformers=[
            ('text', text_vectorizer, 'review_text'),
            ('numeric', 'passthrough', NUMERIC_FEATURES),
        ],
        remainder='drop',
    )

    model = LogisticRegression(max_iter=2000, class_weight='balanced', solver='liblinear')
    pipeline = Pipeline([
        ('preprocessor', preprocessor),
        ('classifier', model),
    ])

    X_train = train_df[['review_text', *NUMERIC_FEATURES]]
    X_test = test_df[['review_text', *NUMERIC_FEATURES]]
    y_train = train_df['label_numeric'].astype(int)
    y_test = test_df['label_numeric'].astype(int)

    pipeline.fit(X_train, y_train)
    preds = pipeline.predict(X_test)
    probas = pipeline.predict_proba(X_test)[:, 1]

    metrics = {
        'accuracy': round(float(accuracy_score(y_test, preds)), 4),
        'f1_score': round(float(f1_score(y_test, preds, zero_division=0)), 4),
        'roc_auc': round(float(roc_auc_score(y_test, probas)), 4),
        'classification_report': classification_report(y_test, preds, zero_division=0, output_dict=True),
    }

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    artifact = {
        'pipeline': pipeline,
        'numeric_feature_columns': NUMERIC_FEATURES,
        'feature_columns': ['review_text', *NUMERIC_FEATURES],
        'metadata': {
            'labels': {'suspicious': 1, 'genuine': 0},
            'training_rows': len(df),
            'test_rows': len(X_test),
            'engineered_features': NUMERIC_FEATURES,
        },
    }
    joblib.dump(artifact, output_dir / 'review_fraud_model.joblib')

    metrics_path = output_dir / 'training_metrics.json'
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding='utf-8')

    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description='Train a production-ready fake review detector on merged public datasets.')
    parser.add_argument('--data-path', type=str, required=True, help='Path to a parquet file produced by the unified merge pipeline.')
    parser.add_argument('--output-dir', type=str, default='services/ml/models', help='Directory to save model artifacts.')
    parser.add_argument('--max-samples', type=int, default=200000, help='Sample count to use for faster training on large datasets.')
    args = parser.parse_args()

    metrics = train_model(args.data_path, args.output_dir, max_samples=args.max_samples)
    print(json.dumps(metrics, indent=2))


if __name__ == '__main__':
    main()
