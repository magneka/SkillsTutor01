from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories import ProductRepository


class ProductService:
    def __init__(self, db: Session = Depends(get_db)) -> None:
        self.repo = ProductRepository(db)

    def list_products(self):
        return self.repo.list()

    def remove_product(self, product_id: int) -> None:
        product = self.repo.get(product_id)
        if product is None:
            raise HTTPException(status_code=404, detail="Product not found")
        self.repo.delete(product)
