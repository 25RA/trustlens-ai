from __future__ import annotations

import json
from pathlib import Path
from typing import Iterable

import pandas as pd
import numpy as np


DEFAULT_COLUMN_MAP = {
    'amazon': {
        'review_text': ['review_text', 'review', 'text', 'reviewBody'],
        'rating': ['rating', 'star_rating', 'overall'],
        'product_id': ['product_id', 'asin', 'product', 'item_id'],
        'reviewer_id': ['reviewer_id', 'user_id', 'customer_id', 'reviewer'],
        'review_date': ['review_date', 'timestamp', 'review_time', 'date'],
        'seller_id': ['seller_id', 'merchant_id', 'seller'],
        'review_title': ['review_title', 'title', 'summary'],
        'label': ['label', 'is_fake', 'fake_label'],
    },
    'yelp': {
        'review_text': ['text', 'review_text', 'review'],
        'rating': ['stars', 'rating'],
        'product_id': ['business_id', 'product_id'],
        'reviewer_id': ['user_id', 'reviewer_id', 'user'],
        'review_date': ['date', 'timestamp', 'review_date'],
        'seller_id': ['seller_id', 'business_id'],
        'review_title': ['review_title', 'title'],
        'label': ['label'],
    },
    'fake_review': {
        'review_text': ['text_', 'text', 'review_text', 'content'],
        'rating': ['rating', 'stars'],
        'product_id': ['product_id', 'asin', 'category'],
        'reviewer_id': ['reviewer_id', 'user_id'],
        'review_date': ['timestamp', 'review_date', 'date'],
        'seller_id': ['seller_id'],
        'review_title': ['review_title', 'title'],
        'label': ['label', 'is_fake', 'fake_label'],
    },
}


