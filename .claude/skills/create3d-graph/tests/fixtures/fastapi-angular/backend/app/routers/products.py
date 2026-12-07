from fastapi import APIRouter, Depends, Response, status

from app.schemas import ProductOut
from app.services.product_service import ProductService

router = APIRouter(prefix="/products", tags=["products"])


@router.get("/", response_model=list[ProductOut])
def list_products(service: ProductService = Depends()):
    return service.list_products()


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, service: ProductService = Depends()):
    service.remove_product(product_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
