import uuid

import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.security import decode_access_token, hash_password, verify_password
from app.models.user import User


def test_register_success_uses_uuid_and_hides_password_hash(client, db_session):
    session, _ = db_session
    payload = {
        'email': 'Alice@Example.com',
        'password': 'StrongPassword123!',
        'full_name': 'Alice Tester',
        'company_name': 'TrustLens QA',
    }
    response = client.post('/api/v1/auth/register', json=payload)
    assert response.status_code == 201
    body = response.json()
    assert 'access_token' in body
    assert body['token_type'] == 'bearer'
    assert 'password_hash' not in body

    token_data = decode_access_token(body['access_token'])
    assert token_data is not None
    assert token_data['sub'] == 'alice@example.com'

    user = session.query(User).filter(User.email == 'alice@example.com').first()
    assert user is not None
    assert uuid.UUID(user.id)
    assert user.password_hash != payload['password']


def test_duplicate_registration_rejected(client):
    payload = {
        'email': 'dup@example.com',
        'password': 'StrongPassword123!',
        'full_name': 'Dup User',
    }
    first = client.post('/api/v1/auth/register', json=payload)
    assert first.status_code == 201

    second = client.post('/api/v1/auth/register', json={**payload, 'email': 'DUP@example.com'})
    assert second.status_code == 400
    assert second.json()['detail'] == 'Email already registered'


def test_login_success_and_invalid_login(client):
    reg = client.post(
        '/api/v1/auth/register',
        json={
            'email': 'bob@example.com',
            'password': 'StrongPassword123!',
            'full_name': 'Bob Tester',
        },
    )
    assert reg.status_code == 201

    ok = client.post(
        '/api/v1/auth/login',
        json={'email': 'bob@example.com', 'password': 'StrongPassword123!'},
    )
    assert ok.status_code == 200
    assert 'access_token' in ok.json()

    wrong_pw = client.post(
        '/api/v1/auth/login',
        json={'email': 'bob@example.com', 'password': 'WrongPassword'},
    )
    assert wrong_pw.status_code == 401
    assert wrong_pw.json()['detail'] == 'Invalid credentials'

    unknown = client.post(
        '/api/v1/auth/login',
        json={'email': 'nobody@example.com', 'password': 'StrongPassword123!'},
    )
    assert unknown.status_code == 401
    assert unknown.json()['detail'] == 'Invalid credentials'


def test_multibyte_utf8_password_within_limit_works(client):
    # 12 * 4-byte emoji + 8 ASCII = 56 UTF-8 bytes (< 72)
    pw = '🔐' * 12 + 'Safe1234'
    reg = client.post(
        '/api/v1/auth/register',
        json={'email': 'utf8@example.com', 'password': pw, 'full_name': 'UTF8 User'},
    )
    assert reg.status_code == 201

    login = client.post(
        '/api/v1/auth/login',
        json={'email': 'utf8@example.com', 'password': pw},
    )
    assert login.status_code == 200


def test_password_exceeding_72_utf8_bytes_rejected_on_register_and_login(client):
    # 25 * 4-byte emoji = 25 chars (< 72 chars) but 100 UTF-8 bytes (> 72 bytes)
    multibyte_over = '🔐' * 25
    ascii_over = 'a' * 73

    for pw in (multibyte_over, ascii_over):
        reg = client.post(
            '/api/v1/auth/register',
            json={'email': 'longpw@example.com', 'password': pw, 'full_name': 'Long PW'},
        )
        assert reg.status_code == 422

        login = client.post(
            '/api/v1/auth/login',
            json={'email': 'longpw@example.com', 'password': pw},
        )
        assert login.status_code == 422


def test_passwords_sharing_first_72_bytes_do_not_collide(client):
    pw_72 = 'x' * 72
    pw_73 = ('x' * 72) + 'y'

    reg = client.post(
        '/api/v1/auth/register',
        json={'email': 'prefix72@example.com', 'password': pw_72, 'full_name': 'Prefix72'},
    )
    assert reg.status_code == 201

    # 73-byte password sharing the same 72-byte prefix must be rejected, not silently truncated to match.
    login_73 = client.post(
        '/api/v1/auth/login',
        json={'email': 'prefix72@example.com', 'password': pw_73},
    )
    assert login_73.status_code == 422

    hashed = hash_password(pw_72)
    assert verify_password(pw_72, hashed) is True
    assert verify_password(pw_73, hashed) is False
    with pytest.raises(ValueError, match='72 UTF-8 bytes'):
        hash_password(pw_73)


def test_production_rejects_empty_or_placeholder_secret_key():
    for bad_secret in ('', 'change-me', 'change-me-super-secret-key', 'secret'):
        with pytest.raises(ValidationError):
            Settings(environment='production', secret_key=bad_secret)
