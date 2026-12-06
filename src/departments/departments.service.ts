import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { DepartmentResponseDto } from './dto/department-response.dto.js';

@Injectable()
export class DepartmentsService {
    constructor(private readonly prisma: PrismaService) {}

    findAll(): Promise<DepartmentResponseDto[]> {
        return this.prisma.department.findMany({
            select: {
                id: true,
                name: true,
                positions: { select: { id: true, name: true } },
            },
        });
    }
}
