import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ROLE_NAME } from '../roles/role-names.js';
import { DeliveriesService } from './deliveries.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import {
  ProductDto,
  ProductOptionsDto,
  ScannedBarcodeDto,
} from './dto/product.dto.js';
import { SaveDeliveryDto } from './dto/save-delivery.dto.js';
import { ProductsService } from './products.service.js';

const RECEIVERS = [ROLE_NAME.ADMIN, ROLE_NAME.STOREKEEPER];

@Controller('deliveries')
@UseGuards(AuthGuard, RolesGuard)
export class DeliveriesController {
  constructor(
    private readonly deliveries: DeliveriesService,
    private readonly products: ProductsService,
  ) {}

  @Get('barcodes/:code')
  @Roles(RECEIVERS)
  @ApiOkResponse({ type: ScannedBarcodeDto })
  findBarcode(@Param('code') code: string): Promise<ScannedBarcodeDto> {
    return this.products.findByBarcode(code);
  }

  @Get('products')
  @Roles(RECEIVERS)
  @ApiOkResponse({ type: [ProductDto] })
  findProducts(): Promise<ProductDto[]> {
    return this.products.findAll();
  }

  @Get('product-options')
  @Roles(RECEIVERS)
  @ApiOkResponse({ type: ProductOptionsDto })
  findOptions(): Promise<ProductOptionsDto> {
    return this.products.findOptions();
  }

  @Post('products')
  @Roles(RECEIVERS)
  @ApiOkResponse({ type: ProductDto })
  createProduct(@Body() dto: CreateProductDto): Promise<ProductDto> {
    return this.products.create(dto);
  }

  @Post()
  @Roles(RECEIVERS)
  @HttpCode(204)
  @ApiNoContentResponse()
  save(@Body() dto: SaveDeliveryDto, @Req() req: Request): Promise<void> {
    return this.deliveries.save(req.session.userId!, dto);
  }
}
