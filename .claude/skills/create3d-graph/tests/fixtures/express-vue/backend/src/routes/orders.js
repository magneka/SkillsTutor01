const { Router } = require('express');
const orderService = require('../services/orderService');

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    res.json(await orderService.listOrders());
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await orderService.getOrderDetails(Number(req.params.id));
    if (!order) return res.sendStatus(404);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { customerId, items } = req.body;
    const order = await orderService.placeOrder(customerId, items);
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await orderService.cancelOrder(Number(req.params.id));
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
