from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.repositories import CustomerRepository, OrderRepository, ProductRepository
from app.schemas import OrderCreate

ALLOWED_STATUSES = {"new", "paid", "shipped", "cancelled"}


class OrderService:
    def __init__(self, db: Session = Depends(get_db)) -> None:
        self.orders = OrderRepository(db)
        self.customers = CustomerRepository(db)
        self.products = ProductRepository(db)

    def list_orders(self):
        return self.orders.list()

    def place_order(self, data: OrderCreate):
        if self.customers.get(data.customer_id) is None:
            raise HTTPException(status_code=400, detail="Unknown customer")
        product = self.products.get(data.product_id)
        if product is None:
            raise HTTPException(status_code=400, detail="Unknown product")
        if product.stock < data.quantity:
            raise HTTPException(status_code=409, detail="Not enough stock")

        order = models.Order(
            customer_id=data.customer_id,
            product_id=data.product_id,
            quantity=data.quantity,
        )
        return self.orders.add(order)

    def change_status(self, order_id: int, new_status: str):
        if new_status not in ALLOWED_STATUSES:
            raise HTTPException(status_code=422, detail="Invalid status")
        order = self.orders.get(order_id)
        if order is None:
            raise HTTPException(status_code=404, detail="Order not found")
        order.status = new_status
        return self.orders.save(order)
