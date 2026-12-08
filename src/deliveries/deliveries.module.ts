import { Module } from '@nestjs/common';
import { DeliveriesController } from './deliveries.controller.js';
import { DeliveriesService } from './deliveries.service.js';
import { ProductsService } from './products.service.js';

@Module({
  controllers: [DeliveriesController],
  providers: [DeliveriesService, ProductsService],
})
export class DeliveriesModule {}
