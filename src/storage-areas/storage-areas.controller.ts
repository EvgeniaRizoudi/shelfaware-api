import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard.js';
import { StorageAreasService } from './storage-areas.service.js';
import { StorageAreaDto } from './dto/storage-area.dto.js';
import { StorageAreaItemDto } from './dto/storage-area-item.dto.js';

@Controller('storage-areas')
@UseGuards(AuthGuard)
export class StorageAreasController {
  constructor(private readonly storageAreas: StorageAreasService) {}

  @Get()
  @ApiOkResponse({ type: [StorageAreaDto] })
  findAll(): Promise<StorageAreaDto[]> {
    return this.storageAreas.findAll();
  }

  @Get(':code/items')
  @ApiQuery({ name: 'search', required: false })
  @ApiOkResponse({ type: [StorageAreaItemDto] })
  findItems(
    @Param('code') code: string,
    @Query('search') search?: string,
  ): Promise<StorageAreaItemDto[]> {
    return this.storageAreas.findItems(code, search);
  }
}
