import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { StockItem, StockItemDocument } from './schemas/stock-item.schema';
import { StockMovement, StockMovementDocument } from './schemas/stock-movement.schema';
import { StockEventsService } from './stock-events.service';
import { InitStockDto, ReserveStockDto, SetStockDto } from './dto/inventory.dto';
import { callService } from '../common/service-client';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);
  constructor(
    @InjectModel(StockItem.name) private readonly items: Model<StockItemDocument>,
    @InjectModel(StockMovement.name) private readonly movements: Model<StockMovementDocument>,
    private readonly events: StockEventsService,
  ) {}

  list() { return this.items.find().sort({ quantity: 1 }).lean(); }

  async get(productId: string) {
    const item = await this.items.findOne({ productId }).lean();
    if (!item) throw new NotFoundException('No stock record for product');
    return { productId, quantity: item.quantity, inStock: item.quantity > 0, lowStock: item.quantity <= item.lowStockThreshold };
  }

  /** Called by the Product Service (internal key) - only creates the record when absent. */
  async init(dto: InitStockDto) {
    const existing = await this.items.findOne({ productId: dto.productId });
    if (existing) return existing;
    const item = await this.items.create({ productId: dto.productId, quantity: dto.quantity });
    await this.movements.create({ productId: dto.productId, type: 'init', delta: dto.quantity, reason: 'product created' });
    this.events.publish({ productId: dto.productId, quantity: item.quantity, reason: 'init' });
    return item;
  }

  async set(productId: string, dto: SetStockDto) {
    const before = await this.items.findOne({ productId });
    const item = await this.items.findOneAndUpdate(
      { productId },
      { $set: { quantity: dto.quantity, ...(dto.lowStockThreshold !== undefined ? { lowStockThreshold: dto.lowStockThreshold } : {}) } },
      { new: true, upsert: true },
    );
    await this.movements.create({ productId, type: 'adjust', delta: dto.quantity - (before?.quantity ?? 0), reason: 'admin adjustment' });
    this.events.publish({ productId, quantity: item.quantity, reason: 'adjust' });
    await this.checkLow(item);
    return item;
  }

  /** Called by the Order Service (Mariam) when an order is placed. All-or-nothing. */
  async reserve(dto: ReserveStockDto) {
    const done: { productId: string; quantity: number }[] = [];
    try {
      for (const line of dto.items) {
        const updated = await this.items.findOneAndUpdate(
          { productId: line.productId, quantity: { $gte: line.quantity } },
          { $inc: { quantity: -line.quantity } },
          { new: true },
        );
        if (!updated) throw new ConflictException(`Insufficient stock for product ${line.productId}`);
        done.push(line);
        await this.movements.create({ productId: line.productId, type: 'reserve', delta: -line.quantity, orderId: dto.orderId });
        this.events.publish({ productId: line.productId, quantity: updated.quantity, reason: 'reserve' });
        await this.checkLow(updated);
      }
    } catch (e) {
      for (const d of done) await this.restock(d.productId, d.quantity, dto.orderId, 'rollback');
      throw e;
    }
    return { reserved: true, orderId: dto.orderId };
  }

  /** Releases stock reserved for an order (cancelled or failed payment). Idempotent. */
  async release(orderId: string) {
    if (await this.movements.exists({ orderId, type: 'release' })) return { released: false, reason: 'already released' };
    const reserved = await this.movements.find({ orderId, type: 'reserve' });
    for (const m of reserved) await this.restock(m.productId, -m.delta, orderId, 'order released');
    return { released: true, lines: reserved.length };
  }

  private async restock(productId: string, qty: number, orderId: string, reason: string) {
    const updated = await this.items.findOneAndUpdate({ productId }, { $inc: { quantity: qty } }, { new: true });
    await this.movements.create({ productId, type: 'release', delta: qty, orderId, reason });
    if (updated) this.events.publish({ productId, quantity: updated.quantity, reason: 'release' });
  }

  /** Integration: notify the Notification Service (Ahmed) when stock is low. */
  private async checkLow(item: StockItemDocument) {
    if (item.quantity > item.lowStockThreshold) return;
    try {
      await callService(`${process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4007'}/notifications/internal`, {
        method: 'POST', internal: true,
        body: { userId: 'admin', type: 'low_stock', title: 'Low stock alert', message: `Product ${item.productId} has only ${item.quantity} units left.` },
      });
    } catch (e) { this.logger.warn('Low-stock notification failed'); }
  }
}
