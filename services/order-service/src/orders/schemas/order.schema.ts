import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class OrderItem {
  @Prop({ required: true }) productId: string;
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) price: number;
  @Prop({ required: true }) quantity: number;
}
export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ _id: false })
export class Address {
  @Prop({ required: true }) fullName: string;
  @Prop({ required: true }) street: string;
  @Prop({ required: true }) city: string;
  @Prop({ required: true }) country: string;
  @Prop() phone?: string;
}
export const AddressSchema = SchemaFactory.createForClass(Address);

export const ORDER_STATUSES = ['pending', 'paid', 'payment_failed', 'shipped', 'delivered', 'cancelled'];

@Schema({ timestamps: true })
export class Order {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ type: [OrderItemSchema], default: [] }) items: OrderItem[];
  @Prop({ required: true }) total: number;
  @Prop({ enum: ORDER_STATUSES, default: 'pending', index: true }) status: string;
  @Prop({ type: AddressSchema, required: true }) shippingAddress: Address;
  @Prop() paymentId?: string;
}
export type OrderDocument = HydratedDocument<Order>;
export const OrderSchema = SchemaFactory.createForClass(Order);
