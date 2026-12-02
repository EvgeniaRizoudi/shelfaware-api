import { Test, TestingModule } from '@nestjs/testing';
import { PositionsService } from './positions.service.js';
import { PrismaService } from '../prisma.service.js';

describe('PositionsService', () => {
  let service: PositionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PositionsService, { provide: PrismaService, useValue: {} }],
    }).compile();

    service = module.get<PositionsService>(PositionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
