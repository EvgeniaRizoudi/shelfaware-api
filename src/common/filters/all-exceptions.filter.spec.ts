import {
  ArgumentsHost,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AllExceptionsFilter, toErrorBody } from './all-exceptions.filter.js';

describe('toErrorBody', () => {
  it('keeps field errors from validation', () => {
    const body = toErrorBody(
      new UnprocessableEntityException({
        message: 'Validation failed',
        errors: { email: ['validation.email'] },
      }),
    );
    expect(body).toEqual({
      statusCode: 422,
      message: 'Validation failed',
      errors: { email: ['validation.email'] },
    });
  });

  it('returns statusCode and message without errors', () => {
    expect(
      toErrorBody(new UnauthorizedException('validation.invalid_credentials')),
    ).toEqual({ statusCode: 401, message: 'validation.invalid_credentials' });
    expect(toErrorBody(new NotFoundException())).toEqual({
      statusCode: 404,
      message: 'Not Found',
    });
  });
});

describe('AllExceptionsFilter', () => {
  function mockHost() {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  }

  it('hides unknown errors behind a 500', () => {
    const { host, status, json } = mockHost();
    const filter = new AllExceptionsFilter();
    vi.spyOn(filter['logger'], 'error').mockImplementation(() => {});

    filter.catch(new Error('database password is wrong'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
    });
  });
});