class UnifiedReviewDatasetBuilder:
    def __init__(self, source_dir: str | Path):
        self.source_dir = Path(source_dir)

    def iter_files(self) -> Iterable[Path]:
        if not self.source_dir.exists():
            raise FileNotFoundError(f'Dataset directory does not exist: {self.source_dir}')
        for path in sorted(self.source_dir.rglob('*')):
            if path.is_file() and path.suffix.lower() in {'.csv', '.json', '.parquet', '.pq'}:
                yield path

    def read_file(self, path: Path) -> pd.DataFrame:
        suffix = path.suffix.lower()
        if suffix == '.csv':
            sample = pd.read_csv(path, nrows=5)
            header_like = [str(col).lower() for col in sample.columns]
            joined = ' '.join(header_like)
            if any(token in joined for token in ['label', 'text', 'review', 'rating', 'title']):
                return pd.read_csv(path)

            raw = pd.read_csv(path, header=None)
            if raw.shape[1] >= 3:
                raw.columns = ['label', 'title', 'review_text']
                return raw
            return raw
        if suffix == '.json':
            return pd.read_json(path, lines=True)
        if suffix in {'.parquet', '.pq'}:
            return pd.read_parquet(path)
        raise ValueError(f'Unsupported dataset format: {suffix}')

    def infer_source(self, path: Path) -> str:
        name = path.name.lower()
        if 'amazon' in name or 'prod' in name:
            return 'amazon'
        if 'yelp' in name:
            return 'yelp'
        return 'fake_review'

    def map_columns(self, frame: pd.DataFrame, source: str) -> pd.DataFrame:
        column_map = DEFAULT_COLUMN_MAP[source]
        mapped = frame.copy()
        for target, candidates in column_map.items():
            chosen = None
            for candidate in candidates:
                if candidate in mapped.columns:
                    chosen = candidate
                    break
            if target == 'label' and chosen is None:
                mapped[target] = 'unknown'
            elif chosen is not None:
                mapped[target] = mapped[chosen]

        if source == 'amazon':
            mapped['label'] = 'genuine'
        elif source == 'fake_review':
            # many fake-review corpora use 0/1 or textual labels; normalize after this step
            if 'label' not in mapped.columns or mapped['label'].isna().all():
                mapped['label'] = 'fake'
        return mapped

    def standardize_types(self, frame: pd.DataFrame) -> pd.DataFrame:
        standardized = frame.copy()
        standardized['review_text'] = standardized.get('review_text', pd.Series('', index=standardized.index))
        standardized['review_text'] = standardized['review_text'].fillna('').astype(str)

        standardized['rating'] = pd.to_numeric(standardized.get('rating', pd.Series(3, index=standardized.index)), errors='coerce').fillna(3)
        standardized['product_id'] = standardized.get('product_id', pd.Series('unknown_product', index=standardized.index)).fillna('unknown_product').astype(str)
        standardized['reviewer_id'] = standardized.get('reviewer_id', pd.Series('unknown_reviewer', index=standardized.index)).fillna('unknown_reviewer').astype(str)
        standardized['seller_id'] = standardized.get('seller_id', standardized.get('product_id', pd.Series('unknown_seller', index=standardized.index))).fillna('unknown_seller').astype(str)
        standardized['review_title'] = standardized.get('review_title', pd.Series('', index=standardized.index)).fillna('').astype(str)
        standardized['review_date'] = pd.to_datetime(standardized.get('review_date', pd.Series(pd.Timestamp('2024-01-01'), index=standardized.index)), errors='coerce')
        standardized['source_dataset'] = standardized.get('source_dataset', pd.Series('unknown', index=standardized.index))
        standardized['label'] = standardized.get('label', pd.Series('unknown', index=standardized.index)).fillna('unknown').astype(str)
        standardized['label'] = standardized['label'].str.lower()
        return standardized

    def normalize_label(self, label_series: pd.Series) -> pd.Series:
        normalized = label_series.copy()
        mapping = {
            'fake': 1,
            'fraud': 1,
            'spam': 1,
            'deceptive': 1,
            'suspicious': 1,
            'cg': 1,
            'computer_generated': 1,
            'generated': 1,
            'genuine': 0,
            'real': 0,
            'legit': 0,
            'truthful': 0,
            'normal': 0,
            'likely_genuine': 0,
            'or': 0,
            'original': 0,
            'positive': 0,
            'negative': 0,
            'unknown': np.nan,
            '': np.nan,
        }

        normalized = normalized.astype(str).str.strip().str.lower()
        mapped = normalized.map(mapping)

        if mapped.isna().all():
            return mapped

        numeric_mask = normalized.str.fullmatch(r'[-+]?\d+(?:\.\d+)?')
        if numeric_mask.any():
            numeric_vals = pd.to_numeric(normalized[numeric_mask], errors='coerce')
            mapped.loc[numeric_mask] = numeric_vals.map({0: 0, 1: 1, 2: 1, -1: 1}).fillna(np.nan)

        return mapped

    def build(self) -> pd.DataFrame:
        frames: list[pd.DataFrame] = []
        for path in self.iter_files():
            source = self.infer_source(path)
            frame = self.read_file(path)
            mapped = self.map_columns(frame, source)
            mapped['source_dataset'] = source
            frames.append(self.standardize_types(mapped))

        if not frames:
            raise ValueError(f'No compatible dataset files found in {self.source_dir}')

        merged = pd.concat(frames, ignore_index=True)
        merged['label_numeric'] = self.normalize_label(merged['label'])
        merged = merged.dropna(subset=['review_text', 'label_numeric']).reset_index(drop=True)
        merged['review_text'] = merged['review_text'].astype(str).str.strip()
        merged = merged[merged['review_text'].str.len() > 0].copy()
        return merged

    def export(self, output_path: str | Path) -> pd.DataFrame:
        out = self.build()
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        out.to_parquet(output_path, index=False)
        return out


