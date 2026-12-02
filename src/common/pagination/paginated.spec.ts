import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DEFAULT_PAGE_SIZE, paginated, toPageArgs } from './paginated.js';
import { PaginationQueryDto } from './pagination-query.dto.js';

describe('pagination', () => {
  it('uses page 1 and the default size when nothing is sent', () => {
    expect(toPageArgs({})).toEqual({
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      skip: 0,
      take: DEFAULT_PAGE_SIZE,
    });
  });

  it('turns page and pageSize into skip and take', () => {
    expect(toPageArgs({ page: 3, pageSize: 10 })).toMatchObject({
      skip: 20,
      take: 10,
    });
  });

  it('wraps the rows with page info', () => {
    expect(paginated(['a', 'b'], 12, { page: 2, pageSize: 2 })).toEqual({
      data: ['a', 'b'],
      page: 2,
      pageSize: 2,
      total: 12,
    });
  });

  it('rejects a page below 1 and a pageSize above 100', async () => {
    const query = plainToInstance(PaginationQueryDto, {
      page: '0',
      pageSize: '500',
    });
    const errors = await validate(query);
    expect(errors.map((e) => e.property).sort()).toEqual(['page', 'pageSize']);
  });
});
