from __future__ import annotations

import re
from dataclasses import dataclass

import pandas as pd


@dataclass
class ReviewFeatures:
    text_length: int
    sentiment_score: float
    repetition_ratio: float
    burst_score: float
    rating_deviation: float


def _safe_text(series: pd.Series) -> pd.Series:
    return series.fillna('').astype(str).str.lower().str.strip()


def compute_review_features(df: pd.DataFrame) -> pd.DataFrame:
    features = df.copy()
    text_series = _safe_text(features.get('review_text', pd.Series('', index=features.index)))
    features['review_text'] = text_series.astype(str)
    features['text_length'] = features['review_text'].str.len()
    features['word_count'] = features['review_text'].str.split().str.len()

    suspicious_words = r'(amazing|love|excellent|great|perfect|best|must buy|highly recommend|superb|worth it)'
    features['sentiment_score'] = features['review_text'].str.contains(suspicious_words, regex=True, na=False).astype(float)

    feature_tokens = features['review_text'].str.findall(r'\b\w+\b')
    features['repetition_ratio'] = feature_tokens.apply(
        lambda tokens: len(tokens) / max(len(set(tokens)), 1) if tokens else 0.0
    )

    if 'review_date' in features.columns:
        features['review_date'] = pd.to_datetime(features['review_date'], errors='coerce')
        try:
            features['reviewer_burst_24h'] = (
                features.groupby('reviewer_id')['review_date'].transform('count')
                / features.groupby('reviewer_id')['review_date'].transform('size')
            ).fillna(0.0)
            features['seller_burst_24h'] = (
                features.groupby('seller_id')['review_date'].transform('count')
                / features.groupby('seller_id')['review_date'].transform('size')
            ).fillna(0.0)
        except Exception:
            features['reviewer_burst_24h'] = 0.0
            features['seller_burst_24h'] = 0.0
    else:
        features['reviewer_burst_24h'] = 0.0
        features['seller_burst_24h'] = 0.0

    if 'rating' in features.columns:
        features['rating'] = pd.to_numeric(features['rating'], errors='coerce').fillna(3)
        features['rating_deviation'] = abs(features['rating'] - features.groupby('product_id')['rating'].transform('mean'))
        features['seller_rating_deviation'] = abs(features['rating'] - features.groupby('seller_id')['rating'].transform('mean'))
        features['reviewer_rating_std'] = features.groupby('reviewer_id')['rating'].transform('std').fillna(0.0)
    else:
        features['rating_deviation'] = 0.0
        features['seller_rating_deviation'] = 0.0
        features['reviewer_rating_std'] = 0.0

    features['reviewer_review_count'] = features.groupby('reviewer_id')['reviewer_id'].transform('count')
    features['seller_review_count'] = features.groupby('seller_id')['seller_id'].transform('count')
    features['product_review_count'] = features.groupby('product_id')['product_id'].transform('count')
    features['reviewer_product_diversity'] = (
        features.groupby('reviewer_id')['product_id'].transform('nunique') / features['reviewer_review_count'].clip(lower=1)
    ).fillna(0.0)
    features['seller_reviewer_diversity'] = (
        features.groupby('seller_id')['reviewer_id'].transform('nunique') / features['seller_review_count'].clip(lower=1)
    ).fillna(0.0)

    features['reviewer_burst_score'] = (features['reviewer_review_count'] / features['reviewer_review_count'].max()).clip(0, 1)
    features['seller_burst_score'] = (features['seller_review_count'] / features['seller_review_count'].max()).clip(0, 1)
    features['burst_score'] = (features['reviewer_burst_score'] + features['seller_burst_score']) / 2

    return features


def build_behavioral_signal_table(df: pd.DataFrame) -> pd.DataFrame:
    engineered = compute_review_features(df)
    return engineered[
        [
            'product_id',
            'reviewer_id',
            'seller_id',
            'review_date',
            'rating',
            'text_length',
            'word_count',
            'sentiment_score',
            'repetition_ratio',
            'burst_score',
            'reviewer_burst_24h',
            'seller_burst_24h',
            'rating_deviation',
            'seller_rating_deviation',
            'reviewer_rating_std',
            'reviewer_review_count',
            'seller_review_count',
            'product_review_count',
            'reviewer_product_diversity',
            'seller_reviewer_diversity',
        ]
    ]
