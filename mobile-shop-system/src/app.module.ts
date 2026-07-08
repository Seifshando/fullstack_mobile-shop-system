import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductsModule } from './products/products.module';
import { SalesModule } from './sales/sales.module';
import { ReturnsModule } from './returns/returns.module';
import { PurchasesModule } from './purchases/purchases.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { FinancialModule } from './financial/financial.module';
// import { CashReceiptModule } from './cash_receipt/cash_receipt.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot( process.env.MONGO_URI || `mongodb://127.0.0.1:27017/mobile-shop`),
    ProductsModule,
    SalesModule,
    ReturnsModule,
    PurchasesModule,
    DashboardModule,
    UsersModule,
    AuthModule,
    FinancialModule,
    // CashReceiptModule,
    // هنا هنحط الـ Modules التانية لما نكريتها
  ],
})
export class AppModule {}