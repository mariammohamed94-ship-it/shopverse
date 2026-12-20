import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { Payment, PaymentDocument } from './schemas/payment.schema';
import { WebhookDelivery, WebhookDeliveryDocument } from './schemas/webhook-delivery.schema';
import { CreatePaymentDto, PayDto, ProviderEventDto } from './dto/payment.dto';
import { sign } from './signature';
import { AuthUser } from '../common/current-user.decorator';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  constructor(
    @InjectModel(Payment.name) private readonly payments: Model<PaymentDocument>,
    @InjectModel(WebhookDelivery.name) private readonly deliveries: Model<WebhookDeliveryDocument>,
  ) {}

  create(dto: CreatePaymentDto) { return this.payments.create(dto); }

  async findOne(id: string, user: AuthUser) {
    const p = await this.payments.findById(id).select('-processedEvents').lean();
    if (!p) throw new NotFoundException('Payment not found');
    if (user.role === 'customer' && p.userId !== user.sub) throw new ForbiddenException('Not your payment');
    return p;
  }

  listForOrder(orderId: string, user: AuthUser) {
    const filter: any = { orderId };
    if (user.role === 'customer') filter.userId = user.sub;
    return this.payments.find(filter).select('-processedEvents').sort({ createdAt: -1 }).lean();
  }

  deliveriesFor(paymentId: string) { return this.deliveries.find({ paymentId }).sort({ createdAt: 1 }).lean(); }

  /**
   * Step 1 of the webhook flow: the customer submits card details. Only the last 4 digits are stored.
   * The payment moves to "processing" and the (simulated) provider calls our webhook ~1.5s later.
   * Card numbers ending in 0000 are declined, everything else succeeds.
   */
  async pay(id: string, dto: PayDto, user: AuthUser) {
    const p = await this.payments.findById(id);
    if (!p) throw new NotFoundException('Payment not found');
    if (p.userId !== user.sub && user.role === 'customer') throw new ForbiddenException('Not your payment');
    if (!['requires_payment', 'failed'].includes(p.status)) throw new BadRequestException(`Payment is already ${p.status}`);
    p.status = 'processing';
    p.cardLast4 = dto.cardNumber.slice(-4);
    p.cardHolder = dto.cardHolder;
    await p.save();
    const approved = !dto.cardNumber.endsWith('0000');
    setTimeout(() => this.simulateProvider(p, approved), Number(process.env.PROVIDER_DELAY_MS || 1500));
    return { id: p._id, status: p.status, message: 'Payment is being processed. Status is updated via webhook.' };
  }

  /** The "payment provider": signs an event and POSTs it to this service's public webhook URL. */
  private async simulateProvider(p: PaymentDocument, approved: boolean) {
    const payload = { eventId: randomUUID(), event: approved ? 'payment.succeeded' : 'payment.failed', paymentId: String(p._id), orderId: p.orderId };
    const base = process.env.PAYMENT_PUBLIC_URL || `http://localhost:${process.env.PORT || 4006}`;
    try {
      await fetch(`${base}/payments/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-provider-signature': sign(process.env.PROVIDER_WEBHOOK_SECRET || 'provider-webhook-secret', payload) },
        body: JSON.stringify(payload),
      });
    } catch (e: any) { this.logger.error(`Provider webhook failed: ${e.message}`); }
  }

  /** Step 2: webhook receiver (signature already verified by ProviderWebhookGuard). Idempotent per eventId. */
  async handleProviderEvent(evt: ProviderEventDto) {
    const p = await this.payments.findById(evt.paymentId);
    if (!p) throw new NotFoundException('Payment not found');
    if (p.processedEvents.includes(evt.eventId)) return { received: true, duplicate: true };
    p.processedEvents.push(evt.eventId);
    p.status = evt.event === 'payment.succeeded' ? 'succeeded' : 'failed';
    await p.save();
    this.forwardToOrderService(evt); // outbound webhook, retried in the background
    return { received: true, status: p.status };
  }

  /** Step 3: outbound webhook to the Order Service with HMAC signature and up to 4 attempts (exponential backoff). */
  private async forwardToOrderService(evt: ProviderEventDto) {
    const target = `${process.env.ORDER_SERVICE_URL || 'http://localhost:4005'}/orders/webhook/payment`;
    const log = await this.deliveries.create({ paymentId: evt.paymentId, target, event: evt.event });
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await fetch(target, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-webhook-signature': sign(process.env.ORDER_WEBHOOK_SECRET || 'order-webhook-secret', evt) },
          body: JSON.stringify(evt),
        });
        log.attempts = attempt;
        if (res.ok) { log.status = 'delivered'; log.lastError = undefined; await log.save(); return; }
        log.lastError = `HTTP ${res.status}`;
      } catch (e: any) { log.attempts = attempt; log.lastError = e.message; }
      await log.save();
      await sleep(500 * 2 ** attempt);
    }
    log.status = 'failed';
    await log.save();
  }
}
