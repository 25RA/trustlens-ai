from pydantic import BaseModel, EmailStr, Field, field_validator

from app.core.security import MAX_BCRYPT_BYTES


def _validate_password_utf8_bytes(value: str) -> str:
    if len(value.encode('utf-8')) > MAX_BCRYPT_BYTES:
        raise ValueError(f'Password must not exceed {MAX_BCRYPT_BYTES} UTF-8 bytes.')
    return value


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    full_name: str = Field(..., min_length=1, max_length=255)
    company_name: str | None = Field(default=None, max_length=255)
    role: str = Field(default='admin', max_length=50)

    @field_validator('password')
    @classmethod
    def check_password_bytes(cls, value: str) -> str:
        return _validate_password_utf8_bytes(value)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=72)

    @field_validator('password')
    @classmethod
    def check_password_bytes(cls, value: str) -> str:
        return _validate_password_utf8_bytes(value)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'
