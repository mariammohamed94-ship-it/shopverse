import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { CreateProductDto, QueryProductsDto, UpdateProductDto } from './dto/product.dto';
import { callService } from '../common/service-client';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const img = (seed: string) => `https://picsum.photos/seed/${seed}/600/450`;

const SEED = [
  ['Wireless Noise-Cancelling Headphones', 'Electronics', 129.99, 'Over-ear Bluetooth headphones with 30h battery.', ['audio', 'wireless']],
  ['4K Action Camera', 'Electronics', 189.0, 'Waterproof 4K camera with image stabilisation.', ['camera']],
  ['Mechanical Keyboard', 'Electronics', 74.5, 'Hot-swappable RGB keyboard with tactile switches.', ['keyboard', 'gaming']],
  ['Smart Fitness Watch', 'Electronics', 99.0, 'Heart-rate, GPS and sleep tracking.', ['watch', 'fitness']],
  ['Classic Denim Jacket', 'Fashion', 59.9, 'Timeless unisex denim jacket.', ['jacket']],
  ['Running Sneakers', 'Fashion', 84.0, 'Lightweight breathable running shoes.', ['shoes', 'running']],
  ['Leather Backpack', 'Fashion', 110.0, 'Handmade leather backpack with laptop sleeve.', ['bag']],
  ['Ceramic Coffee Set', 'Home', 39.99, 'Set of 4 mugs and a pour-over dripper.', ['coffee', 'kitchen']],
  ['Scented Soy Candle', 'Home', 14.5, 'Hand-poured soy candle, 40h burn time.', ['candle']],
  ['Ergonomic Desk Lamp', 'Home', 45.0, 'Dimmable LED lamp with USB charging port.', ['lamp', 'office']],
  ['The Pragmatic Programmer', 'Books', 32.0, 'Classic guide to pragmatic software development.', ['programming']],
  ['Yoga Mat Pro', 'Sports', 29.0, 'Non-slip 6mm yoga mat with carry strap.', ['yoga']],
] as const;

@Injectable()
export class ProductsService implements OnModuleInit {
  private readonly logger = new Logger(ProductsService.name);
  constructor(@InjectModel(Product.name) private readonly model: Model<ProductDocument>) {}

  async onModuleInit() {
    if ((await this.model.countDocuments()) > 0) return;
    for (const [name, category, price, description, tags] of SEED) {
      const p = await this.model.create({ name, slug: slugify(name), category, price, description, tags: [...tags], imageUrl: img(slugify(name)), rating: +(4 + Math.random()).toFixed(1) });
      this.registerStock(String(p._id), 25 + Math.floor(Math.random() * 50));
    }
    this.logger.log(`Seeded ${SEED.length} products`);
  }

  /** Integration: tell the Inventory Service (same team, Lina) to create a stock record. Retries because services start in any order. */
  async registerStock(productId: string, quantity: number, attempt = 1): Promise<void> {
    const url = `${process.env.INVENTORY_SERVICE_URL || 'http://localhost:4002'}/inventory/init`;
    try {
      await callService(url, { method: 'POST', internal: true, body: { productId, quantity } });
    } catch (e) {
      if (attempt < 8) setTimeout(() => this.registerStock(productId, quantity, attempt + 1), 4000 * attempt);
      else this.logger.warn(`Could not register stock for ${productId}`);
    }
  }

  async findAll(q: QueryProductsDto) {
    const filter: any = { active: true };
    if (q.category) filter.category = q.category;
    if (q.search) filter.name = { $regex: q.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const page = q.page || 1, limit = q.limit || 12;
    const [items, total] = await Promise.all([
      this.model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async categories() {
    const rows = await this.model.aggregate([{ $match: { active: true } }, { $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
    return rows.map((r) => ({ name: r._id, count: r.count }));
  }

  async findOne(id: string) {
    const p = await this.model.findById(id).lean();
    if (!p) throw new NotFoundException('Product not found');
    return p;
  }

  async create(dto: CreateProductDto) {
    const { initialStock, ...rest } = dto;
    const p = await this.model.create({ ...rest, slug: slugify(dto.name) + '-' + Date.now().toString(36), imageUrl: dto.imageUrl || img(slugify(dto.name)) });
    this.registerStock(String(p._id), initialStock ?? 0);
    return p;
  }

  async update(id: string, dto: UpdateProductDto) {
    const { initialStock, ...rest } = dto;
    const p = await this.model.findByIdAndUpdate(id, rest, { new: true }).lean();
    if (!p) throw new NotFoundException('Product not found');
    return p;
  }

  async remove(id: string) {
    const p = await this.model.findByIdAndUpdate(id, { active: false }, { new: true });
    if (!p) throw new NotFoundException('Product not found');
    return { deleted: true, id };
  }
}
