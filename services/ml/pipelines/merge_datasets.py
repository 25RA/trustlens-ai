from __future__ import annotations

from pathlib import Path

from services.ml.pipelines.unified_dataset_pipeline import UnifiedReviewDatasetBuilder, compute_behavioral_features


def main() -> None:
    source_dir = Path('C:/Users/rajaw/OneDrive/Desktop/Project/trustlens-project/services/ml/data')
    output_path = Path('C:/Users/rajaw/OneDrive/Desktop/Project/trustlens-project/services/ml/data/merged_review_dataset.parquet')

    builder = UnifiedReviewDatasetBuilder(source_dir)
    merged = builder.build()
    merged = compute_behavioral_features(merged)
    merged.to_parquet(output_path, index=False)
    print(f'Merged dataset written to {output_path}')
    print(f'Rows: {len(merged)}')
    print(merged[['review_text', 'label_numeric', 'rating', 'reviewer_id', 'product_id']].head().to_dict(orient='records'))


if __name__ == '__main__':
    main()
