import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { Payment, PaymentSchema } from './schemas/payment.schema';
import { WebhookDelivery, WebhookDeliverySchema } from './schemas/webhook-delivery.schema';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { ProviderWebhookGuard } from './provider-webhook.guard';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Payment.name, schema: PaymentSchema },
    { name: WebhookDelivery.name, schema: WebhookDeliverySchema },
  ])],
  controllers: [PaymentsController],
  providers: [PaymentsService, JwtAuthGuard, RolesGuard, ProviderWebhookGuard],
})
export class PaymentsModule {}
