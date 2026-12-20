import { createParamDecorator, ExecutionContext } from '@nestjs/common';
export interface AuthUser { sub: string; email?: string; name?: string; role: string }
/** Custom param decorator: @CurrentUser() user */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});
/** Custom param decorator: @BearerToken() -> raw Authorization header (forwarded to other services) */
export const BearerToken = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  return ctx.switchToHttp().getRequest().headers['authorization'] || '';
});
