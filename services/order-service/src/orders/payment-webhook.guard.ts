import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { verifySignature } from './signature';

/** GUARD - verifies the HMAC signature of webhooks sent by the Payment Service. */
@Injectable()
export class PaymentWebhookGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const ok = verifySignature(process.env.ORDER_WEBHOOK_SECRET || 'order-webhook-secret', req.body, req.headers['x-webhook-signature'] as string);
    if (!ok) throw new UnauthorizedException('Invalid webhook signature');
    return true;
  }
}
