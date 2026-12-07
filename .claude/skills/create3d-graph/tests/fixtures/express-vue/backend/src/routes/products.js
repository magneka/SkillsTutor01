const express = require('express');
const productService = require('../services/productService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    res.json(await productService.listProducts());
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const updated = await productService.updateProduct(req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
