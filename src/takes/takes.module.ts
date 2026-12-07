import { Module } from '@nestjs/common';
import { StorageAreasModule } from '../storage-areas/storage-areas.module.js';
import { TakesController } from './takes.controller.js';
import { TakesService } from './takes.service.js';

@Module({
  imports: [StorageAreasModule],
  controllers: [TakesController],
  providers: [TakesService],
})
export class TakesModule {}
