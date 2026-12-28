from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
from jose import JWTError, jwt

from app.core.config import settings

MAX_BCRYPT_BYTES = 72


def create_access_token(subject: str | Any, expires_delta: timedelta | None = None) -> str:
    if expires_delta is None:
        expires_delta = timedelta(minutes=settings.access_token_expire_minutes)

    now = datetime.now(timezone.utc)
    to_encode = {
        'sub': str(subject),
        'iat': now,
        'exp': now + expires_delta,
    }
    return jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)


def decode_access_token(token: str) -> dict[str, Any] | None:
    try:
        return jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    except JWTError:
        return None


def _encode_password_strict(password: str) -> bytes:
    encoded = password.encode('utf-8')
    if len(encoded) > MAX_BCRYPT_BYTES:
        raise ValueError(f'Password must not exceed {MAX_BCRYPT_BYTES} UTF-8 bytes.')
    return encoded


def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not plain_password or not hashed_password:
        return False
    try:
        password_bytes = _encode_password_strict(plain_password)
        return bcrypt.checkpw(password_bytes, hashed_password.encode('utf-8'))
    except ValueError:
        return False


def hash_password(password: str) -> str:
    password_bytes = _encode_password_strict(password)
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password_bytes, salt).decode('utf-8')
