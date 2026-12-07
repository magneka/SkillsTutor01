const productRepository = require('../repositories/productRepository');

exports.listProducts = () => productRepository.findAll();

exports.updateProduct = async (id, { name, price }) => {
  if (price != null && price < 0) {
    const err = new Error('price must be positive');
    err.status = 400;
    throw err;
  }
  return productRepository.update(id, { name, price });
};
