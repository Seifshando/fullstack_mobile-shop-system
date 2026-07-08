import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ProductDocument = Product & Document;

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, unique: true, trim: true })
  sku!: string;

  @Prop({ required: true, min: 0 })
  purchasePrice!: number;

  @Prop({ required: true, min: 0 })
  sellingPrice!: number;

  @Prop({ required: true, min: 0, default: 0 })
  quantity!: number;
}

export const ProductSchema = SchemaFactory.createForClass(Product);