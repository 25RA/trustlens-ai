import json
import sys
from pathlib import Path

import joblib
import pandas as pd

REPO_ROOT = Path(__file__).resolve().parents[3]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from services.ml.pipelines.production_training import prepare_training_data, train_model  # noqa: E402
from services.ml.pipelines.unified_dataset_pipeline import (  # noqa: E402
    LINGUISTIC_FEATURE_COLUMNS,
    UnifiedReviewDatasetBuilder,
)


def _write_synthetic_csv(csv_path: Path) -> None:
    rows = []
    for i in range(60):
        rows.append({
            'category': 'Electronics_5',
            'rating': 5.0,
            'label': 'CG',
            'text_': f'Love this product {i}! Amazing quality, best purchase ever! Highly recommend!',
        })
        rows.append({
            'category': 'Electronics_5',
            'rating': 4.0,
            'label': 'OR',
            'text_': f'Used item {i} for three weeks at my desk. Build is decent and the cable length fits fine.',
        })
    # Add 2 exact duplicates to verify deduplication.
    rows.append(rows[0].copy())
    rows.append(rows[1].copy())
    pd.DataFrame(rows).to_csv(csv_path, index=False)


def test_prepare_training_data_deduplicates_and_maps_labels(tmp_path: Path):
    csv_path = tmp_path / 'synthetic_reviews.csv'
    _write_synthetic_csv(csv_path)

    builder = UnifiedReviewDatasetBuilder(tmp_path)
    raw = builder.build()
    assert len(raw) == 122

    prepared = prepare_training_data(csv_path)
    assert len(prepared) == 120
    assert set(prepared['label_numeric'].unique()) == {0, 1}
    for col in LINGUISTIC_FEATURE_COLUMNS:
        assert col in prepared.columns


def test_train_model_serializes_artifact_and_metrics_without_touching_prod(tmp_path: Path):
    csv_path = tmp_path / 'synthetic_reviews.csv'
    out_dir = tmp_path / 'models'
    _write_synthetic_csv(csv_path)

    metrics = train_model(csv_path, out_dir)
    assert metrics['dataset']['total_deduplicated_rows'] == 120
    assert metrics['dataset']['train_rows'] == 96
    assert metrics['dataset']['test_rows'] == 24
    assert 0.0 <= metrics['accuracy'] <= 1.0
    assert 0.0 <= metrics['f1_score'] <= 1.0
    assert 0.0 <= metrics['roc_auc'] <= 1.0
    assert 'baseline_text_only' in metrics

    model_file = out_dir / 'review_fraud_model.joblib'
    metrics_file = out_dir / 'training_metrics.json'
    assert model_file.exists()
    assert metrics_file.exists()

    loaded_metrics = json.loads(metrics_file.read_text(encoding='utf-8'))
    assert loaded_metrics['accuracy'] == metrics['accuracy']

    artifact = joblib.load(model_file)
    assert artifact['numeric_feature_columns'] == LINGUISTIC_FEATURE_COLUMNS
    sample = prepare_training_data(csv_path).iloc[:2][['review_text', *LINGUISTIC_FEATURE_COLUMNS]]
    probas = artifact['pipeline'].predict_proba(sample)
    assert probas.shape == (2, 2)
