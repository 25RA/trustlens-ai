"""Lightweight smoke test for a locally running TrustLens FastAPI server."""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request


def _request_json(url: str, payload: dict | None = None) -> tuple[int, dict]:
    data = json.dumps(payload).encode('utf-8') if payload is not None else None
    headers = {'Content-Type': 'application/json'} if payload is not None else {}
    req = urllib.request.Request(url, data=data, headers=headers, method='POST' if payload else 'GET')
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.status, json.loads(resp.read().decode('utf-8'))


def main() -> int:
    parser = argparse.ArgumentParser(description='Smoke-test the TrustLens FastAPI endpoints.')
    parser.add_argument('--base-url', default='http://127.0.0.1:8000', help='FastAPI base URL')
    args = parser.parse_args()

    base = args.base_url.rstrip('/')
    try:
        status, health = _request_json(f'{base}/health')
        print('GET /health:', status, json.dumps(health))

        sample_payload = {
            'product_id': 'smoke-test-product',
            'review_text': 'Love this! Well made, sturdy, and very comfortable. I love it! Very pretty',
            'rating': 5,
        }
        status, result = _request_json(f'{base}/api/v1/reviews/analyze', payload=sample_payload)
        print('POST /api/v1/reviews/analyze:', status, json.dumps({
            'label': result.get('label'),
            'confidence': result.get('confidence'),
            'risk_score': result.get('risk_score'),
            'explanation_tags': result.get('explanation_tags'),
        }))
        return 0
    except urllib.error.URLError as exc:
        print(f'Smoke test failed to reach {base}: {exc}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
