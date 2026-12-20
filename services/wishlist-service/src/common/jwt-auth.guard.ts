import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

/**
 * GUARD - authenticates a request.
 * Accepts either a user JWT (Authorization: Bearer <token>) issued by the
 * Authentication Service, or the shared x-internal-key used for
 * service-to-service calls inside the system.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const internal = req.headers['x-internal-key'];
    if (internal && process.env.INTERNAL_KEY && internal === process.env.INTERNAL_KEY) {
      req.user = { sub: 'internal', role: 'service' };
      return true;
    }
    const header: string = req.headers['authorization'] || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('Missing bearer token');
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
