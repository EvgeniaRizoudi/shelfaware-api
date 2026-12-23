import { Module } from '@nestjs/common';
import { RunningLowController } from './running-low.controller.js';
import { RunningLowService } from './running-low.service.js';

@Module({
  controllers: [RunningLowController],
  providers: [RunningLowService],
})
export class RunningLowModule {}
