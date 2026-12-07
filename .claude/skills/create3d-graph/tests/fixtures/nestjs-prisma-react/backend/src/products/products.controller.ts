import { Body, Controller, Get, Param, ParseIntPipe, Patch } from '@nestjs/common';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: { title?: string; stock?: number }) {
    return this.productsService.update(id, body);
  }
}
