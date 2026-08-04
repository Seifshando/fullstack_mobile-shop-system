import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';
import { Transaction, TransactionDocument } from './schema/transaction.schema';
import { CreateAdvancedDto } from './dto/create-advance.dto';
import { CreateCashInDto } from './dto/create-cash-in.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { User, UserDocument } from 'src/users/user.schema';
import { Sale, SaleDocument } from 'src/sales/sale.schema';

@Injectable()
export class FinancialService {
  constructor(
    @InjectModel(Transaction.name)
    private transactionModel: Model<TransactionDocument>,
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    @InjectModel(Sale.name) // 🆕 محتاجينه عشان الجرد يحسب المبيعات في نفس الفترة
    private saleModel: Model<SaleDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async createAdvancePayment(dto: CreateAdvancedDto, adminId: string) {
    try {
      const employee = await this.userModel.findById(dto.employeeId).exec();
      if (!employee) {
        throw new NotFoundException('الموظف المستهدف غير موجود بالنظام!');
      }

      await this.userModel.findByIdAndUpdate(dto.employeeId, {
        $inc: { advanceBalance: dto.amount },
      }).exec();

      const transaction = await this.transactionModel.create({
        type: 'CASH_OUT',
        category: 'ADVANCE_PAYMENT',
        amount: dto.amount,
        beneficiaryId: new Types.ObjectId(dto.employeeId),
        performedById: new Types.ObjectId(adminId),
        reason: dto.reason,
      });

      return {
        message: 'تم تسجيل السلفة بنجاح، وخصمها من الخزنة وتثبيتها على الموظف 💸',
        transaction,
      };
    } catch (error) {
      throw error;
    }
  }

  // 🆕 مصروف عام مش مرتبط بموظف
  async createExpense(dto: CreateExpenseDto, adminId: string) {
    try {
      const transaction = await this.transactionModel.create({
        type: 'CASH_OUT',
        category: 'GENERAL_EXPENSE',
        amount: dto.amount,
        performedById: new Types.ObjectId(adminId),
        reason: dto.reason,
      });

      return {
        message: 'تم تسجيل المصروف وخصمه من الخزنة بنجاح 💸',
        transaction,
      };
    } catch (error) {
      throw error;
    }
  }

  async createCashIn(dto: CreateCashInDto, adminId: string) {
    try {
      const transaction = await this.transactionModel.create({
        type: 'CASH_IN',
        // 🆕 بدل ما كانت مصنفة SALES غلط (الإيداع ده مش من نظام المبيعات أصلاً)
        category: 'EXTERNAL_DEPOSIT',
        amount: dto.amount,
        source: dto.source || 'نقدي',
        performedById: new Types.ObjectId(adminId),
        reason: dto.reason,
      });

      return {
        message: 'تم تسجيل الإيداع النقدي بنجاح، وتغذية الخزنة! 💰',
        transaction,
      };
    } catch (error) {
      throw error;
    }
  }

  // 🆕 موحّدة: تقدر تعدل المبلغ و/أو السبب و/أو المصدر
  async updateTransaction(transactionId: string, dto: UpdateTransactionDto) {
    const tx = await this.transactionModel.findById(transactionId);
    if (!tx) throw new NotFoundException('الحركة المالية غير موجودة!');

    if (dto.amount !== undefined) {
      const oldAmount = tx.amount || 0;
      const numericNewAmount = Number(dto.amount);

      if (isNaN(numericNewAmount)) {
        throw new BadRequestException('يجب إدخال مبلغ صحيح!');
      }

      // لو سلفة، نعدّل رصيد الموظف بالفرق
      if (tx.category === 'ADVANCE_PAYMENT' && tx.beneficiaryId) {
        const diff = numericNewAmount - oldAmount;
        await this.userModel.findByIdAndUpdate(tx.beneficiaryId, {
          $inc: { advanceBalance: diff },
        });
      }

      tx.amount = numericNewAmount;
    }

    if (dto.reason !== undefined) {
      tx.reason = dto.reason;
    }

    if (dto.source !== undefined) {
      tx.source = dto.source;
    }

    await tx.save();

    return { message: 'تم تحديث الحركة بنجاح 🔄', transaction: tx };
  }

  async deleteTransaction(transactionId: string) {
    const tx = await this.transactionModel.findById(transactionId);
    if (!tx) throw new NotFoundException('الحركة المالية غير موجودة!');

    if (tx.category === 'ADVANCE_PAYMENT' && tx.beneficiaryId) {
      await this.userModel.findByIdAndUpdate(tx.beneficiaryId, {
        $inc: { advanceBalance: -tx.amount },
      });
    }

    await this.transactionModel.findByIdAndDelete(transactionId);

    return { message: 'تم إلغاء الحركة وحذفها بنجاح 🗑️' };
  }

  async getHistory() {
    return await this.transactionModel
      .find()
      .populate('performedById', 'name username')
      .populate('beneficiaryId', 'name username')
      .sort({ createdAt: -1 })
      .exec();
  }

  // 🆕 الجرد: يومي / أسبوعي / شهري / فترة مخصصة (بيتحدد من الفرونت بالـ startDate و endDate)
  async getReport(startDate?: string, endDate?: string) {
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

    const transactions = await this.transactionModel
      .find(dateFilter)
      .populate('performedById', 'name username')
      .populate('beneficiaryId', 'name username')
      .sort({ createdAt: -1 })
      .exec();

    const sales = await this.saleModel.find(dateFilter).exec();

    const totalSales = sales.reduce((sum, s) => sum + s.finalAmount, 0);

    const totalExternalDeposits = transactions
      .filter((t) => t.type === 'CASH_IN')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalAdvances = transactions
      .filter((t) => t.type === 'CASH_OUT' && t.category === 'ADVANCE_PAYMENT')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalGeneralExpenses = transactions
      .filter((t) => t.type === 'CASH_OUT' && t.category === 'GENERAL_EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalCashOut = totalAdvances + totalGeneralExpenses;
    const netCashMovement = totalExternalDeposits - totalCashOut;

    return {
      period: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
      summary: {
        totalSales,
        totalExternalDeposits,
        totalAdvances,
        totalGeneralExpenses,
        totalCashOut,
        netCashMovement,
        transactionsCount: transactions.length,
      },
      transactions,
    };
  }
}