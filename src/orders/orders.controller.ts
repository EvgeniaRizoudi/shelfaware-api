import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard.js';
import { PlaceAreaDto } from '../places/place-area.dto.js';
import { OrderItemDto } from './dto/order-item.dto.js';
import { OrderDetailDto, OrderSummaryDto } from './dto/order.dto.js';
import { SaveOrderDto } from './dto/save-order.dto.js';
import { SetBoughtElsewhereDto } from './dto/set-bought-elsewhere.dto.js';
import { SetOrderStatusDto } from './dto/set-order-status.dto.js';
import { OrderItemsService } from './order-items.service.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly items: OrderItemsService,
  ) {}

  @Get('areas')
  @ApiOkResponse({ type: [PlaceAreaDto] })
  findAreas(@Req() req: Request): Promise<PlaceAreaDto[]> {
    return this.items.findAreas(req.session.userId!);
  }

  @Get('areas/:code/suggestions')
  @ApiQuery({ name: 'place', required: false })
  @ApiOkResponse({ type: [OrderItemDto] })
  suggest(
    @Param('code') code: string,
    @Req() req: Request,
    @Query('place') place?: string,
  ): Promise<OrderItemDto[]> {
    return this.items.suggest(req.session.userId!, code, place);
  }

  @Get('areas/:code/items')
  @ApiQuery({ name: 'search', required: true })
  @ApiQuery({ name: 'place', required: false })
  @ApiOkResponse({ type: [OrderItemDto] })
  search(
    @Param('code') code: string,
    @Req() req: Request,
    @Query('search') search = '',
    @Query('place') place?: string,
  ): Promise<OrderItemDto[]> {
    return this.items.search(req.session.userId!, code, search, place);
  }

  @Get()
  @ApiOkResponse({ type: [OrderSummaryDto] })
  findAll(@Req() req: Request): Promise<OrderSummaryDto[]> {
    return this.orders.findAll(req.session.userId!);
  }

  @Get(':id')
  @ApiOkResponse({ type: OrderDetailDto })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<OrderDetailDto> {
    return this.orders.findOne(req.session.userId!, id);
  }

  @Post()
  @ApiOkResponse({ type: [OrderDetailDto] })
  create(
    @Body() dto: SaveOrderDto,
    @Req() req: Request,
  ): Promise<OrderDetailDto[]> {
    return this.orders.create(req.session.userId!, dto);
  }

  @Put(':id')
  @ApiOkResponse({ type: OrderDetailDto })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveOrderDto,
    @Req() req: Request,
  ): Promise<OrderDetailDto> {
    return this.orders.update(req.session.userId!, id, dto);
  }

  @Patch(':id/cancel')
  @ApiOkResponse({ type: OrderDetailDto })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<OrderDetailDto> {
    return this.orders.cancel(req.session.userId!, id);
  }

  @Patch(':id/lines/:code')
  @ApiOkResponse({ type: OrderDetailDto })
  setBoughtElsewhere(
    @Param('id', ParseIntPipe) id: number,
    @Param('code') code: string,
    @Body() dto: SetBoughtElsewhereDto,
    @Req() req: Request,
  ): Promise<OrderDetailDto> {
    return this.orders.setBoughtElsewhere(
      req.session.userId!,
      id,
      code,
      dto.boughtElsewhere,
    );
  }

  @Patch(':id/status')
  @ApiOkResponse({ type: OrderDetailDto })
  setStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetOrderStatusDto,
    @Req() req: Request,
  ): Promise<OrderDetailDto> {
    return this.orders.setStatus(req.session.userId!, id, dto);
  }
}
