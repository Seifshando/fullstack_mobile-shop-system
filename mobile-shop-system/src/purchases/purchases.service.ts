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
// import { UpdatePurchaseDto } from './dto/update-purchase.dto';

@Injectable()
export class PurchasesService {
  constructor(
    @InjectModel(Purchase.name) private purchaseModel: Model<PurchaseDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}
  
async create(createPurchaseDto: CreatePurchaseDto): Promise<Purchase> {
    const { productId, quantity, purchasePrice, supplierName } =
      createPurchaseDto;

    const product = await this.productModel.findById(productId);
    if (!product) {
      throw new NotFoundException(
        `المنتج ذو المعرف ${productId} غير موجود بالسيستم!`,
      );
    }

    const currentQuantity = product.quantity;
    const currentPrice = product.purchasePrice;
    const currentSellingPrice = product.sellingPrice;

    // حساب هامش الربح القديم بالنسبة والتناسب أو الفرق الثابت
    const oldProfitMargin = currentSellingPrice - currentPrice;

    const totalOldCost = currentQuantity * currentPrice;
    const totalNewCost = quantity * purchasePrice;
    const totalAllQuantity = currentQuantity + quantity;

    if (totalAllQuantity <= 0) {
      throw new BadRequestException('إجمالي الكمية في المخزن لا يمكن أن يكون صفراً أو سالباً.');
    }

    // 1. حساب متوسط سعر الشراء الجديد
    const newAveragePurchasePrice = Math.round(
      (totalOldCost + totalNewCost) / totalAllQuantity,
    );

    // 2. تحديث سعر البيع تلقائياً بناءً على الشحنة الجديدة (عشان يعلى مع سعر الشراء ويحافظ على المكسب)
    // هنزود سعر البيع بناءً على الزيادة الجديدة أو نحافظ على نفس هامش الربح الثابت
    let newCalculatedSellingPrice = currentSellingPrice;
    
    if (purchasePrice > currentPrice) {
      // لو سعر الشراء الجديد أعلى، نرفع سعر البيع تلقائياً بنفس الزيادة أو بنسبة هامش الربح
      const priceDifference = purchasePrice - currentPrice;
      newCalculatedSellingPrice = currentSellingPrice + priceDifference;
    }

    // 🛡️ التأكد النهائي إن سعر البيع الجديد أكبر من سعر الشراء
    if (newCalculatedSellingPrice <= newAveragePurchasePrice) {
      newCalculatedSellingPrice = newAveragePurchasePrice + 1000; // هامش أمان أدنى 1000 جنيه مثلاً
    }

    // تحديث المنتج في المخزن بالأسعار الجديدة (شراء + بيع)
    product.quantity = totalAllQuantity;
    product.purchasePrice = newAveragePurchasePrice;
    product.sellingPrice = newCalculatedSellingPrice; // 🚀 تحديث سعر البيع تلقائياً
    await product.save();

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

    const oldQuantity = purchase.quantity;
    const oldPrice = purchase.purchasePrice;

    const newQuantity =
      updatePurchaseDto.quantity !== undefined
        ? updatePurchaseDto.quantity
        : oldQuantity;
    const newPrice =
      updatePurchaseDto.purchasePrice !== undefined
        ? updatePurchaseDto.purchasePrice
        : oldPrice;

    // حساب التغيرات وإرجاع المخزن لحالته الأصلية مؤقتاً لعكس التعديل بدقة
    const tempQuantityBeforeThisPurchase = product.quantity - oldQuantity;
    
    if (tempQuantityBeforeThisPurchase + newQuantity < 0) {
      throw new BadRequestException(
        'لا يمكن تحديث الكمية لأن الكمية الناتجة في المخزن ستصبح بالسالب!',
      );
    }

    // حساب إجمالي التكلفة بدون هذه الفتحة القديمة
    const totalCostWithoutThisPurchase = (product.quantity * product.purchasePrice) - (oldQuantity * oldPrice);
    const totalCostWithNewPurchase = totalCostWithoutThisPurchase + (newQuantity * newPrice);
    const finalTotalQuantity = tempQuantityBeforeThisPurchase + newQuantity;

    let recalculatedAveragePrice = product.purchasePrice;
    if (finalTotalQuantity > 0) {
      recalculatedAveragePrice = Math.round(totalCostWithNewPurchase / finalTotalQuantity);
    }

    // فحص الأمان للربحية
    if (recalculatedAveragePrice >= product.sellingPrice) {
      throw new BadRequestException(
        `عفواً! التعديل سيجعل متوسط سعر الشراء (${recalculatedAveragePrice.toLocaleString('ar-EG')} ج.م) أعلى من أو مساوياً لسعر البيع (${product.sellingPrice.toLocaleString('ar-EG')} ج.م).`,
      );
    }

    // تحديث بيانات المنتج نهائياً
    product.quantity = finalTotalQuantity;
    product.purchasePrice = recalculatedAveragePrice;
    await product.save();

    // تحديث حركة الشراء نفسها
    purchase.quantity = newQuantity;
    purchase.purchasePrice = newPrice;
    purchase.totalCost = newQuantity * newPrice;

    if (updatePurchaseDto.supplierName) {
      purchase.supplierName = updatePurchaseDto.supplierName;
    }

    return await purchase.save();
  }

  async remove(id: string): Promise<{ message: string }> {
    const purchase = await this.purchaseModel.findById(id).exec();
    if (!purchase) {
      throw new NotFoundException(
        `حركة المشتريات ذات المعرف ${id} غير موجودة!`,
      );
    }

    const product = await this.productModel.findById(purchase.productId);
    if (product) {
      if (product.quantity < purchase.quantity) {
        throw new BadRequestException(
          'لا يمكن حذف حركة المشتريات لأن الكمية الحالية في المخزن أقل من الكمية المراد إلغاؤها!',
        );
      }

      // إعادة حساب المتوسط بدقة عند حذف الشحنة
      const remainingQuantity = product.quantity - purchase.quantity;
      if (remainingQuantity > 0) {
        const totalOldValuation = product.quantity * product.purchasePrice;
        const removedValuation = purchase.quantity * purchase.purchasePrice;
        product.purchasePrice = Math.round((totalOldValuation - removedValuation) / remainingQuantity);
      } else {
        product.purchasePrice = 0;
      }

      product.quantity = remainingQuantity;
      await product.save();
    }

    await this.purchaseModel.findByIdAndDelete(id).exec();
    return { message: 'تم حذف حركة المشتريات وتحديث المخزن وتكلفته بدقة بنجاح' };
  }
}