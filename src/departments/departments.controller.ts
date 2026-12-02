import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { DepartmentResponseDto } from './dto/department-response.dto.js';
import { DepartmentsService } from './departments.service.js';

@Controller('departments')
export class DepartmentsController {
    constructor(private readonly departmentsService: DepartmentsService) {}

    @Get()
    @ApiOkResponse({ type: [DepartmentResponseDto] })
    findAll(): Promise<DepartmentResponseDto[]> {
        return this.departmentsService.findAll();
    }
}
