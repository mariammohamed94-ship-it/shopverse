import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * INTERCEPTOR - adds an X-Service header and logs method, url and duration
 * of every request (registered globally with APP_INTERCEPTOR in app.module.ts).
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') return next.handle();
    const http = context.switchToHttp();
    const req = http.getRequest();
    const res = http.getResponse();
    const started = Date.now();
    if (!res.headersSent) res.setHeader('X-Service', process.env.SERVICE_NAME || 'service');
    return next.handle().pipe(
      tap({
        complete: () => this.logger.log(`${req.method} ${req.originalUrl} ${Date.now() - started}ms`),
        error: (e) => this.logger.warn(`${req.method} ${req.originalUrl} -> ${e?.status || 500} ${Date.now() - started}ms`),
      }),
    );
  }
}
