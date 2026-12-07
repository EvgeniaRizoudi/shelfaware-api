import { Module } from '@nestjs/common';
import { StorageAreasController } from './storage-areas.controller.js';
import { StorageAreasService } from './storage-areas.service.js';

@Module({
  controllers: [StorageAreasController],
  providers: [StorageAreasService],
})
export class StorageAreasModule {}
