import { Type } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationQueryDto } from './pagination-query.dto.js';

export const DEFAULT_PAGE_SIZE = 20;

export type Paginated<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};

export function toPageArgs(query: PaginationQueryDto) {
  const page = Number(query.page ?? 1);
  const pageSize = Number(query.pageSize ?? DEFAULT_PAGE_SIZE);
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

export function paginated<T>(
  data: T[],
  total: number,
  query: PaginationQueryDto,
): Paginated<T> {
  const { page, pageSize } = toPageArgs(query);
  return { data, page, pageSize, total };
}

export function PaginatedResponseDto<T>(item: Type<T>) {
  class PaginatedResponse implements Paginated<T> {
    @ApiProperty({ type: [item] })
    data: T[];
    @ApiProperty()
    page: number;
    @ApiProperty()
    pageSize: number;
    @ApiProperty()
    total: number;
  }
  Object.defineProperty(PaginatedResponse, 'name', {
    value: `Paginated${item.name}`,
  });
  return PaginatedResponse;
}
