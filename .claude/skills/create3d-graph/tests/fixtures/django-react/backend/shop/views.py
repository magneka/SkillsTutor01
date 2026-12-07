from django.db import connection
from rest_framework import viewsets
from rest_framework.decorators import action, api_view
from rest_framework.response import Response

from .models import Customer, Order, Product
from .serializers import CustomerSerializer, OrderSerializer, ProductSerializer


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer

    @action(detail=True, methods=["get"])
    def orders(self, request, pk=None):
        customer = self.get_object()
        serializer = OrderSerializer(customer.orders.all(), many=True)
        return Response(serializer.data)


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Product.objects.filter(active=True)
    serializer_class = ProductSerializer


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        status = self.request.query_params.get("status")
        if status:
            qs = qs.filter(status=status)
        return qs


SALES_BY_CUSTOMER_SQL = """
    SELECT c.id,
           c.name,
           COUNT(o.id) AS order_count,
           COALESCE(SUM(o.quantity * p.price), 0) AS revenue
      FROM shop_customer c
      LEFT JOIN orders o ON o.customer_id = c.id AND o.status <> %s
      LEFT JOIN shop_product p ON p.id = o.product_id
     GROUP BY c.id, c.name
     ORDER BY revenue DESC
"""


@api_view(["GET"])
def sales_by_customer(request):
    with connection.cursor() as cursor:
        cursor.execute(SALES_BY_CUSTOMER_SQL, [Order.Status.CANCELLED])
        columns = [col[0] for col in cursor.description]
        rows = [dict(zip(columns, row)) for row in cursor.fetchall()]
    return Response(rows)
