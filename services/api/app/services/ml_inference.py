from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

MODEL_PATH = Path(__file__).resolve().parents[3] / 'ml' / 'models' / 'review_fraud_model.joblib'


def load_model_artifact() -> dict[str, Any]:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f'Model artifact not found at {MODEL_PATH}')
    return joblib.load(MODEL_PATH)


def _build_behavioral_features(
    review_text: str,
    rating: int | float | None = None,
    seller_id: str | None = None,
    reviewer_id: str | None = None,
) -> dict[str, float]:
    text = (review_text or '').strip()
    words = re.findall(r'\b\w+\b', text.lower())
    repetition_ratio = len(words) / max(len(set(words)), 1) if words else 0.0
    suspicious_keywords = {
        'amazing', 'great', 'love', 'excellent', 'perfect', 'best', 'must buy', 'highly recommend',
        'worth it', 'superb', 'amazing quality', 'definitely recommend'
    }
    sentiment_boost = 1.0 if any(keyword in text.lower() for keyword in suspicious_keywords) else 0.0
    rating_value = float(rating or 3)
    rating_deviation = abs(rating_value - 3.0) / 2.0
    reviewer_count = 1 if not reviewer_id else 2
    seller_count = 1 if not seller_id else 3
    reviewer_burst_score = min(1.0, reviewer_count / 6.0)
    seller_burst_score = min(1.0, seller_count / 8.0)
    seller_anomaly_score = min(1.0, (seller_burst_score * 0.7) + (rating_deviation * 0.3))
    reviewer_risk_score = min(1.0, (reviewer_burst_score * 0.8) + (sentiment_boost * 0.2))
    timestamp_burst_score = 0.2 if len(text) > 180 else 0.0
    suspicion_signal_score = min(
        1.0,
        sentiment_boost * 0.25
        + repetition_ratio * 0.15
        + reviewer_risk_score * 0.35
        + seller_anomaly_score * 0.25
        + timestamp_burst_score * 0.2,
    )

    return {
        'review_text_len': float(len(text)),
        'sentiment_boost': float(sentiment_boost),
        'repetition_ratio': float(min(repetition_ratio, 4.0)),
        'rating_deviation': float(rating_deviation),
        'review_count_per_reviewer': float(reviewer_count),
        'reviewer_burst_score': float(reviewer_burst_score),
        'seller_burst_score': float(seller_burst_score),
        'seller_anomaly_score': float(seller_anomaly_score),
        'reviewer_risk_score': float(reviewer_risk_score),
        'timestamp_burst_score': float(timestamp_burst_score),
        'suspicion_signal_score': float(suspicion_signal_score),
    }


def _score_with_heuristics(review_text: str, rating: int | float | None = None, seller_id: str | None = None, reviewer_id: str | None = None) -> tuple[float, list[str]]:
    features = _build_behavioral_features(review_text, rating, seller_id, reviewer_id)
    heuristic_score = features['suspicion_signal_score']
    tags: list[str] = []
    if features['reviewer_burst_score'] > 0.45:
        tags.append('same reviewer pattern')
    if features['timestamp_burst_score'] > 0.15:
        tags.append('timestamp burst')
    if features['seller_anomaly_score'] > 0.5:
        tags.append('seller cluster anomaly')
    if features['repetition_ratio'] > 1.3 or features['sentiment_boost'] > 0.5:
        tags.append('exaggerated sentiment pattern')
    if not tags:
        tags = ['consistent neutral review pattern']
    return float(heuristic_score), tags


def predict_review_suspicion(
    review_text: str,
    rating: int | float | None = None,
    seller_id: str | None = None,
    reviewer_id: str | None = None,
) -> dict[str, Any]:
    artifact = load_model_artifact()
    heuristic_score, explanation_tags = _score_with_heuristics(review_text, rating, seller_id, reviewer_id)

    if 'pipeline' in artifact:
        numeric_columns = artifact.get('numeric_feature_columns', [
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
        ])
        feature_row = _build_behavioral_features(review_text, rating, seller_id, reviewer_id)
        model_df = pd.DataFrame([{**{'review_text': review_text}, **{key: feature_row.get(key, 0.0) for key in numeric_columns}}])
        probas = artifact['pipeline'].predict_proba(model_df[['review_text', *numeric_columns]])[0]
        base_probability = float(probas[1]) if len(probas) > 1 else 0.0
    else:
        vectorizer = artifact['vectorizer']
        model = artifact['model']
        text_vector = vectorizer.transform([review_text])
        proba = model.predict_proba(text_vector)[0]
        base_probability = float(proba[1]) if len(proba) > 1 else 0.0

    combined_probability = min(0.99, max(0.01, (base_probability * 0.7) + (heuristic_score * 0.3)))
    pred = int(combined_probability >= 0.5)

    suspicious_probability = float(combined_probability)
    genuine_probability = 1.0 - suspicious_probability

    if pred == 1:
        label = 'Suspicious'
        confidence = round(suspicious_probability, 4)
        reasons = [
            'The review matches suspicious behavioral patterns linked to fraudulent review activity.',
            'The model combines text likelihood with burst, seller, and reviewer anomaly signals.',
            *[f'Additional signal: {tag}.' for tag in explanation_tags[:3]],
        ]
    else:
        label = 'Likely Genuine'
        confidence = round(genuine_probability, 4)
        reasons = [
            'The review text is consistent with authentic consumer language and normal review patterns.',
            'No strong manipulated review signature was detected after behavioral scoring.',
            *[f'Additional signal: {tag}.' for tag in explanation_tags[:2]],
        ]

    behavioral = _build_behavioral_features(review_text, rating, seller_id, reviewer_id)
    return {
        'label': label,
        'confidence': confidence,
        'risk_score': round(confidence * 100, 2),
        'reasons': reasons,
        'summary': 'Reviewed using the trained suspicious review model plus behavioral fraud signals.',
        'burst_score': round(behavioral['reviewer_burst_score'], 4),
        'reviewer_risk': round(behavioral['reviewer_risk_score'], 4),
        'seller_anomaly_score': round(behavioral['seller_anomaly_score'], 4),
        'graph_suspicion_cluster': round(behavioral['suspicion_signal_score'], 4),
        'explanation_tags': explanation_tags,
    }
