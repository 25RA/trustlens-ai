from __future__ import annotations

import re
from pathlib import Path
from typing import Iterable

import numpy as np
import pandas as pd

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
            return pd.read_csv(path)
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
        return mapped

    def standardize_types(self, frame: pd.DataFrame) -> pd.DataFrame:
        standardized = frame.copy()
        standardized['review_text'] = standardized.get('review_text', pd.Series('', index=standardized.index))
        standardized['review_text'] = standardized['review_text'].fillna('').astype(str).str.strip()
        standardized['rating'] = pd.to_numeric(
            standardized.get('rating', pd.Series(3, index=standardized.index)),
            errors='coerce',
        ).fillna(3)
        standardized['source_dataset'] = standardized.get('source_dataset', pd.Series('unknown', index=standardized.index))
        standardized['label'] = (
            standardized.get('label', pd.Series('unknown', index=standardized.index))
            .fillna('unknown')
            .astype(str)
            .str.lower()
        )
        return standardized

    def normalize_label(self, label_series: pd.Series) -> pd.Series:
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
            'unknown': np.nan,
            '': np.nan,
        }

        normalized = label_series.astype(str).str.strip().str.lower()
        mapped = normalized.map(mapping)

        numeric_mask = normalized.str.fullmatch(r'[-+]?\d+(?:\.\d+)?')
        if numeric_mask.any():
            numeric_vals = pd.to_numeric(normalized[numeric_mask], errors='coerce')
            mapped.loc[numeric_mask] = numeric_vals.map({0: 0, 1: 1}).fillna(np.nan)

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
        merged = merged.dropna(subset=['review_text', 'label_numeric']).copy()
        merged['review_text'] = merged['review_text'].astype(str).str.strip()
        merged = merged[merged['review_text'].str.len() > 0].copy()
        merged['label_numeric'] = merged['label_numeric'].astype(int)
        return merged.reset_index(drop=True)


def extract_linguistic_features(df: pd.DataFrame) -> pd.DataFrame:
    """Compute leak-free, row-level linguistic features strictly from review_text."""
    out = df.copy()
    texts = out.get('review_text', pd.Series('', index=out.index)).fillna('').astype(str).str.strip()
    out['review_text'] = texts

    tokens_list = texts.str.lower().str.findall(r'\b\w+\b')
    alpha_counts = texts.str.count(r'[A-Za-z]')
    upper_counts = texts.str.count(r'[A-Z]')

    out['review_text_len'] = texts.str.len().astype(float)
    out['word_count'] = texts.str.split().str.len().astype(float)
    out['avg_word_length'] = tokens_list.apply(lambda t: float(np.mean([len(w) for w in t])) if t else 0.0)
    out['repetition_ratio'] = tokens_list.apply(lambda t: len(t) / max(len(set(t)), 1) if t else 0.0)
    out['exclamation_count'] = texts.str.count('!').astype(float)
    out['uppercase_ratio'] = (upper_counts / alpha_counts.clip(lower=1)).astype(float)
    out['digit_count'] = texts.str.count(r'\d').astype(float)
    out['sentiment_boost'] = texts.str.contains(PROMOTIONAL_PATTERN, regex=True).astype(float)
    return out


if __name__ == '__main__':
    default_data_dir = Path(__file__).resolve().parents[1] / 'data'
    builder = UnifiedReviewDatasetBuilder(default_data_dir)
    data = extract_linguistic_features(builder.build())
    print(f'Rows: {len(data)}')
    print(data['label_numeric'].value_counts(dropna=False).to_dict())
