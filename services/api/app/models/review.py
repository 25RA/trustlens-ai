from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Numeric, SmallInteger, String, Text
from sqlalchemy.sql import func

from app.core.db import Base


class Review(Base):
    __tablename__ = "reviews"

    id = Column(String, primary_key=True, index=True)
    product_id = Column(String, ForeignKey("products.id"), nullable=True)
    seller_id = Column(String, ForeignKey("sellers.id"), nullable=True)
    marketplace_id = Column(String, ForeignKey("marketplaces.id"), nullable=True)
    reviewer_id = Column(String, ForeignKey("reviewers.id"), nullable=True)
    review_title = Column(Text, nullable=True)
    review_text = Column(Text, nullable=False)
    rating = Column(SmallInteger, nullable=True)
    sentiment_score = Column(Numeric(5, 4), nullable=True)
    review_date = Column(DateTime(timezone=True), nullable=False)
    review_language = Column(String(20), nullable=True)
    ip_hash = Column(String(255), nullable=True)
    device_hash = Column(String(255), nullable=True)
    user_agent_hash = Column(String(255), nullable=True)
    duplicate_group_id = Column(String, nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
