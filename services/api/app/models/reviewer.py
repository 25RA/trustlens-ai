from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy.sql import func

from app.core.db import Base


class Reviewer(Base):
    __tablename__ = "reviewers"

    id = Column(String, primary_key=True, index=True)
    marketplace_id = Column(String, ForeignKey("marketplaces.id"), nullable=True)
    external_reviewer_id = Column(String(255), nullable=True)
    username = Column(String(255), nullable=True)
    review_count = Column(Integer, default=0)
    first_review_date = Column(DateTime(timezone=True), nullable=True)
    last_review_date = Column(DateTime(timezone=True), nullable=True)
    risk_score = Column(Numeric(5, 2), default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
