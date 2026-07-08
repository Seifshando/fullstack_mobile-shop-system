import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SaleDocument = Sale & Document;

@Schema({ timestamps: true })
export class Sale {
  @Prop({ required: true, unique: true })
  invoiceNumber!: string;

  @Prop([
    {
      productId: { type: Types.ObjectId, ref: 'Product', required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true },
    },
  ])
  items!: Array<{ productId: Types.ObjectId; quantity: number; price: number }>;

  @Prop({ required: true, default: 0 })
  totalAmount!: number;

  @Prop({ default: 0 })
  discount!: number;

  @Prop({ required: true, default: 0 })
  finalAmount!: number;

  // 🎯 التعديل الجوهري: ربط الفاتورة بمعرف الموظف الفريد في السيستم
  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  sellerId?: Types.ObjectId;

  @Prop({ required: true }) // للاحتياط وعرض الاسم مباشرة بدون Populate
  sellerName!: string;
}

export const SaleSchema = SchemaFactory.createForClass(Sale);