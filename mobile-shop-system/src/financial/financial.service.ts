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
import { User, UserDocument } from 'src/users/user.schema';

@Injectable()
export class FinancialService {
  constructor(
    @InjectModel(Transaction.name)
    private transactionModel: Model<TransactionDocument>,
    @InjectModel(User.name) // 🎯 التعديل الصح لحقن الموديل بدون مشاكل
    private userModel: Model<UserDocument>,
    @InjectConnection() private readonly connection: Connection, // 🔒 للعمليات المعقدة (Transactions)
  ) {}
async createAdvancePayment(dto: CreateAdvancedDto, adminId: string) {
    try {
      // 1. التأكد أولاً أن الموظف موجود بالسيستم قبل صرف أي قرش
      const employee = await this.userModel.findById(dto.employeeId).exec();
      if (!employee) {
        throw new NotFoundException('الموظف المستهدف غير موجود بالنظام!');
      }

      // 2. تحديث رصيد السلف للموظف أولاً
      await this.userModel.findByIdAndUpdate(dto.employeeId, {
        $inc: { advanceBalance: dto.amount },
      }).exec();

      // 3. تسجيل حركة الصرف بالتفصيل في جدول الحركات المالية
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

  async createCashIn(dto: CreateCashInDto, adminId: string) {
    try {
      const transaction = await this.transactionModel.create({
        type: 'CASH_IN',
        category: 'SALES', // أو أي تصنيف إيداع آخر حسب الحركة
        amount: dto.amount,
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

  // أضف هذه الدوال داخل FinancialService
async updateTransaction(transactionId: string, newAmount: number) {
  const session = await this.connection.startSession();
  session.startTransaction();

  try {
    const tx = await this.transactionModel.findById(transactionId).session(session);
    if (!tx) throw new NotFoundException('الحركة المالية غير موجودة!');

    // إذا كانت سلفة، نعدل رصيد الموظف (الفرق بين المبلغ القديم والجديد)
    if (tx.category === 'ADVANCE_PAYMENT' && tx.beneficiaryId) {
      const diff = newAmount - tx.amount;
      await this.userModel.findByIdAndUpdate(tx.beneficiaryId, {
        $inc: { advanceBalance: diff }
      }, { session });
    }

    tx.amount = newAmount;
    await tx.save({ session });

    await session.commitTransaction();
    return { message: 'تم تحديث الحركة بنجاح 🔄' };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async deleteTransaction(transactionId: string) {
  const session = await this.connection.startSession();
  session.startTransaction();

  try {
    const tx = await this.transactionModel.findById(transactionId).session(session);
    if (!tx) throw new NotFoundException('الحركة المالية غير موجودة!');

    // إذا كانت سلفة، نصفر قيمتها من رصيد الموظف
    if (tx.category === 'ADVANCE_PAYMENT' && tx.beneficiaryId) {
      await this.userModel.findByIdAndUpdate(tx.beneficiaryId, {
        $inc: { advanceBalance: -tx.amount }
      }, { session });
    }

    await this.transactionModel.findByIdAndDelete(transactionId).session(session);
    await session.commitTransaction();
    return { message: 'تم إلغاء الحركة وحذفها بنجاح 🗑️' };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

  // 📜 جلب سجل الخزنة بالكامل لعرضه في الفرونت إند
  async getHistory() {
    return await this.transactionModel
      .find()
      .populate('performedById', 'name username') // جلب بيانات الآدمن/الكاشير اللي عمل الحركة
      .populate('beneficiaryId', 'name username') // جلب بيانات الموظف (لو سلفة)
      .sort({ createdAt: -1 }) // من الأحدث للأقدم
      .exec();
  }
}
