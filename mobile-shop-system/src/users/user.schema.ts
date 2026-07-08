import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  username!: string;

  @Prop({ required: true })
  passwordHash!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({
    required: true,
    enum: ['ADMIN', 'CASHIER', 'EMPLOYEE'],
    default: 'EMPLOYEE',
  })
  role!: string;

  // 🎯 الحقول المالية الجديدة
  @Prop({ type: Number, required: true, default: 0 })
  baseSalary!: number; // المرتب الأساسي

  @Prop({ type: Number, required: true, default: 0 })
  advanceBalance!: number; // رصيد السلف الحالي

  @Prop({ type: Number, required: true, default: 0 })
  totalSales!: number; // إجمالي مبيعات المندوب
}

export const UserSchema = SchemaFactory.createForClass(User);