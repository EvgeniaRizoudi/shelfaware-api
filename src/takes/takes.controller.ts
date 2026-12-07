import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard.js';
import { StorageAreaDto } from '../storage-areas/dto/storage-area.dto.js';
import { CreateTakeDto } from './dto/create-take.dto.js';
import { TakesService } from './takes.service.js';

@Controller('takes')
@UseGuards(AuthGuard)
export class TakesController {
  constructor(private readonly takes: TakesService) {}

  @Get('areas')
  @ApiOkResponse({ type: [StorageAreaDto] })
  findAreas(@Req() req: Request): Promise<StorageAreaDto[]> {
    return this.takes.findAreas(req.session.userId!);
  }

  @Post()
  @HttpCode(204)
  @ApiNoContentResponse()
  create(@Body() dto: CreateTakeDto, @Req() req: Request): Promise<void> {
    return this.takes.create(req.session.userId!, dto);
  }
}