def compute_behavioral_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['review_text'] = df.get('review_text', pd.Series('', index=df.index)).fillna('').astype(str).str.strip()
    df['review_text_len'] = df['review_text'].str.len()
    df['sentiment_boost'] = df['review_text'].str.lower().str.contains(
        r'(amazing|great|love|excellent|perfect|best|must buy|highly recommend|worth it|superb|terrible|never again)',
        regex=True,
        na=False,
    ).astype(int)

    token_lists = df['review_text'].str.lower().str.findall(r'\b\w+\b')
    df['repetition_ratio'] = token_lists.apply(
        lambda toks: len(toks) / max(len(set(toks)), 1) if toks else 0.0
    )

    if 'rating' in df.columns:
        df['rating'] = pd.to_numeric(df['rating'], errors='coerce').fillna(3)
        product_rating_mean = df.groupby('product_id')['rating'].transform('mean').fillna(df['rating'])
        df['rating_deviation'] = (df['rating'] - product_rating_mean).abs()
    else:
        df['rating'] = 3
        df['rating_deviation'] = 0.0

    if 'reviewer_id' in df.columns:
        df['review_count_per_reviewer'] = df.groupby('reviewer_id')['reviewer_id'].transform('count')
        max_reviewer_count = max(df['review_count_per_reviewer'].max(), 1)
        df['reviewer_burst_score'] = (df['review_count_per_reviewer'] / max_reviewer_count).clip(0, 1)
    else:
        df['review_count_per_reviewer'] = 1
        df['reviewer_burst_score'] = 0.0

    if 'seller_id' in df.columns:
        df['seller_review_count'] = df.groupby('seller_id')['seller_id'].transform('count')
        max_seller_count = max(df['seller_review_count'].max(), 1)
        df['seller_burst_score'] = (df['seller_review_count'] / max_seller_count).clip(0, 1)
    else:
        df['seller_review_count'] = 1
        df['seller_burst_score'] = 0.0

    if 'product_id' in df.columns:
        df['product_review_count'] = df.groupby('product_id')['product_id'].transform('count')
    else:
        df['product_review_count'] = 1

    if 'review_date' in df.columns:
        df['review_date'] = pd.to_datetime(df['review_date'], errors='coerce')
        df = df.sort_values('review_date').reset_index(drop=True)
        reviewer_gap_seconds = df.groupby('reviewer_id')['review_date'].diff().dt.total_seconds().fillna(0)
        seller_gap_seconds = df.groupby('seller_id')['review_date'].diff().dt.total_seconds().fillna(0)
        df['reviewer_gap_hours'] = reviewer_gap_seconds.div(3600).fillna(0.0)
        df['seller_gap_hours'] = seller_gap_seconds.div(3600).fillna(0.0)
        df['timestamp_burst_score'] = (
            (df['reviewer_gap_hours'] <= 24).astype(float) * 0.7
            + (df['seller_gap_hours'] <= 24).astype(float) * 0.3
        )
    else:
        df['reviewer_gap_hours'] = 0.0
        df['seller_gap_hours'] = 0.0
        df['timestamp_burst_score'] = 0.0

    df['seller_anomaly_score'] = (
        (df['seller_burst_score'] * 0.7)
        + (df['rating_deviation'] / max(df['rating_deviation'].max(), 1.0) * 0.3)
    ).clip(0, 1)

    df['reviewer_risk_score'] = (
        (df['reviewer_burst_score'] * 0.8)
        + (df['sentiment_boost'] * 0.2)
    ).clip(0, 1)

    df['suspicion_signal_score'] = (
        df['sentiment_boost'] * 0.25
        + df['repetition_ratio'] * 0.15
        + df['reviewer_risk_score'] * 0.35
        + df['seller_anomaly_score'] * 0.25
        + df['timestamp_burst_score'] * 0.2
    ).clip(0, 1)

    return df


if __name__ == '__main__':
    builder = UnifiedReviewDatasetBuilder('C:/Users/rajaw/OneDrive/Desktop/Project/trustlens-project/services/ml/data')
    data = builder.build()
    data = compute_behavioral_features(data)
    print(data.head())
    print(f'Rows: {len(data)}')
    print(data['label_numeric'].value_counts(dropna=False).to_dict())
