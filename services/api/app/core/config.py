import logging
import secrets
from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)

_PLACEHOLDER_SECRETS = {'', 'change-me', 'change-me-super-secret-key', 'secret'}


class Settings(BaseSettings):
    app_name: str = 'TrustLens AI'
    api_prefix: str = '/api/v1'
    environment: str = 'development'
    database_url: str = 'sqlite:///./trustlens.db'
    secret_key: str = ''
    algorithm: str = 'HS256'
    access_token_expire_minutes: int = 60 * 24
    cors_origins: list[str] = [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:8000',
        'http://127.0.0.1:8000',
    ]

    model_config = SettingsConfigDict(env_file='.env', case_sensitive=False, extra='ignore')

    @field_validator('cors_origins', mode='before')
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(',') if origin.strip()]
        return value

    @field_validator('secret_key', mode='after')
    @classmethod
    def validate_secret_key(cls, value: str, info) -> str:
        env = str(info.data.get('environment', 'development')).lower()
        cleaned = (value or '').strip()
        if cleaned in _PLACEHOLDER_SECRETS:
            if env == 'production':
                raise ValueError('SECRET_KEY must be set to a strong non-default value in production.')
            logger.warning('SECRET_KEY is not set; generating an ephemeral development secret for this process.')
            return secrets.token_urlsafe(32)
        return cleaned


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
