import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DB_ERRORS, ErrorTemplate, getErrorTemplate } from './error-templates.js';
import { ErrorLogService } from './error-log.service.js';

const isEnglishDefault = (message: unknown, template: ErrorTemplate) =>
  typeof message === 'string' &&
  (message.startsWith('Cannot ') || template.english.includes(message));

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly errorLogService: ErrorLogService) {}

  async catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'object' && body !== null && 'message' in body
          ? (body as { message: unknown }).message
          : body;
    } else if (
      exception instanceof SyntaxError &&
      'status' in exception &&
      (exception as { status?: number }).status === 400
    ) {
      statusCode = HttpStatus.BAD_REQUEST;
      message = 'Некорректный JSON в теле запроса';
    } else {
      const err = exception as { code?: string; cause?: { code?: string } };
      const dbError = DB_ERRORS[err?.code ?? err?.cause?.code ?? ''];
      if (dbError) {
        statusCode = dbError.status;
        message = dbError.message;
      }
    }

    const template = getErrorTemplate(statusCode);
    if (message === undefined || isEnglishDefault(message, template)) {
      message = template.message;
    }

    await this.errorLogService.logError({
      statusCode,
      method: request.method,
      path: request.url,
      message,
      stack: exception instanceof Error ? (exception.stack ?? null) : null,
      userId: (request as Request & { userId?: string }).userId ?? null,
      createdAt: new Date(),
    });

    response.status(statusCode).json({
      statusCode,
      error: template.error,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
