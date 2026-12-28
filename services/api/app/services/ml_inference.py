from __future__ import annotations

import logging
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)

MODEL_PATH = Path(__file__).resolve().parents[3] / 'ml' / 'models' / 'review_fraud_model.joblib'

PROMOTIONAL_PATTERN = re.compile(
    r'(?:amazing|great|love|excellent|perfect|best|must buy|highly recommend|worth it|superb|terrible|never again)',
    flags=re.IGNORECASE,
)

LINGUISTIC_FEATURE_COLUMNS = [
    'review_text_len',
    'word_count',
    'avg_word_length',
    'repetition_ratio',
    'exclamation_count',
    'uppercase_ratio',
    'digit_count',
    'sentiment_boost',
]


class ModelNotReadyError(RuntimeError):
    """Raised when the ML artifact is missing, incompatible, or cannot run inference."""


@lru_cache(maxsize=1)
def load_model_artifact() -> dict[str, Any]:
    if not MODEL_PATH.exists():
        logger.error('Model artifact missing at expected location.')
        raise ModelNotReadyError('Review classification model artifact is unavailable.')
    try:
        artifact = joblib.load(MODEL_PATH)
    except Exception as exc:
        logger.exception('Failed to deserialize ML model artifact.')
        raise ModelNotReadyError('Review classification model failed to load.') from exc

    if 'pipeline' not in artifact and not ('vectorizer' in artifact and 'model' in artifact):
        logger.error('Loaded model artifact is missing required pipeline keys.')
        raise ModelNotReadyError('Review classification model artifact is invalid.')
    return artifact


def init_model() -> bool:
    """Eagerly load the model artifact during application startup."""
    try:
        load_model_artifact()
        return True
    except ModelNotReadyError:
        return False


def clear_model_cache() -> None:
    load_model_artifact.cache_clear()


def get_model_status() -> dict[str, Any]:
    try:
        artifact = load_model_artifact()
        metadata = artifact.get('metadata', {})
        return {
            'model_ready': True,
            'model_status': 'loaded',
            'task': 'CG-vs-OR review classification',
            'scikit_learn_version': metadata.get('scikit_learn_version'),
        }
    except ModelNotReadyError:
        return {
            'model_ready': False,
            'model_status': 'unavailable',
            'task': 'CG-vs-OR review classification',
            'scikit_learn_version': None,
        }


def extract_single_review_features(review_text: str) -> dict[str, float]:
    """Compute the exact same row-level linguistic features used during training."""
    text = (review_text or '').strip()
    tokens = re.findall(r'\b\w+\b', text.lower())
    alpha_count = sum(1 for c in text if c.isalpha())
    upper_count = sum(1 for c in text if c.isupper())

    return {
        'review_text_len': float(len(text)),
        'word_count': float(len(text.split())),
        'avg_word_length': float(np.mean([len(w) for w in tokens])) if tokens else 0.0,
        'repetition_ratio': float(len(tokens) / max(len(set(tokens)), 1)) if tokens else 0.0,
        'exclamation_count': float(text.count('!')),
        'uppercase_ratio': float(upper_count / max(alpha_count, 1)),
        'digit_count': float(sum(1 for c in text if c.isdigit())),
        'sentiment_boost': 1.0 if PROMOTIONAL_PATTERN.search(text) else 0.0,
    }


def _build_explanation_tags(features: dict[str, float]) -> list[str]:
    tags: list[str] = []
    if features['repetition_ratio'] > 1.35:
        tags.append('high word repetition')
    if features['sentiment_boost'] > 0.5:
        tags.append('promotional phrasing')
    if features['exclamation_count'] >= 2:
        tags.append('multiple exclamation marks')
    if features['review_text_len'] < 40:
        tags.append('very short review')
    if not tags:
        tags.append('standard linguistic profile')
    return tags


def predict_review_suspicion(
    review_text: str,
    rating: int | float | None = None,
    seller_id: str | None = None,
    reviewer_id: str | None = None,
) -> dict[str, Any]:
    artifact = load_model_artifact()
    features = extract_single_review_features(review_text)
    numeric_columns = artifact.get('numeric_feature_columns', LINGUISTIC_FEATURE_COLUMNS)

    try:
        if 'pipeline' in artifact:
            row = {'review_text': (review_text or '').strip(), **{k: features.get(k, 0.0) for k in numeric_columns}}
            model_df = pd.DataFrame([row])
            probas = artifact['pipeline'].predict_proba(model_df[['review_text', *numeric_columns]])[0]
            suspicious_probability = float(probas[1]) if len(probas) > 1 else 0.0
        else:
            vectorizer = artifact['vectorizer']
            model = artifact['model']
            text_vector = vectorizer.transform([review_text])
            proba = model.predict_proba(text_vector)[0]
            suspicious_probability = float(proba[1]) if len(proba) > 1 else 0.0
    except Exception as exc:
        logger.exception('Model prediction failed.')
        raise ModelNotReadyError('Review classification inference failed.') from exc

    pred = int(suspicious_probability >= 0.5)
    genuine_probability = 1.0 - suspicious_probability
    explanation_tags = _build_explanation_tags(features)

    if pred == 1:
        label = 'Suspicious'
        confidence = round(suspicious_probability, 4)
        reasons = [
            'Text and linguistic features match patterns associated with computer-generated (CG) reviews.',
            *[f'Observed linguistic signal: {tag}.' for tag in explanation_tags[:3]],
        ]
    else:
        label = 'Likely Genuine'
        confidence = round(genuine_probability, 4)
        reasons = [
            'Text and linguistic profile align with original (OR) human-written reviews in the training distribution.',
            *[f'Observed linguistic signal: {tag}.' for tag in explanation_tags[:2]],
        ]

    return {
        'label': label,
        'confidence': confidence,
        'risk_score': round(suspicious_probability * 100, 2),
        'reasons': reasons,
        'summary': (
            'Scored using TF-IDF + linguistic LogisticRegression pipeline (CG-vs-OR stateless single-review mode; '
            'historical burst, reviewer, seller, and graph signals are unavailable).'
        ),
        'burst_score': 0.0,
        'reviewer_risk': 0.0,
        'seller_anomaly_score': 0.0,
        'graph_suspicion_cluster': 0.0,
        'explanation_tags': explanation_tags,
    }
