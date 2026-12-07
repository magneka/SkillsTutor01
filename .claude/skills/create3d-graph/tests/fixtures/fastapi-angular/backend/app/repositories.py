from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models


class CustomerRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, skip: int = 0, limit: int = 100) -> list[models.Customer]:
        return self.db.query(models.Customer).order_by(models.Customer.name).offset(skip).limit(limit).all()

    def get(self, customer_id: int) -> models.Customer | None:
        return self.db.get(models.Customer, customer_id)

    def add(self, name: str, email: str) -> models.Customer:
        customer = models.Customer(name=name, email=email)
        self.db.add(customer)
        self.db.commit()
        self.db.refresh(customer)
        return customer


class ProductRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self) -> list[models.Product]:
        return list(self.db.scalars(select(models.Product).order_by(models.Product.name)))

    def get(self, product_id: int) -> models.Product | None:
        return self.db.query(models.Product).filter(models.Product.id == product_id).first()

    def delete(self, product: models.Product) -> None:
        self.db.delete(product)
        self.db.commit()


class OrderRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self) -> list[models.Order]:
        stmt = select(models.Order).order_by(models.Order.created_at.desc())
        return list(self.db.execute(stmt).scalars().all())

    def list_for_customer(self, customer_id: int) -> list[models.Order]:
        stmt = select(models.Order).where(models.Order.customer_id == customer_id)
        return list(self.db.scalars(stmt))

    def get(self, order_id: int) -> models.Order | None:
        return self.db.get(models.Order, order_id)

    def add(self, order: models.Order) -> models.Order:
        self.db.add(order)
        self.db.commit()
        self.db.refresh(order)
        return order

    def save(self, order: models.Order) -> models.Order:
        self.db.commit()
        self.db.refresh(order)
        return order
