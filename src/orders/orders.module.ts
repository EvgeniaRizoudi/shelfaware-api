import { Module } from '@nestjs/common';
import { StorageAreasModule } from '../storage-areas/storage-areas.module.js';
import { OrderItemsService } from './order-items.service.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [StorageAreasModule],
  controllers: [OrdersController],
  providers: [OrdersService, OrderItemsService],
})
export class OrdersModule {}
