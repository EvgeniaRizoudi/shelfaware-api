import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { RoleResponseDto } from './dto/role-response.dto.js';
import { RolesService } from './roles.service.js';

@Controller('roles')
export class RolesController {
    constructor(private readonly rolesService: RolesService) {}

    @Get()
    @ApiOkResponse({ type: [RoleResponseDto] })
    findAll(): Promise<RoleResponseDto[]> {
        return this.rolesService.findAll();
    }
}
