from sqlalchemy import Column, DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.sql import func

from app.core.db import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(String, primary_key=True, index=True)
    marketplace_id = Column(String, ForeignKey("marketplaces.id"), nullable=True)
    external_product_id = Column(String(255), nullable=True)
    title = Column(Text, nullable=False)
    brand = Column(String(255), nullable=True)
    category = Column(String(255), nullable=True)
    price = Column(Numeric(12, 2), nullable=True)
    currency = Column(String(10), nullable=True)
    product_url = Column(Text, nullable=True)
    seller_id = Column(String, ForeignKey("sellers.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
