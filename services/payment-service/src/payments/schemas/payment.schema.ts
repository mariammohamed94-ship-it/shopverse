import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class Payment {
  @Prop({ required: true, index: true }) orderId: string;
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, min: 0 }) amount: number;
  @Prop({ default: 'USD' }) currency: string;
  @Prop({ enum: ['requires_payment', 'processing', 'succeeded', 'failed'], default: 'requires_payment' }) status: string;
  @Prop() cardLast4?: string;
  @Prop() cardHolder?: string;
  @Prop({ type: [String], default: [] }) processedEvents: string[];
}
export type PaymentDocument = HydratedDocument<Payment>;
export const PaymentSchema = SchemaFactory.createForClass(Payment);
