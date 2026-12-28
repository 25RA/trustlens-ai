from app.services import ml_inference


def test_health_ready(client):
    response = client.get('/health')
    assert response.status_code == 200
    body = response.json()
    assert body['status'] == 'ok'
    assert body['api'] == 'ok'
    assert body['model_ready'] is True
    assert body['model_status'] == 'loaded'


def test_health_degraded_when_model_missing(client, monkeypatch, tmp_path):
    ml_inference.clear_model_cache()
    monkeypatch.setattr(ml_inference, 'MODEL_PATH', tmp_path / 'nonexistent.joblib')

    response = client.get('/health')
    assert response.status_code == 200
    body = response.json()
    assert body['status'] == 'degraded'
    assert body['api'] == 'ok'
    assert body['model_ready'] is False
    assert body['model_status'] == 'unavailable'
