import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { IsInt, IsPositive } from 'class-validator';
import { OrdersService } from './orders.service';

export class CreateOrderDto {
  @IsInt()
  customerId: number;

  @IsInt()
  productId: number;

  @IsInt()
  @IsPositive()
  quantity: number;
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  list() {
    return this.ordersService.list();
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.getById(id);
  }

  @Post()
  place(@Body() dto: CreateOrderDto) {
    return this.ordersService.place(dto);
  }
}
