import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { RoleSummaryDto } from './dto/role-summary.dto.js';
import { RolesService } from './roles.service.js';

@Controller('roles')
export class RolesController {
    constructor(private readonly rolesService: RolesService) {}

    @Get()
    @ApiOkResponse({ type: [RoleSummaryDto] })
    findAll(): Promise<RoleSummaryDto[]> {
        return this.rolesService.findAll();
    }
}
