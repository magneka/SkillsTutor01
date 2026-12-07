import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.product.findMany({ where: { stock: { gt: 0 } }, orderBy: { title: 'asc' } });
  }

  update(id: number, data: { title?: string; stock?: number }) {
    return this.prisma.product.update({ where: { id }, data });
  }
}
