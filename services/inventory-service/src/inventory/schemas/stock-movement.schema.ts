import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class StockMovement {
  @Prop({ required: true, index: true }) productId: string;
  @Prop({ required: true, enum: ['init', 'adjust', 'reserve', 'release'] }) type: string;
  @Prop({ required: true }) delta: number;
  @Prop() orderId?: string;
  @Prop() reason?: string;
}
export type StockMovementDocument = HydratedDocument<StockMovement>;
export const StockMovementSchema = SchemaFactory.createForClass(StockMovement);
