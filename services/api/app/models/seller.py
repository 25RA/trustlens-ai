from sqlalchemy import Column, DateTime, ForeignKey, String, Text
from sqlalchemy.sql import func

from app.core.db import Base


class Seller(Base):
    __tablename__ = "sellers"

    id = Column(String, primary_key=True, index=True)
    marketplace_id = Column(String, ForeignKey("marketplaces.id"), nullable=True)
    external_seller_id = Column(String(255), nullable=True)
    name = Column(String(255), nullable=False)
    seller_url = Column(Text, nullable=True)
    status = Column(String(50), default="active")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
