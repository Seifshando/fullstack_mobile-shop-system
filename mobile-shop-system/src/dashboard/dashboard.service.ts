import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Sale, SaleDocument } from '../sales/sale.schema';
import { Product, ProductDocument } from '../products/product.schema';
import { Return, ReturnDocument } from '../returns/return.schema';
import {
  Transaction,
  TransactionDocument,
} from '../financial/schema/transaction.schema';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Sale.name) private saleModel: Model<SaleDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(Return.name) private returnModel: Model<ReturnDocument>,
    @InjectModel(Transaction.name)
    private transactionModel: Model<TransactionDocument>,
  ) {}

  async getSummary(startDate?: string, endDate?: string) {
    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        dateFilter.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.createdAt.$lte = end;
      }
    }

    const sales = await this.saleModel.find(dateFilter).exec();
    const returns = await this.returnModel.find(dateFilter).exec();
    const products = await this.productModel.find().exec();
    const transactions = await this.transactionModel.find(dateFilter).exec();

    const totalSalesAmount = sales.reduce(
      (sum, sale) => sum + sale.finalAmount,
      0,
    );

    // 🆕 قسّمنا السلف عن المصروف العام عشان يبقى واضح في التقرير
    const totalAdvancesAmount = transactions
      .filter((t) => t.type === 'CASH_OUT' && t.category === 'ADVANCE_PAYMENT')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalGeneralExpensesAmount = transactions
      .filter((t) => t.type === 'CASH_OUT' && t.category === 'GENERAL_EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    // 🆕 إجمالي كل حركات الصرف (سلف + مصاريف عامة) عشان الحسبة الرئيسية تبقى صح
    const totalCashOutAmount = totalAdvancesAmount + totalGeneralExpensesAmount;

    const totalExternalDepositAmount = transactions
      .filter((t) => t.type === 'CASH_IN')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalStockValue = products.reduce(
      (sum, prod) => sum + prod.quantity * prod.purchasePrice,
      0,
    );
    const totalStockQuantity = products.reduce(
      (sum, prod) => sum + prod.quantity,
      0,
    );

    let totalNetProfit = 0;
    sales.forEach((sale) => {
      sale.items.forEach((item) => {
        const productInfo = products.find(
          (p) => p._id.toString() === item.productId.toString(),
        );
        if (productInfo) {
          const itemCost = productInfo.purchasePrice * item.quantity;
          const itemRevenue = item.price * item.quantity;
          totalNetProfit += itemRevenue - itemCost;
        }
      });
      totalNetProfit -= sale.discount;
    });

    const sellerReport: { [key: string]: number } = {};
    sales.forEach((sale) => {
      if (sale.sellerName) {
        sellerReport[sale.sellerName] =
          (sellerReport[sale.sellerName] || 0) + sale.finalAmount;
      }
    });

    const sellersPerformance = Object.keys(sellerReport)
      .map((name) => ({
        sellerName: name,
        totalSales: sellerReport[name],
      }))
      .sort((a, b) => b.totalSales - a.totalSales);

    const totalRefunded = returns.reduce((sum, r) => sum + r.refundAmount, 0);

    return {
      filterApplied: {
        startDate: startDate || 'All Time',
        endDate: endDate || 'All Time',
      },
      financials: {
        totalSalesRevenue: totalSalesAmount,
        totalAdvancesPaid: totalAdvancesAmount,
        totalGeneralExpenses: totalGeneralExpensesAmount, // 🆕
        totalCashOut: totalCashOutAmount, // 🆕
        totalExternalDeposit: totalExternalDepositAmount,

        // 🧮 عدّلنا الحسبة عشان تخصم المصروف العام كمان مش السلف بس
        totalCashInHand:
          totalSalesAmount + totalExternalDepositAmount - totalCashOutAmount,

        totalNetProfit: Math.max(0, totalNetProfit),
        totalStockValue: totalStockValue,
      },
      inventory: {
        totalItemsInStock: totalStockQuantity,
        distinctProductsCount: products.length,
      },
      returnsSummary: {
        totalReturnsCount: returns.length,
        totalRefundedAmount: totalRefunded,
      },
      sellersPerformance,
    };
  }
}