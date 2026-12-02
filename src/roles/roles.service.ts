import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { RoleSummaryDto } from './dto/role-summary.dto.js';

@Injectable()
export class RolesService {
    constructor(private readonly prisma: PrismaService) {}

    findAll(): Promise<RoleSummaryDto[]> {
        return this.prisma.role.findMany({
            select: {
                id: true,
                name: true,
            },
        });
    }
}
