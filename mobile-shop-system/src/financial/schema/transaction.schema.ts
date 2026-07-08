import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TransactionDocument = Transaction & Document;

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ type: String, required: true, enum: ['CASH_IN', 'CASH_OUT'] })
  type!: 'CASH_IN' | 'CASH_OUT'; // 👈 ضفنا !

  @Prop({ type: String, required: true, enum: ['SALES', 'SUPPLIER_PAYMENT', 'ADVANCE_PAYMENT', 'EXPENSES'] })
  category!: 'SALES' | 'SUPPLIER_PAYMENT' | 'ADVANCE_PAYMENT' | 'EXPENSES'; // 👈 ضفنا !

  @Prop({ type: Number, required: true, min: 0 })
  amount!: number; // 👈 ضفنا !

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  beneficiaryId?: Types.ObjectId; 

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  performedById!: Types.ObjectId; // 👈 ضفنا !

  @Prop({ type: String, required: true })
  reason!: string; // 👈 ضفنا !
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);