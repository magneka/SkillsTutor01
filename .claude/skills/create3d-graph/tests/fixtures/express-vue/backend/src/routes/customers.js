const express = require('express');
const customerService = require('../services/customerService');
const orderService = require('../services/orderService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const customers = await customerService.listCustomers();
    res.json(customers);
  } catch (err) {
    next(err);
  }
});

// Must be registered before '/:id' so "totals" is not treated as an id
router.get('/totals', async (req, res, next) => {
  try {
    res.json(await customerService.getOrderTotals());
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const customer = await customerService.getCustomer(req.params.id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json(customer);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/orders', async (req, res, next) => {
  try {
    const orders = await orderService.listOrdersForCustomer(req.params.id);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const created = await customerService.createCustomer(req.body);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
