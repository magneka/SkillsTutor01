from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.schemas import OrderCreate, OrderOut, OrderStatusUpdate
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["orders"])

OrderServiceDep = Annotated[OrderService, Depends()]


@router.get("/", response_model=list[OrderOut])
def list_orders(service: OrderServiceDep):
    return service.list_orders()


@router.post("/", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreate, service: OrderServiceDep):
    return service.place_order(payload)


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_order_status(order_id: int, payload: OrderStatusUpdate, service: OrderServiceDep):
    return service.change_status(order_id, payload.status)
