package com.example.shop.order;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByCustomerId(Long customerId);

    interface CustomerRevenue {
        Long getCustomerId();
        String getCustomerName();
        java.math.BigDecimal getRevenue();
    }

    @Query(value = """
            SELECT c.id AS customerId,
                   c.name AS customerName,
                   COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue
              FROM customers c
              JOIN orders o ON o.customer_id = c.id
              JOIN order_items oi ON oi.order_id = o.id
             WHERE o.status <> 'CANCELLED'
             GROUP BY c.id, c.name
             ORDER BY revenue DESC
             LIMIT :limit
            """, nativeQuery = true)
    List<CustomerRevenue> findTopCustomersByRevenue(@Param("limit") int limit);
}
