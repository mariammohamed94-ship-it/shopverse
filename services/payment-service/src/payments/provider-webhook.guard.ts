import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { verifySignature } from './signature';

/** GUARD - verifies the HMAC signature of webhooks sent by the (simulated) payment provider. */
@Injectable()
export class ProviderWebhookGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const ok = verifySignature(process.env.PROVIDER_WEBHOOK_SECRET || 'provider-webhook-secret', req.body, req.headers['x-provider-signature'] as string);
    if (!ok) throw new UnauthorizedException('Invalid provider signature');
    return true;
  }
}
