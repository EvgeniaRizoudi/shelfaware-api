import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { PositionResponseDto } from './dto/position-response.dto.js';
import { PositionsService } from './positions.service.js';

@Controller('positions')
export class PositionsController {
    constructor(private readonly positionsService: PositionsService) {}

    @Get()
    @ApiOkResponse({ type: [PositionResponseDto] })
    findAll(): Promise<PositionResponseDto[]> {
        return this.positionsService.findAll();
    }
}
