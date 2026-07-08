import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PurchaseDocument = Purchase & Document;

@Schema({ timestamps: true })
export class Purchase {
  @Prop({ required: true, unique: true })
  purchaseNumber!: string; // رقم حركة الشراء (مثلاً: PUR-1717882400)

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId!: Types.ObjectId; // المنتج اللي بنشتريه

  @Prop({ required: true, min: 1 })
  quantity!: number; // الكمية المشطراة جديدة

  @Prop({ required: true, min: 0 })
  purchasePrice!: number; // سعر الشراء للقطعة الواحدة في الفاتورة دي

  @Prop({ required: true, min: 0 })
  totalCost!: number; // الإجمالي (الكمية × سعر الشراء)

  @Prop({ trim: true })
  supplierName?: string; // اسم المورد (اختياري)
}

export const PurchaseSchema = SchemaFactory.createForClass(Purchase);