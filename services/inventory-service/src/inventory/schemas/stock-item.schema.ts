import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class StockItem {
  @Prop({ required: true, unique: true, index: true }) productId: string;
  @Prop({ required: true, min: 0, default: 0 }) quantity: number;
  @Prop({ default: 5 }) lowStockThreshold: number;
}
export type StockItemDocument = HydratedDocument<StockItem>;
export const StockItemSchema = SchemaFactory.createForClass(StockItem);
