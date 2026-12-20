import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/** Log of outbound webhooks sent to the Order Service (delivery attempts + result). */
@Schema({ timestamps: true })
export class WebhookDelivery {
  @Prop({ required: true, index: true }) paymentId: string;
  @Prop({ required: true }) target: string;
  @Prop({ required: true }) event: string;
  @Prop({ default: 0 }) attempts: number;
  @Prop({ enum: ['pending', 'delivered', 'failed'], default: 'pending' }) status: string;
  @Prop() lastError?: string;
}
export type WebhookDeliveryDocument = HydratedDocument<WebhookDelivery>;
export const WebhookDeliverySchema = SchemaFactory.createForClass(WebhookDelivery);
