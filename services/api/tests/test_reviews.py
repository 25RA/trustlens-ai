from app.models.marketplace import Marketplace
from app.models.product import Product
from app.models.review import Review
from app.models.reviewer import Reviewer
from app.models.seller import Seller
from app.services import ml_inference


def test_analyze_review_valid_and_persists(client, db_session):
    session, _ = db_session
    payload = {
        'product_id': 'prod-1',
        'seller_id': 'seller-1',
        'reviewer_id': 'reviewer-1',
        'marketplace_id': 'amazon',
        'review_title': 'Solid desk lamp',
        'review_text': 'Bought this desk lamp two weeks ago. The base feels solid and brightness levels work well.',
        'rating': 5,
    }
    response = client.post('/api/v1/reviews/analyze', json=payload)
    assert response.status_code == 200
    body = response.json()

    assert body['label'] in {'Likely Genuine', 'Suspicious'}
    assert 0.0 <= body['confidence'] <= 1.0
    assert 0.0 <= body['risk_score'] <= 100.0
    assert body['burst_score'] == 0.0
    assert body['reviewer_risk'] == 0.0
    assert body['seller_anomaly_score'] == 0.0
    assert body['graph_suspicion_cluster'] == 0.0
    assert len(body['reasons']) >= 1

    assert session.query(Review).count() == 1
    assert session.query(Reviewer).filter(Reviewer.id == 'reviewer-1').one().review_count == 1
    assert session.query(Product).filter(Product.id == 'prod-1').count() == 1
    assert session.query(Seller).filter(Seller.id == 'seller-1').count() == 1
    assert session.query(Marketplace).filter(Marketplace.id == 'amazon').count() == 1


def test_repeated_review_submission_updates_reviewer_without_duplicate_entities(client, db_session):
    session, _ = db_session
    payload = {
        'product_id': 'prod-repeat',
        'seller_id': 'seller-repeat',
        'reviewer_id': 'reviewer-repeat',
        'marketplace_id': 'amazon',
        'review_text': 'Great product! Love this! Best purchase ever! Works well for my daily needs.',
        'rating': 5,
    }
    r1 = client.post('/api/v1/reviews/analyze', json=payload)
    r2 = client.post('/api/v1/reviews/analyze', json=payload)
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r1.json()['review_id'] != r2.json()['review_id']

    session.expire_all()
    assert session.query(Review).count() == 2
    assert session.query(Reviewer).filter(Reviewer.id == 'reviewer-repeat').count() == 1
    assert session.query(Reviewer).filter(Reviewer.id == 'reviewer-repeat').one().review_count == 2
    assert session.query(Product).filter(Product.id == 'prod-repeat').count() == 1
    assert session.query(Seller).filter(Seller.id == 'seller-repeat').count() == 1


def test_invalid_review_input_returns_422(client):
    whitespace_res = client.post(
        '/api/v1/reviews/analyze',
        json={'product_id': 'p1', 'review_text': '     ', 'rating': 5},
    )
    assert whitespace_res.status_code == 422

    short_res = client.post(
        '/api/v1/reviews/analyze',
        json={'product_id': 'p1', 'review_text': 'ok', 'rating': 5},
    )
    assert short_res.status_code == 422

    bad_rating = client.post(
        '/api/v1/reviews/analyze',
        json={'product_id': 'p1', 'review_text': 'Valid length review text here.', 'rating': 6},
    )
    assert bad_rating.status_code == 422


def test_analyze_review_when_model_unavailable_returns_503(client, monkeypatch, tmp_path):
    ml_inference.clear_model_cache()
    missing_path = tmp_path / 'missing_model.joblib'
    monkeypatch.setattr(ml_inference, 'MODEL_PATH', missing_path)

    response = client.post(
        '/api/v1/reviews/analyze',
        json={
            'product_id': 'p1',
            'review_text': 'This is a valid length review for testing unavailable model behavior.',
            'rating': 4,
        },
    )
    assert response.status_code == 503
    detail = response.json()['detail']
    assert 'missing_model.joblib' not in detail
    assert str(tmp_path) not in detail
