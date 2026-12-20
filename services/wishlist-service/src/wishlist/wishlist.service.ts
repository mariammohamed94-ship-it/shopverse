import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Wishlist, WishlistDocument } from './schemas/wishlist.schema';
import { callService } from '../common/service-client';

@Injectable()
export class WishlistService {
  constructor(@InjectModel(Wishlist.name) private readonly model: Model<WishlistDocument>) {}

  async get(userId: string) {
    const w = await this.model.findOne({ userId }).lean();
    return { userId, items: w?.items ?? [] };
  }

  /** Integration: product snapshot comes from the Product Service (Lina). */
  async add(userId: string, productId: string) {
    const product: any = await callService(`${process.env.PRODUCT_SERVICE_URL || 'http://localhost:4001'}/products/${productId}`);
    const w = (await this.model.findOne({ userId })) || new this.model({ userId, items: [] });
    if (w.items.some((i) => i.productId === productId)) throw new ConflictException('Already in wishlist');
    w.items.push({ productId, name: product.name, price: product.price, imageUrl: product.imageUrl, addedAt: new Date() });
    await w.save();
    return { userId, items: w.items };
  }

  async remove(userId: string, productId: string) {
    const w = await this.model.findOne({ userId });
    if (!w) throw new NotFoundException('Wishlist is empty');
    w.items = w.items.filter((i) => i.productId !== productId) as any;
    await w.save();
    return { userId, items: w.items };
  }

  /** Moves an item into the cart through the Cart Service (same teammate) and removes it from the wishlist. */
  async moveToCart(userId: string, productId: string, token: string, quantity = 1) {
    const w = await this.model.findOne({ userId });
    if (!w?.items.some((i) => i.productId === productId)) throw new NotFoundException('Item not in wishlist');
    const cart = await callService(`${process.env.CART_SERVICE_URL || 'http://localhost:4003'}/cart/items`, { method: 'POST', token, body: { productId, quantity } });
    await this.remove(userId, productId);
    return { moved: true, cart };
  }

  /** Public aggregation: most wishlisted products across all users. */
  async trending(limit = 8) {
    return this.model.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.productId', name: { $first: '$items.name' }, price: { $first: '$items.price' }, imageUrl: { $first: '$items.imageUrl' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
      { $project: { _id: 0, productId: '$_id', name: 1, price: 1, imageUrl: 1, count: 1 } },
    ]);
  }
}
