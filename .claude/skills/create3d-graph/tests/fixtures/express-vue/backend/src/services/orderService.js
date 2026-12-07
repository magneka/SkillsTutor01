const orderRepository = require('../repositories/orderRepository');

async function listOrders() {
  return orderRepository.findAllWithCustomer();
}

async function listOrdersForCustomer(customerId) {
  return orderRepository.findByCustomerId(customerId);
}

async function getOrderDetails(id) {
  const order = await orderRepository.findById(id);
  if (!order) return null;

  const [items, total] = await Promise.all([
    orderRepository.findItems(id),
    orderRepository.calculateTotal(id),
  ]);

  return { ...order, items, total };
}

async function placeOrder(customerId, items = []) {
  if (!items.length) {
    const err = new Error('An order needs at least one item');
    err.status = 400;
    throw err;
  }
  return orderRepository.createWithItems(customerId, items);
}

async function cancelOrder(id) {
  return orderRepository.deleteById(id);
}

module.exports = {
  listOrders,
  listOrdersForCustomer,
  getOrderDetails,
  placeOrder,
  cancelOrder,
};
