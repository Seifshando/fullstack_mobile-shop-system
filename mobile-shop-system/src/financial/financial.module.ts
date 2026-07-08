import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FinancialController } from './financial.controller';
import { FinancialService } from './financial.service';
import { Transaction, TransactionSchema } from './schema/transaction.schema';
import { UserSchema } from '../users/user.schema'; // 👈 حط مسار الـ UserSchema الحقيقي بتاع مشروعك هنا

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: 'User', schema: UserSchema }, // عشان السيرفيس تقدر تعدل على الـ advanceBalance للموظف
    ]),
  ],
  controllers: [FinancialController],
  providers: [FinancialService],
  exports: [FinancialService],
})
export class FinancialModule {}
