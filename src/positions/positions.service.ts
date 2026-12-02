import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';
import { PositionResponseDto } from './dto/position-response.dto.js';

@Injectable()
export class PositionsService {
    constructor(private readonly prisma: PrismaService) {}

    findAll(): Promise<PositionResponseDto[]> {
        return this.prisma.position.findMany({
            select: {
                id: true,
                name: true,
                departments: { select: { id: true, name: true, parentId: true } },
                roles: { select: { id: true, name: true } },
            },
        });
    }
}
