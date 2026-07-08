import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Purchase, PurchaseDocument } from './purchase.schema';
import { Product, ProductDocument } from '../products/product.schema';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';

@Injectable()
export class PurchasesService {
  constructor(
    @InjectModel(Purchase.name) private purchaseModel: Model<PurchaseDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}
  
  async create(createPurchaseDto: CreatePurchaseDto): Promise<Purchase> {
    const { productId, quantity, purchasePrice, supplierName } =
      createPurchaseDto;

    // 1. التأكد أن المنتج موجود في الـ System أصلاً
    const product = await this.productModel.findById(productId);
    if (!product) {
      throw new NotFoundException(
        `المنتج ذو المعرف ${productId} غير موجود بالسيستم!`,
      );
    }

    // 2. حساب المعادلة الذكية لمتوسط سعر الشراء الجديد
    const currentQuantity = product.quantity;
    const currentPrice = product.purchasePrice;

    const totalOldCost = currentQuantity * currentPrice;
    const totalNewCost = quantity * purchasePrice;
    const totalAllQuantity = currentQuantity + quantity;

    const newAveragePurchasePrice = Math.round(
      (totalOldCost + totalNewCost) / totalAllQuantity,
    );

    // 🛡️ [شرط الأمان الجديد] تجميد العملية لو متوسط الشراء الجديد عدا أو تساوى مع سعر البيع الحالي
    if (newAveragePurchasePrice >= product.sellingPrice) {
      throw new BadRequestException(
        `عفواً! متوسط سعر الشراء الجديد بعد التوريد سيكون (${newAveragePurchasePrice.toLocaleString('ar-EG')} ج.م) وهو أعلى من أو يساوي سعر البيع الحالي (${product.sellingPrice.toLocaleString('ar-EG')} ج.م). يرجى رفع سعر بيع الهاتف من إدارة المخزن أولاً لضمان هامش الربح!`,
      );
    }

    // 3. تحديث المنتج في المخزن بعد تخطي الأمان بنجاح
    product.quantity = totalAllQuantity;
    product.purchasePrice = newAveragePurchasePrice;

    await product.save();

    // 4. تسجيل فاتورة المشتريات
    const purchaseNumber = `PUR-${Date.now()}`;
    const totalCost = quantity * purchasePrice;

    const newPurchase = new this.purchaseModel({
      purchaseNumber,
      productId: new Types.ObjectId(productId),
      quantity,
      purchasePrice,
      totalCost,
      supplierName,
    });

    return await newPurchase.save();
  }
  async findAll(): Promise<Purchase[]> {
    return await this.purchaseModel.find().populate('productId').exec();
  }

  async findOne(id: string): Promise<Purchase> {
    const purchase = await this.purchaseModel
      .findById(id)
      .populate('productId')
      .exec();
    if (!purchase) {
      throw new NotFoundException(
        `حركة المشتريات ذات المعرف ${id} غير موجودة!`,
      );
    }
    return purchase;
  }

  async update(id: string, updatePurchaseDto: any): Promise<Purchase> {
    const purchase = await this.purchaseModel.findById(id).exec();
    if (!purchase) {
      throw new NotFoundException(
        `حركة المشتريات ذات المعرف ${id} غير موجودة!`,
      );
    }

    const product = await this.productModel.findById(purchase.productId);
    if (!product) {
      throw new NotFoundException('المنتج المرتبط بهذه الحركة غير موجود!');
    }

    // تعديل الكمية وسعر الشراء
    const oldQuantity = purchase.quantity;
    const newQuantity =
      updatePurchaseDto.quantity !== undefined
        ? updatePurchaseDto.quantity
        : oldQuantity;
    const newPrice =
      updatePurchaseDto.purchasePrice !== undefined
        ? updatePurchaseDto.purchasePrice
        : purchase.purchasePrice;

    if (updatePurchaseDto.quantity !== undefined) {
      const quantityDifference = newQuantity - oldQuantity;

      // لو التعديل هينقص من المخزن، نتأكد إن المخزن فيه كمية كافية للتنقيص
      if (
        quantityDifference < 0 &&
        product.quantity < Math.abs(quantityDifference)
      ) {
        throw new BadRequestException(
          'لا يمكن تقليل كمية المشتريات لأن الكمية الحالية في المخزن مكشوفة ولا تسمح!',
        );
      }

      product.quantity += quantityDifference;
    }

    // تحديث البيانات جوه حركة الشراء
    purchase.quantity = newQuantity;
    purchase.purchasePrice = newPrice;
    purchase.totalCost = newQuantity * newPrice;

    if (updatePurchaseDto.supplierName) {
      purchase.supplierName = updatePurchaseDto.supplierName;
    }

    // إعادة حساب متوسط السعر في المخزن بشكل سريع ومبسط بناء على التعديل الجديد
    if (product.quantity > 0) {
      // حسبة تقريبية لتحديث السعر المتوسط في المخزن بعد التعديل
      product.purchasePrice = newPrice;
    }

    await product.save();
    return await purchase.save();
  }

  async remove(id: string): Promise<{ message: string }> {
    const purchase = await this.purchaseModel.findById(id).exec();
    if (!purchase) {
      throw new NotFoundException(
        `حركة المشتريات ذات المعرف ${id} غير موجودة!`,
      );
    }

    // تنقيص الكمية من المخزن لأننا ألغينا الشراء
    const product = await this.productModel.findById(purchase.productId);
    if (product) {
      if (product.quantity < purchase.quantity) {
        throw new BadRequestException(
          'لا يمكن حذف حركة المشتريات لأن الكمية الحالية في المخزن أقل من الكمية المراد إلغاؤها!',
        );
      }
      product.quantity -= purchase.quantity;
      await product.save();
    }

    await this.purchaseModel.findByIdAndDelete(id).exec();
    return { message: 'تم حذف حركة المشتريات وتحديث المخزن تلقائياً' };
  }
}
