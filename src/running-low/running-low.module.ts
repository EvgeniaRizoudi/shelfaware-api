import { Module } from '@nestjs/common';
import { StorageAreasModule } from '../storage-areas/storage-areas.module.js';
import { RunningLowController } from './running-low.controller.js';
import { RunningLowService } from './running-low.service.js';

@Module({
  imports: [StorageAreasModule],
  controllers: [RunningLowController],
  providers: [RunningLowService],
})
export class RunningLowModule {}
