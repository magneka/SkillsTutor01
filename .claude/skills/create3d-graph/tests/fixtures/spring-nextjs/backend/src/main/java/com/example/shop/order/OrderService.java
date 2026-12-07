package com.example.shop.order;

import java.util.List;

import com.example.shop.customer.Customer;
import com.example.shop.customer.CustomerRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CustomerRepository customerRepository;

    public OrderService(OrderRepository orderRepository,
                        OrderItemRepository orderItemRepository,
                        CustomerRepository customerRepository) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.customerRepository = customerRepository;
    }

    public record OrderDetails(Order order, List<OrderItem> items) {
    }

    @Transactional(readOnly = true)
    public List<Order> findAll() {
        return orderRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Order> findByCustomer(Long customerId) {
        return orderRepository.findByCustomerId(customerId);
    }

    @Transactional(readOnly = true)
    public OrderDetails getDetails(Long id) {
        Order order = load(id);
        return new OrderDetails(order, orderItemRepository.findByOrderId(id));
    }

    @Transactional(readOnly = true)
    public List<OrderRepository.CustomerRevenue> topCustomers(int limit) {
        return orderRepository.findTopCustomersByRevenue(limit);
    }

    @Transactional
    public Order create(Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown customer"));
        return orderRepository.save(new Order(customer));
    }

    @Transactional
    public Order updateStatus(Long id, Order.Status status) {
        Order order = load(id);
        order.setStatus(status);
        return orderRepository.save(order);
    }

    @Transactional
    public void delete(Long id) {
        orderRepository.deleteById(id);
    }

    private Order load(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order " + id + " not found"));
    }
}
