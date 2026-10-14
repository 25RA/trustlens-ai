from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import train_test_split

from services.ml.datasets.loader import load_review_dataset, normalize_review_dataframe


DATA_DIR = Path(__file__).resolve().parents[1] / 'datasets'


def build_training_dataframe() -> pd.DataFrame:
    raw = load_review_dataset(DATA_DIR)
    df = normalize_review_dataframe(raw)

    df['text_clean'] = df['review_text'].fillna('').astype(str).str.lower()
    df = df[df['text_clean'].str.len() > 0].copy()

    df['label_binary'] = df['label'].apply(
        lambda x: 1 if str(x).lower() in {'suspicious', 'spam', 'fake', 'deceptive'} else 0
    )

    return df


def train_baseline_model() -> dict:
    df = build_training_dataframe()

    X_train, X_test, y_train, y_test = train_test_split(
        df['text_clean'],
        df['label_binary'],
        test_size=0.2,
        random_state=42,
        stratify=df['label_binary']
    )

    vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1, 2), min_df=3)
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    model = LogisticRegression(max_iter=1000, class_weight='balanced')
    model.fit(X_train_vec, y_train)

    preds = model.predict(X_test_vec)

    report = {
        'accuracy': round(float(accuracy_score(y_test, preds)), 4),
        'f1_score': round(float(f1_score(y_test, preds, zero_division=0)), 4),
        'classification_report': classification_report(y_test, preds, output_dict=True, zero_division=0),
    }

    model_path = Path(__file__).resolve().parents[1] / 'models' / 'baseline_logreg.joblib'
    model_path.parent.mkdir(parents=True, exist_ok=True)

    import joblib
    joblib.dump({'vectorizer': vectorizer, 'model': model}, model_path)

    return report


if __name__ == '__main__':
    metrics = train_baseline_model()
    print(json.dumps(metrics, indent=2))
