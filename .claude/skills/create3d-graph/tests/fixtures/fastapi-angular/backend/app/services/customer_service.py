from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories import CustomerRepository, OrderRepository
from app.schemas import CustomerCreate


class CustomerService:
    def __init__(self, db: Session = Depends(get_db)) -> None:
        self.customers = CustomerRepository(db)
        self.orders = OrderRepository(db)

    def list_customers(self):
        return self.customers.list()

    def get_customer(self, customer_id: int):
        customer = self.customers.get(customer_id)
        if customer is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
        return customer

    def create_customer(self, data: CustomerCreate):
        return self.customers.add(name=data.name, email=data.email.lower())

    def orders_for_customer(self, customer_id: int):
        return self.orders.list_for_customer(customer_id)
