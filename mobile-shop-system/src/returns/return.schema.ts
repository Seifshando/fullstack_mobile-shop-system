import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ReturnDocument = Return & Document;

@Schema({ timestamps: true })
export class Return {
  @Prop({ required: true, unique: true })
  returnNumber!: string; // رقم حركة المرتجع (مثلاً: RET-1717882400)

  @Prop({ required: true })
  invoiceNumber!: string; // رقم الفاتورة الأصلية اللي بيرجع منها

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId!: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  quantity!: number; // الكمية المرتجعة

  @Prop({ required: true, min: 0 })
  refundAmount!: number; // المبلغ اللي هيرجع للزبون
}

export const ReturnSchema = SchemaFactory.createForClass(Return);