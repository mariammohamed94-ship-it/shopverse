import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const SHIPMENT_STATUSES = ['label_created', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'];

@Schema({ _id: false })
export class TrackingEvent {
  @Prop({ required: true }) status: string;
  @Prop({ default: '' }) note: string;
  @Prop({ default: () => new Date() }) at: Date;
}
export const TrackingEventSchema = SchemaFactory.createForClass(TrackingEvent);

@Schema({ timestamps: true })
export class Shipment {
  @Prop({ required: true, unique: true, index: true }) orderId: string;
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, unique: true, index: true }) trackingNumber: string;
  @Prop({ default: 'standard' }) carrier: string;
  @Prop({ enum: SHIPMENT_STATUSES, default: 'label_created' }) status: string;
  @Prop() destination: string;
  @Prop() eta: Date;
  @Prop({ type: [TrackingEventSchema], default: [] }) history: TrackingEvent[];
}
export type ShipmentDocument = HydratedDocument<Shipment>;
export const ShipmentSchema = SchemaFactory.createForClass(Shipment);
