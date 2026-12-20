import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cart, CartDocument } from './schemas/cart.schema';
import { AddItemDto, UpdateItemDto } from './dto/cart.dto';
import { CartGateway } from './cart.gateway';
import { callService } from '../common/service-client';

@Injectable()
export class CartService {
  constructor(@InjectModel(Cart.name) private readonly model: Model<CartDocument>, private readonly gateway: CartGateway) {}

  private view(cart: CartDocument | null, userId: string) {
    const items = cart?.items ?? [];
    const total = +items.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2);
    return { userId, items, itemCount: items.reduce((s, i) => s + i.quantity, 0), total };
  }
  private async push(cart: CartDocument, userId: string) {
    const v = this.view(cart, userId);
    this.gateway.emitCart(userId, v); // real-time broadcast to all tabs/devices of the user
    return v;
  }

  async get(userId: string) { return this.view(await this.model.findOne({ userId }), userId); }

  /** Integration: product data (name/price/image) comes from Lina's Product Service. */
  async addItem(userId: string, dto: AddItemDto) {
    const product: any = await callService(`${process.env.PRODUCT_SERVICE_URL || 'http://localhost:4001'}/products/${dto.productId}`);
    const cart = (await this.model.findOne({ userId })) || new this.model({ userId, items: [] });
    const existing = cart.items.find((i) => i.productId === dto.productId);
    if (existing) { existing.quantity = Math.min(20, existing.quantity + dto.quantity); existing.price = product.price; }
    else cart.items.push({ productId: dto.productId, name: product.name, price: product.price, imageUrl: product.imageUrl, quantity: dto.quantity });
    await cart.save();
    return this.push(cart, userId);
  }

  async updateItem(userId: string, productId: string, dto: UpdateItemDto) {
    const cart = await this.model.findOne({ userId });
    const item = cart?.items.find((i) => i.productId === productId);
    if (!cart || !item) throw new NotFoundException('Item not in cart');
    item.quantity = dto.quantity;
    await cart.save();
    return this.push(cart, userId);
  }

  async removeItem(userId: string, productId: string) {
    const cart = await this.model.findOne({ userId });
    if (!cart) throw new NotFoundException('Cart is empty');
    cart.items = cart.items.filter((i) => i.productId !== productId) as any;
    await cart.save();
    return this.push(cart, userId);
  }

  async clear(userId: string) {
    const cart = (await this.model.findOne({ userId })) || new this.model({ userId });
    cart.items = [] as any;
    await cart.save();
    return this.push(cart, userId);
  }
}
