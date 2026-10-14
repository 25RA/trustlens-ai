from __future__ import annotations

from pathlib import Path
from typing import Iterable

import pandas as pd


SUPPORTED_EXTENSIONS = {'.csv', '.parquet', '.pq'}


def load_review_dataset(data_dir: str | Path) -> pd.DataFrame:
    data_dir = Path(data_dir)
    frames: list[pd.DataFrame] = []

    if not data_dir.exists():
        raise FileNotFoundError(f'Dataset directory not found: {data_dir}')

    for file in sorted(data_dir.iterdir()):
        if file.is_file() and file.suffix.lower() in SUPPORTED_EXTENSIONS:
            if file.suffix.lower() == '.csv':
                df = pd.read_csv(file)
            else:
                df = pd.read_parquet(file)
            frames.append(df)

    if not frames:
        raise ValueError(f'No CSV or parquet review files found in {data_dir}')

    merged = pd.concat(frames, ignore_index=True)
    return merged


def normalize_review_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    normalized = df.copy()
    normalized['review_text'] = normalized.get('review_text', normalized.get('text', '')).fillna('').astype(str)
    normalized['rating'] = pd.to_numeric(normalized.get('rating', 3), errors='coerce').fillna(3)
    normalized['product_id'] = normalized.get('product_id', normalized.get('asin', 'unknown_product')).fillna('unknown_product').astype(str)
    normalized['reviewer_id'] = normalized.get('reviewer_id', normalized.get('user_id', 'unknown_reviewer')).fillna('unknown_reviewer').astype(str)
    normalized['review_date'] = pd.to_datetime(normalized.get('review_date', normalized.get('timestamp', '2024-01-01')), errors='coerce')
    normalized['label'] = normalized.get('label', 'unknown')
    return normalized


if __name__ == '__main__':
    sample_dir = Path(__file__).resolve().parent
    dataset = load_review_dataset(sample_dir)
    print(f'Loaded {len(dataset)} rows')
    print(dataset.head(2).to_dict(orient='records'))
