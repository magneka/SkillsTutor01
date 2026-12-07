const customerRepository = require('../repositories/customerRepository');

async function listCustomers() {
  return customerRepository.findAll();
}

async function getCustomer(id) {
  return customerRepository.findById(id);
}

async function createCustomer({ name, email }) {
  if (!name || !email) {
    const err = new Error('name and email are required');
    err.status = 400;
    throw err;
  }
  return customerRepository.insert({ name, email: email.toLowerCase() });
}

async function getOrderTotals() {
  return customerRepository.findOrderTotals();
}

module.exports = {
  listCustomers,
  getCustomer,
  createCustomer,
  getOrderTotals,
};
