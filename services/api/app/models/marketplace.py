from sqlalchemy import Boolean, Column, DateTime, String
from sqlalchemy.sql import func

from app.core.db import Base


class Marketplace(Base):
    __tablename__ = "marketplaces"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    domain = Column(String(255), nullable=True)
    country = Column(String(100), nullable=True)
    api_key_hash = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
