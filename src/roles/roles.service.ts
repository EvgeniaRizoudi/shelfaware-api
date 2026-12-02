import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { RoleResponseDto } from './dto/role-response.dto.js';

@Injectable()
export class RolesService {
    constructor(private readonly prisma: PrismaService) {}

    findAll(): Promise<RoleResponseDto[]> {
        return this.prisma.role.findMany({
            select: {
                id: true,
                name: true,
                departments: { select: { id: true, name: true, parentId: true } },
            },
        });
    }
}
