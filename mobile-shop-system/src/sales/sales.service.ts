import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Sale, SaleDocument } from './sale.schema';
import { Product, ProductDocument } from '../products/product.schema';
import { UserDocument } from '../users/user.schema'; // 🎯 قمت باستيراد موديل الموظفين/المستخدمين هنا
import { CreateSaleDto } from './dto/create-sale.dto';

@Injectable()
export class SalesService {
  constructor(
    @InjectModel(Sale.name) private saleModel: Model<SaleDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel('User') private userModel: Model<UserDocument>, // 🎯 حقن موديل الموظفين لتحديث حساباتهم المالية
  ) {}

  async create(createSaleDto: CreateSaleDto): Promise<Sale> {
    const { items, discount, sellerId, sellerName } = createSaleDto;

    let totalAmount = 0;
    const itemsWithPrices: Array<{
      productId: Types.ObjectId;
      quantity: number;
      price: number;
    }> = [];

    // 1. المرور على المنتجات والتحقق منها وتحديث المخزن
    for (const item of items) {
      const product = await this.productModel.findById(item.productId);

      if (!product) {
        throw new NotFoundException(
          `المنتج ذو المعرف ${item.productId} غير موجود بالسيستم!`,
        );
      }

      if (product.quantity < item.quantity) {
        throw new BadRequestException(
          `الكمية المتاحة من ${product.name} هي (${product.quantity}) فقط، ولا تكفي لبيع (${item.quantity}) قطعة!`,
        );
      }

      const itemPrice = item.price;
      totalAmount += itemPrice * item.quantity;

      itemsWithPrices.push({
        productId: new Types.ObjectId(product._id as unknown as string),
        quantity: item.quantity,
        price: itemPrice,
      });

      product.quantity -= item.quantity;
      await product.save();
    }

    const finalDiscount = discount || 0;
    if (finalDiscount > totalAmount) {
      throw new BadRequestException(
        `قيمة الخصم (${finalDiscount}) لا يمكن أن تكون أكبر من إجمالي الفاتورة (${totalAmount})!`,
      );
    }
    const finalAmount = totalAmount - finalDiscount;
    const invoiceNumber = `INV-${Date.now()}`;

    const newSale = new this.saleModel({
      invoiceNumber,
      items: itemsWithPrices,
      totalAmount,
      discount: finalDiscount,
      finalAmount,
      sellerId: new Types.ObjectId(sellerId),
      sellerName,
    });

    const savedSale = await newSale.save();

    // 🎯 تحديث الحسابات المالية للموظف: زيادة إجمالي مبيعاته بقيمة الفاتورة الفعلي
    if (sellerId) {
      await this.userModel.findByIdAndUpdate(sellerId, {
        $inc: { totalSales: finalAmount } // يتم زيادة حقل إجمالي المبيعات تلقائياً بقيمة الفاتورة
      });
    }

    return savedSale;
  }

  async findAll(): Promise<Sale[]> {
    return await this.saleModel.find().populate('items.productId').exec();
  }

  async findOne(id: string): Promise<Sale> {
    const sale = await this.saleModel
      .findById(id)
      .populate('items.productId')
      .exec();
    if (!sale) {
      throw new NotFoundException(`الفاتورة ذات المعرف ${id} غير موجودة!`);
    }
    return sale;
  }

  async update(id: string, updateSaleDto: any): Promise<Sale> {
    const sale = await this.saleModel.findById(id).exec();
    if (!sale) {
      throw new NotFoundException(`الفاتورة ذات المعرف ${id} غير موجودة!`);
    }

    // حفظ القيمة القديمة للفاتورة لتعديل حسابات الموظف لاحقاً
    const oldFinalAmount = sale.finalAmount;
    const oldSellerId = sale.sellerId;

    if (updateSaleDto.items) {
      // 1. إرجاع الكميات القديمة للمخزن مؤقتاً
      for (const item of sale.items) {
        const product = await this.productModel.findById(item.productId);
        if (product) {
          product.quantity += item.quantity;
          await product.save();
        }
      }

      // 2. تطبيق الحسبة بالأسعار المحدثة من التعديل
      let totalAmount = 0;
      const itemsWithPrices: Array<{
        productId: any;
        quantity: number;
        price: number;
      }> = [];

      for (const item of updateSaleDto.items) {
        const product = await this.productModel.findById(item.productId);
        if (!product) {
          throw new NotFoundException(`المنتج ذو المعرف ${item.productId} غير موجود!`);
        }

        if (product.quantity < item.quantity) {
          throw new BadRequestException(
            `الكمية المتاحة من ${product.name} هي (${product.quantity}) فقط!`,
          );
        }

        product.quantity -= item.quantity;
        await product.save();

        const currentPrice = item.price !== undefined ? item.price : product.sellingPrice;
        totalAmount += currentPrice * item.quantity;
        
        itemsWithPrices.push({
          productId: product._id,
          quantity: item.quantity,
          price: currentPrice,
        });
      }

      sale.items = itemsWithPrices;
      sale.totalAmount = totalAmount;
    }

    if (updateSaleDto.discount !== undefined) {
      sale.discount = updateSaleDto.discount;
    }

    if (sale.discount > sale.totalAmount) {
      throw new BadRequestException('قيمة الخصم لا يمكن أن تكون أكبر من الإجمالي!');
    }
    sale.finalAmount = sale.totalAmount - sale.discount;

    if (updateSaleDto.sellerId) {
      sale.sellerId = new Types.ObjectId(updateSaleDto.sellerId);
    }
    if (updateSaleDto.sellerName) {
      sale.sellerName = updateSaleDto.sellerName;
    }

    const updatedSale = await sale.save();

    // 🎯 تحديث الحسابات المالية للموظف عند تعديل الفاتورة
    if (oldSellerId) {
      // خصم قيمة الفاتورة القديمة من الموظف القديم
      await this.userModel.findByIdAndUpdate(oldSellerId, {
        $inc: { totalSales: -oldFinalAmount }
      });
    }
    
    // إضافة قيمة الفاتورة الجديدة للموظف الحالي (سواء كان نفس الموظف أو تم تغييره)
    const currentSellerId = updatedSale.sellerId;
    if (currentSellerId) {
      await this.userModel.findByIdAndUpdate(currentSellerId, {
        $inc: { totalSales: updatedSale.finalAmount }
      });
    }

    return updatedSale;
  }

  async remove(id: string): Promise<{ message: string }> {
    const sale = await this.saleModel.findById(id).exec();
    if (!sale) {
      throw new NotFoundException(`الفاتورة غير موجودة!`);
    }

    // 1. إرجاع البضاعة للمخزن
    for (const item of sale.items) {
      const product = await this.productModel.findById(item.productId);
      if (product) {
        product.quantity += item.quantity;
        await product.save();
      }
    }

    // 🎯 2. خصم قيمة الفاتورة المحذوفة من إجمالي مبيعات الموظف فوراً
    if (sale.sellerId) {
      await this.userModel.findByIdAndUpdate(sale.sellerId, {
        $inc: { totalSales: -sale.finalAmount }
      });
    }

    await this.saleModel.findByIdAndDelete(id).exec();
    return { message: 'تم إلغاء وحذف الفاتورة بنجاح، وإعادة البضاعة للمخزن وتحديث حسابات الموظف' };
  }
}