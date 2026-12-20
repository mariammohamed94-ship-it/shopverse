import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, unique: true, lowercase: true }) slug: string;
  @Prop({ default: '' }) description: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, index: true }) category: string;
  @Prop({ default: '' }) imageUrl: string;
  @Prop({ default: 4.5, min: 0, max: 5 }) rating: number;
  @Prop({ type: [String], default: [] }) tags: string[];
  @Prop({ default: true }) active: boolean;
}
export type ProductDocument = HydratedDocument<Product>;
export const ProductSchema = SchemaFactory.createForClass(Product);
