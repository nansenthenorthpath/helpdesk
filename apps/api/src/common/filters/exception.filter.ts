import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const message = exception instanceof HttpException ? exception.message : 'Internal server error';

    const body = exception instanceof HttpException ? exception.getResponse() : {};
    const { code, details } = body as { code?: string; details?: unknown };

    if (status >= 500) this.logger.error(exception);

    res.status(status).json({
      code: code ?? HttpStatus[status],
      message,
      details,
      requestId: res.getHeader('x-request-id'),
    });
  }
}
