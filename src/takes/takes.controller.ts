import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard.js';
import { PlaceAreaDto } from '../places/place-area.dto.js';
import { StorageAreaItemDto } from '../storage-areas/dto/storage-area-item.dto.js';
import { CreateTakeDto, ScannedTakeDto } from './dto/create-take.dto.js';
import { TakesService } from './takes.service.js';

@Controller('takes')
@UseGuards(AuthGuard)
export class TakesController {
  constructor(private readonly takes: TakesService) {}

  @Get('areas')
  @ApiOkResponse({ type: [PlaceAreaDto] })
  findAreas(@Req() req: Request): Promise<PlaceAreaDto[]> {
    return this.takes.findAreas(req.session.userId!);
  }

  @Get('areas/:code/items')
  @ApiQuery({ name: 'place', required: true })
  @ApiOkResponse({ type: [StorageAreaItemDto] })
  findItems(
    @Param('code') code: string,
    @Query('place') place: string,
    @Req() req: Request,
  ): Promise<StorageAreaItemDto[]> {
    return this.takes.findItems(req.session.userId!, code, place);
  }

  @Get('barcodes/:code')
  @ApiOkResponse({ type: ScannedTakeDto })
  findBarcode(@Param('code') code: string): Promise<ScannedTakeDto> {
    return this.takes.findBarcode(code);
  }

  @Post()
  @HttpCode(204)
  @ApiNoContentResponse()
  create(@Body() dto: CreateTakeDto, @Req() req: Request): Promise<void> {
    return this.takes.create(req.session.userId!, dto);
  }
}
