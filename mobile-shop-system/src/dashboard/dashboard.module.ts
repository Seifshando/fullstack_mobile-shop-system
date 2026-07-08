import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Sale, SaleSchema } from '../sales/sale.schema';
import { Product, ProductSchema } from '../products/product.schema';
import { Return, ReturnSchema } from '../returns/return.schema';
import {
  Transaction,
  TransactionSchema,
} from '../financial/schema/transaction.schema'; // 👈 استيراد الاسكيما هنا

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Sale.name, schema: SaleSchema },
      { name: Product.name, schema: ProductSchema },
      { name: Return.name, schema: ReturnSchema },
      { name: Transaction.name, schema: TransactionSchema }, // 👈 ضفناها هنا عشان السيرفيس تقراها بدون إيرور
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
