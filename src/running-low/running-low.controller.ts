import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard.js';
import { RunningLowNotificationDto } from './dto/running-low-notification.dto.js';
import { RunningLowService } from './running-low.service.js';

@Controller('running-low')
@UseGuards(AuthGuard)
export class RunningLowController {
  constructor(private readonly runningLow: RunningLowService) {}

  @Get()
  @ApiOkResponse({ type: [String] })
  findCodes(): Promise<string[]> {
    return this.runningLow.findCodes();
  }

  @Get('notifications')
  @ApiOkResponse({ type: [RunningLowNotificationDto] })
  findNotifications(@Req() req: Request): Promise<RunningLowNotificationDto[]> {
    return this.runningLow.findNotifications(req.session.userId!);
  }

  @Put(':code')
  @HttpCode(204)
  @ApiNoContentResponse()
  flag(@Param('code') code: string, @Req() req: Request): Promise<void> {
    return this.runningLow.flag(req.session.userId!, code);
  }

  @Delete(':code')
  @HttpCode(204)
  @ApiNoContentResponse()
  unflag(@Param('code') code: string): Promise<void> {
    return this.runningLow.unflag(code);
  }
}
