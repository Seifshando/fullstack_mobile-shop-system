import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TransactionDocument = Transaction & Document;

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ type: String, required: true, enum: ['CASH_IN', 'CASH_OUT'] })
  type!: 'CASH_IN' | 'CASH_OUT';

  // 🆕 أضفنا EXTERNAL_DEPOSIT (إيداع مش له علاقة بالمبيعات) و GENERAL_EXPENSE (مصروف عام مش سلفة)
  @Prop({
    type: String,
    required: true,
    enum: [
      'SALES',
      'SUPPLIER_PAYMENT',
      'ADVANCE_PAYMENT',
      'EXPENSES',
      'EXTERNAL_DEPOSIT',
      'GENERAL_EXPENSE',
    ],
  })
  category!:
    | 'SALES'
    | 'SUPPLIER_PAYMENT'
    | 'ADVANCE_PAYMENT'
    | 'EXPENSES'
    | 'EXTERNAL_DEPOSIT'
    | 'GENERAL_EXPENSE';

  @Prop({ type: Number, required: true, min: 0 })
  amount!: number;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  beneficiaryId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  performedById!: Types.ObjectId;

  @Prop({ type: String, required: true })
  reason!: string;

  // 🆕 مصدر الإيداع (نقدي / انستاباي / فودافون كاش / تاني) - اختياري
  @Prop({ type: String, required: false })
  source?: string;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);