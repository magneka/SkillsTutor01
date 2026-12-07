from fastapi import APIRouter, Depends, status

from app.schemas import CustomerCreate, CustomerOut, OrderOut
from app.services.customer_service import CustomerService

router = APIRouter(prefix="/customers", tags=["customers"])


@router.get("/", response_model=list[CustomerOut])
def list_customers(service: CustomerService = Depends()):
    return service.list_customers()


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(customer_id: int, service: CustomerService = Depends()):
    return service.get_customer(customer_id)


@router.post("/", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
def create_customer(payload: CustomerCreate, service: CustomerService = Depends()):
    return service.create_customer(payload)


@router.get("/{customer_id}/orders", response_model=list[OrderOut])
def get_customer_orders(customer_id: int, service: CustomerService = Depends()):
    return service.orders_for_customer(customer_id)
