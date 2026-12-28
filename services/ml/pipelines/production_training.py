from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import joblib
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from services.ml.pipelines.unified_dataset_pipeline import (
    LINGUISTIC_FEATURE_COLUMNS,
    UnifiedReviewDatasetBuilder,
    extract_linguistic_features,
)

ML_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_PATH = ML_ROOT / 'data' / 'fake_reviews.csv'
DEFAULT_OUTPUT_DIR = ML_ROOT / 'models'
RANDOM_STATE = 42


def prepare_training_data(data_path: str | Path, max_samples: int | None = None) -> pd.DataFrame:
    path = Path(data_path)
    if not path.exists():
        raise FileNotFoundError(f'Dataset file not found: {path}')

    builder = UnifiedReviewDatasetBuilder(path.parent)
    raw = builder.read_file(path)
    source = builder.infer_source(path)
    mapped = builder.map_columns(raw, source)
    mapped['source_dataset'] = source
    data = builder.standardize_types(mapped)
    data['label_numeric'] = builder.normalize_label(data['label'])

    data = data.dropna(subset=['review_text', 'label_numeric']).copy()
    data['review_text'] = data['review_text'].astype(str).str.strip()
    data = data[data['review_text'].str.len() > 0].copy()
    data['label_numeric'] = data['label_numeric'].astype(int)

    # Deduplicate normalized text before splitting to prevent train/test overlap.
    data['_text_norm'] = data['review_text'].str.lower()
    data = data.drop_duplicates(subset=['_text_norm']).drop(columns=['_text_norm']).reset_index(drop=True)

    if max_samples is not None and len(data) > max_samples:
        data = data.sample(n=max_samples, random_state=RANDOM_STATE).reset_index(drop=True)

    return extract_linguistic_features(data)


def _evaluate_model(pipeline: Pipeline, X_test: pd.DataFrame | pd.Series, y_test: pd.Series) -> dict:
    preds = pipeline.predict(X_test)
    probas = pipeline.predict_proba(X_test)[:, 1]
    return {
        'accuracy': round(float(accuracy_score(y_test, preds)), 4),
        'precision': round(float(precision_score(y_test, preds, zero_division=0)), 4),
        'recall': round(float(recall_score(y_test, preds, zero_division=0)), 4),
        'f1_score': round(float(f1_score(y_test, preds, zero_division=0)), 4),
        'roc_auc': round(float(roc_auc_score(y_test, probas)), 4),
        'confusion_matrix': confusion_matrix(y_test, preds).tolist(),
        'classification_report': classification_report(y_test, preds, zero_division=0, output_dict=True),
    }


def train_model(data_path: str | Path, output_dir: str | Path, max_samples: int | None = None) -> dict:
    df = prepare_training_data(data_path, max_samples=max_samples)
    if len(df) < 100:
        raise ValueError('Dataset is too small to train a reliable model.')

    y = df['label_numeric'].astype(int)
    train_df, test_df = train_test_split(
        df,
        test_size=0.2,
        random_state=RANDOM_STATE,
        stratify=y,
    )

    # Experiment A: Text-only baseline
    baseline_pipe = Pipeline([
        ('tfidf', TfidfVectorizer(min_df=3, ngram_range=(1, 2), max_features=10000, strip_accents='unicode', sublinear_tf=True)),
        ('classifier', LogisticRegression(max_iter=2000, solver='liblinear', random_state=RANDOM_STATE)),
    ])
    baseline_pipe.fit(train_df['review_text'], train_df['label_numeric'])
    baseline_metrics = _evaluate_model(baseline_pipe, test_df['review_text'], test_df['label_numeric'])

    # Experiment B: Text + row-level linguistic features
    preprocessor = ColumnTransformer(
        transformers=[
            ('text', TfidfVectorizer(min_df=3, ngram_range=(1, 2), max_features=10000, strip_accents='unicode', sublinear_tf=True), 'review_text'),
            ('numeric', StandardScaler(), LINGUISTIC_FEATURE_COLUMNS),
        ],
        remainder='drop',
    )
    pipeline = Pipeline([
        ('preprocessor', preprocessor),
        ('classifier', LogisticRegression(max_iter=2000, solver='liblinear', random_state=RANDOM_STATE)),
    ])

    feature_cols = ['review_text', *LINGUISTIC_FEATURE_COLUMNS]
    pipeline.fit(train_df[feature_cols], train_df['label_numeric'])
    combined_metrics = _evaluate_model(pipeline, test_df[feature_cols], test_df['label_numeric'])

    metrics = {
        **combined_metrics,
        'baseline_text_only': {
            'accuracy': baseline_metrics['accuracy'],
            'precision': baseline_metrics['precision'],
            'recall': baseline_metrics['recall'],
            'f1_score': baseline_metrics['f1_score'],
            'roc_auc': baseline_metrics['roc_auc'],
            'confusion_matrix': baseline_metrics['confusion_matrix'],
        },
        'dataset': {
            'source_file': Path(data_path).name,
            'total_deduplicated_rows': int(len(df)),
            'train_rows': int(len(train_df)),
            'test_rows': int(len(test_df)),
            'label_mapping': {'OR': 0, 'CG': 1},
        },
        'environment': {
            'python_version': sys.version.split()[0],
            'scikit_learn_version': sklearn.__version__,
            'joblib_version': joblib.__version__,
        },
    }

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    artifact = {
        'pipeline': pipeline,
        'numeric_feature_columns': LINGUISTIC_FEATURE_COLUMNS,
        'feature_columns': feature_cols,
        'metadata': {
            'labels': {'suspicious': 1, 'genuine': 0},
            'training_rows': int(len(train_df)),
            'test_rows': int(len(test_df)),
            'engineered_features': LINGUISTIC_FEATURE_COLUMNS,
            'python_version': sys.version.split()[0],
            'scikit_learn_version': sklearn.__version__,
        },
    }
    joblib.dump(artifact, output_dir / 'review_fraud_model.joblib')

    metrics_path = output_dir / 'training_metrics.json'
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding='utf-8')

    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description='Train the TrustLens fake review detector.')
    parser.add_argument('--data-path', type=str, default=str(DEFAULT_DATA_PATH), help='Path to CSV or parquet review dataset.')
    parser.add_argument('--output-dir', type=str, default=str(DEFAULT_OUTPUT_DIR), help='Directory to save model artifacts.')
    parser.add_argument('--max-samples', type=int, default=None, help='Optional cap on dataset rows.')
    args = parser.parse_args()

    metrics = train_model(args.data_path, args.output_dir, max_samples=args.max_samples)
    print(json.dumps({k: v for k, v in metrics.items() if k != 'classification_report'}, indent=2))


if __name__ == '__main__':
    main()
