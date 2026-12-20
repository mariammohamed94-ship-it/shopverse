import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderDocument } from './schemas/order.schema';
import { CreateOrderDto, PaymentWebhookDto, UpdateStatusDto } from './dto/order.dto';
import { callService } from '../common/service-client';
import { AuthUser } from '../common/current-user.decorator';

const url = (envName: string, fallback: string) => process.env[envName] || fallback;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  constructor(@InjectModel(Order.name) private readonly model: Model<OrderDocument>) {}

  private notify(userId: string, type: string, title: string, message: string) {
    // Integration: Notification Service (Ahmed). Failures never break the order flow.
    return callService(`${url('NOTIFICATION_SERVICE_URL', 'http://localhost:4007')}/notifications/internal`, {
      method: 'POST', internal: true, body: { userId, type, title, message },
    }).catch(() => this.logger.warn('notification failed'));
  }

  /**
   * Checkout flow:
   * 1. read the user's cart (Cart Service - Nosaiba)  2. reserve stock (Inventory Service - Lina)
   * 3. save the order  4. clear the cart  5. create a payment intent (Payment Service)  6. notify the user
   */
  async create(user: AuthUser, token: string, dto: CreateOrderDto) {
    const cart: any = await callService(`${url('CART_SERVICE_URL', 'http://localhost:4003')}/cart`, { token });
    if (!cart.items?.length) throw new BadRequestException('Your cart is empty');
    const total = +cart.items.reduce((s: number, i: any) => s + i.price * i.quantity, 0).toFixed(2);

    const order = await this.model.create({
      userId: user.sub, total, shippingAddress: dto.shippingAddress,
      items: cart.items.map((i: any) => ({ productId: i.productId, name: i.name, price: i.price, quantity: i.quantity })),
    });
    const id = String(order._id);
    try {
      await callService(`${url('INVENTORY_SERVICE_URL', 'http://localhost:4002')}/inventory/reserve`, {
        method: 'POST', internal: true, body: { orderId: id, items: cart.items.map((i: any) => ({ productId: i.productId, quantity: i.quantity })) },
      });
    } catch (e) {
      await this.model.findByIdAndUpdate(id, { status: 'cancelled' });
      throw e; // 409 when stock is insufficient
    }
    let payment: any = null;
    try {
      payment = await callService(`${url('PAYMENT_SERVICE_URL', 'http://localhost:4006')}/payments`, {
        method: 'POST', internal: true, body: { orderId: id, userId: user.sub, amount: total },
      });
      order.paymentId = String(payment._id);
      await order.save();
    } catch (e) {
      await this.release(id);
      await this.model.findByIdAndUpdate(id, { status: 'cancelled' });
      throw e;
    }
    await callService(`${url('CART_SERVICE_URL', 'http://localhost:4003')}/cart`, { method: 'DELETE', token }).catch(() => null);
    await this.notify(user.sub, 'order_created', 'Order placed', `Order #${id.slice(-6)} for $${total} was created. Complete the payment to confirm it.`);
    return { order, payment };
  }

  private release(orderId: string) {
    return callService(`${url('INVENTORY_SERVICE_URL', 'http://localhost:4002')}/inventory/release`, { method: 'POST', internal: true, body: { orderId } }).catch(() => null);
  }

  list(user: AuthUser, all = false) {
    const filter = user.role === 'admin' && all ? {} : { userId: user.sub };
    return this.model.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  }

  async findOne(id: string, user: AuthUser) {
    const order = await this.model.findById(id).lean();
    if (!order) throw new NotFoundException('Order not found');
    if (user.role === 'customer' && order.userId !== user.sub) throw new ForbiddenException('Not your order');
    return order;
  }

  async cancel(id: string, user: AuthUser) {
    const order = await this.model.findById(id);
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== user.sub && user.role === 'customer') throw new ForbiddenException('Not your order');
    if (!['pending', 'payment_failed'].includes(order.status)) throw new BadRequestException(`Cannot cancel an order that is ${order.status}`);
    order.status = 'cancelled';
    await order.save();
    await this.release(id);
    await this.notify(order.userId, 'order_cancelled', 'Order cancelled', `Order #${id.slice(-6)} was cancelled.`);
    return order;
  }

  async setStatus(id: string, dto: UpdateStatusDto) {
    const order = await this.model.findByIdAndUpdate(id, { status: dto.status }, { new: true });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  /** WEBHOOK receiver: called by the Payment Service when the payment provider confirms/denies a payment. Idempotent. */
  async handlePaymentWebhook(dto: PaymentWebhookDto) {
    const order = await this.model.findById(dto.orderId);
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== 'pending' && order.status !== 'payment_failed') return { received: true, ignored: true, status: order.status };
    if (dto.event === 'payment.succeeded') {
      order.status = 'paid';
      await order.save();
      await this.notify(order.userId, 'payment_succeeded', 'Payment received', `Payment for order #${dto.orderId.slice(-6)} succeeded. We are preparing your shipment.`);
    } else {
      order.status = 'payment_failed';
      await order.save();
      await this.notify(order.userId, 'payment_failed', 'Payment failed', `Payment for order #${dto.orderId.slice(-6)} failed. You can retry or cancel the order.`);
    }
    return { received: true, status: order.status };
  }

  /** Public aggregated statistics (used by the ISR page /store-stats). */
  async stats() {
    const rows = await this.model.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$total' } } }]);
    const by: Record<string, number> = {};
    let revenue = 0, orders = 0;
    for (const r of rows) { by[r._id] = r.count; orders += r.count; if (['paid', 'shipped', 'delivered'].includes(r._id)) revenue += r.revenue; }
    return { totalOrders: orders, byStatus: by, revenue: +revenue.toFixed(2), generatedAt: new Date().toISOString() };
  }
}
