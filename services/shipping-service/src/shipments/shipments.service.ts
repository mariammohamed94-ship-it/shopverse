import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Shipment, ShipmentDocument } from './schemas/shipment.schema';
import { CreateShipmentDto, UpdateShipmentStatusDto } from './dto/shipment.dto';
import { callService } from '../common/service-client';

export const RATES = [
  { carrier: 'standard', label: 'Standard (3-5 days)', price: 4.99, days: 5 },
  { carrier: 'express', label: 'Express (1-2 days)', price: 12.99, days: 2 },
  { carrier: 'overnight', label: 'Overnight', price: 24.99, days: 1 },
];
const orderUrl = () => process.env.ORDER_SERVICE_URL || 'http://localhost:4005';
const notifUrl = () => process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4007';

@Injectable()
export class ShipmentsService {
  private readonly logger = new Logger(ShipmentsService.name);
  constructor(@InjectModel(Shipment.name) private readonly model: Model<ShipmentDocument>) {}

  rates() { return RATES; }

  private notify(userId: string, title: string, message: string) {
    // Integration: Notification Service (own teammate service) - this is what the user's long-poll receives
    return callService(`${notifUrl()}/notifications/internal`, { method: 'POST', internal: true, body: { userId, type: 'shipping', title, message } })
      .catch(() => this.logger.warn('notification failed'));
  }

  /** Integration: verifies the order with Mariam's Order Service, then marks it as shipped. */
  async create(dto: CreateShipmentDto) {
    const order: any = await callService(`${orderUrl()}/orders/${dto.orderId}`, { internal: true });
    if (order.status !== 'paid') throw new BadRequestException(`Order must be paid before shipping (current status: ${order.status})`);
    if (await this.model.exists({ orderId: dto.orderId })) throw new ConflictException('Shipment already exists for this order');
    const carrier = dto.carrier || 'standard';
    const days = RATES.find((r) => r.carrier === carrier)?.days ?? 5;
    const a = order.shippingAddress || {};
    const shipment = await this.model.create({
      orderId: dto.orderId, userId: order.userId, carrier,
      trackingNumber: 'SV' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
      destination: [a.street, a.city, a.country].filter(Boolean).join(', '),
      eta: new Date(Date.now() + days * 86400000),
      history: [{ status: 'label_created', note: 'Shipping label created', at: new Date() }],
    });
    await callService(`${orderUrl()}/orders/${dto.orderId}/status`, { method: 'PATCH', internal: true, body: { status: 'shipped' } }).catch(() => null);
    await this.notify(order.userId, 'Your order has shipped', `Order #${dto.orderId.slice(-6)} is on its way. Tracking number: ${shipment.trackingNumber}`);
    return shipment;
  }

  async updateStatus(id: string, dto: UpdateShipmentStatusDto) {
    const s = await this.model.findById(id);
    if (!s) throw new NotFoundException('Shipment not found');
    s.status = dto.status;
    s.history.push({ status: dto.status, note: dto.note || '', at: new Date() });
    await s.save();
    if (dto.status === 'delivered') await callService(`${orderUrl()}/orders/${s.orderId}/status`, { method: 'PATCH', internal: true, body: { status: 'delivered' } }).catch(() => null);
    await this.notify(s.userId, `Shipment ${dto.status.replace(/_/g, ' ')}`, `Package ${s.trackingNumber}: ${dto.note || dto.status.replace(/_/g, ' ')}`);
    return s;
  }

  async track(trackingNumber: string) {
    const s = await this.model.findOne({ trackingNumber: trackingNumber.toUpperCase() }).select('-userId').lean();
    if (!s) throw new NotFoundException('Tracking number not found');
    return s;
  }

  mine(userId: string) { return this.model.find({ userId }).sort({ createdAt: -1 }).lean(); }
  all() { return this.model.find().sort({ createdAt: -1 }).limit(100).lean(); }
}
