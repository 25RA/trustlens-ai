from __future__ import annotations

import json
from typing import Any

import requests


API_URL = 'http://localhost:8000/api/v1/reviews/analyze'


def score_review(review_text: str, product_id: str = 'prod_1001', rating: int = 5) -> dict[str, Any]:
    payload = {
        'product_id': product_id,
        'seller_id': 'sel_77',
        'reviewer_id': 'rev_88',
        'review_text': review_text,
        'rating': rating,
        'review_title': 'AI review assessment',
        'marketplace_id': 'amazon'
    }

    response = requests.post(API_URL, json=payload, timeout=30)
    response.raise_for_status()
    return response.json()


if __name__ == '__main__':
    result = score_review('This is the best product ever! Great quality, amazing value, must buy!')
    print(json.dumps(result, indent=2))
