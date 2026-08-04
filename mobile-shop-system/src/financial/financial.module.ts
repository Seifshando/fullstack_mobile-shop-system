import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FinancialController } from './financial.controller';
import { FinancialService } from './financial.service';
import { Transaction, TransactionSchema } from './schema/transaction.schema';
import { User, UserSchema } from '../users/user.schema';
import { Sale, SaleSchema } from '../sales/sale.schema'; // 🆕 لازم عشان الجرد يحسب المبيعات في نفس الفترة
// import { Sale, SaleSchema } from 'src/sales/sale.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: User.name, schema: UserSchema },
      { name: Sale.name, schema: SaleSchema }, // 🆕
    ]),
  ],
  controllers: [FinancialController],
  providers: [FinancialService],
  exports: [FinancialService],
})
export class FinancialModule {}