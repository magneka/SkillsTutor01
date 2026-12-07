from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register(r"customers", views.CustomerViewSet)
router.register(r"products", views.ProductViewSet)
router.register(r"orders", views.OrderViewSet, basename="order")

urlpatterns = [
    path("reports/sales-by-customer/", views.sales_by_customer, name="sales-by-customer"),
    path("", include(router.urls)),
]
