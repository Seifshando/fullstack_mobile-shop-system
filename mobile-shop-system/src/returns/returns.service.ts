import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Return, ReturnDocument } from './return.schema';
import { Sale, SaleDocument } from '../sales/sale.schema';
import { Product, ProductDocument } from '../products/product.schema';
import { CreateReturnDto } from './dto/create-return.dto';

@Injectable()
export class ReturnsService {
  private readonly logger = new Logger(ReturnsService.name);

  constructor(
    @InjectModel(Return.name) private returnModel: Model<ReturnDocument>,
    @InjectModel(Sale.name) private saleModel: Model<SaleDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}

  async create(createReturnDto: CreateReturnDto): Promise<Return> {
    const { invoiceNumber, productId, quantity } = createReturnDto;

    // 1. التأكد من وجود الفاتورة الأصلية
    const sale = await this.saleModel.findOne({ invoiceNumber });
    if (!sale) {
      throw new NotFoundException(
        `الفاتورة رقم ${invoiceNumber} غير موجودة بالسيستم!`,
      );
    }

    // 2. التأكد أن المنتج موجود داخل الفاتورة (تحويل آمن لـ String)
    const itemInInvoice = sale.items.find(
      (item) => String(item.productId) === String(productId),
    );
    if (!itemInInvoice) {
      throw new BadRequestException(
        'هذا المنتج لم يتم بيعه في هذه الفاتورة أصلاً!',
      );
    }

    // 3. التأكد أن الكمية المرتجعة لا تتعدى الكمية المباعة
    if (quantity > itemInInvoice.quantity) {
      throw new BadRequestException(
        `الكمية المترجعة (${quantity}) أكبر من الكمية المباعة في الفاتورة وهي (${itemInInvoice.quantity})!`,
      );
    }

    // 4. حساب المبلغ المسترد
    const refundAmount = itemInInvoice.price * quantity;

    // 5. تحديث الفاتورة الأصلية وتأمين حسابات الخصم
    itemInInvoice.quantity -= quantity;
    sale.totalAmount -= refundAmount;

    if (sale.totalAmount <= 0) {
      sale.totalAmount = 0;
      sale.discount = 0;
      sale.finalAmount = 0;
    } else {
      if (sale.discount > sale.totalAmount) {
        sale.discount = sale.totalAmount;
      }
      sale.finalAmount = sale.totalAmount - sale.discount;
    }

    // لو المنتج كميته بقت 0 في الفاتورة، بنشيله تماماً من الـ array
    if (itemInInvoice.quantity === 0) {
      sale.items = sale.items.filter(
        (item) => String(item.productId) !== String(productId),
      );
    }
    await sale.save();

    // 6. إعادة البضاعة للمخزن (فقط لو المنتج لسه موجود ومتحذفش)
    try {
      const product = await this.productModel.findById(productId);
      if (product) {
        product.quantity = Math.round(product.quantity + quantity);
        await product.save();
      } else {
        this.logger.warn(
          `المنتج ${productId} ممسوح من المخزن؛ تم تحديث الفاتورة وتسجيل المرتجع دون تعديل الستوك.`,
        );
      }
    } catch (prodErr) {
      this.logger.error(
        'فشل تحديث كمية المنتج في المخزن ولكن سيتم استكمال المرتجع بشكل طبيعي:',
        prodErr,
      );
    }

    // 7. تسجيل حركة المرتجع
    const returnNumber = `RET-${Date.now()}`;
    const newReturn = new this.returnModel({
      returnNumber,
      invoiceNumber,
      productId: new Types.ObjectId(productId),
      quantity,
      refundAmount,
    });

    return await newReturn.save();
  }

  // 💡 حل الأزمة الأكبر: هنا كان بيحصل الكراش في العرض لو المنتج محذوف (productId: null)
  async findAll(): Promise<any[]> {
    const returns = await this.returnModel
      .find()
      .populate('productId')
      .lean()
      .exec();

    return returns.map((ret: any) => {
      if (!ret.productId) {
        ret.productId = {
          _id: new Types.ObjectId() as any, // أو كاستنج لـ any مباشرة
          name: 'منتج محذوف من المخزن',
          price: 0,
          quantity: 0,
        };
      }
      return ret;
    });
  }

  async findOne(id: string): Promise<any> {
    const returnDoc = await this.returnModel
      .findById(id)
      .populate('productId')
      .lean()
      .exec();
    if (!returnDoc) {
      throw new NotFoundException(`حركة المرتجع ذات المعرف ${id} غير موجودة!`);
    }

    if (!returnDoc.productId) {
      (returnDoc as any).productId = {
        _id: new Types.ObjectId() as any,
        name: 'منتج محذوف من المخزن',
        price: 0,
        quantity: 0,
      };
    }
    return returnDoc;
  }

  async update(id: string, updateReturnDto: any): Promise<Return> {
    const returnDoc = await this.returnModel.findById(id).exec();
    if (!returnDoc) {
      throw new NotFoundException(`حركة المرتجع ذات المعرف ${id} غير موجودة!`);
    }

    const product = await this.productModel.findById(returnDoc.productId);
    const sale = await this.saleModel.findOne({
      invoiceNumber: returnDoc.invoiceNumber,
    });

    if (!sale) {
      throw new BadRequestException(
        'الفاتورة الأصلية المرتبطة بهذه الحركة غير موجودة بالسيستم!',
      );
    }

    const oldReturnQuantity = returnDoc.quantity;
    const newReturnQuantity =
      updateReturnDto.quantity !== undefined
        ? updateReturnDto.quantity
        : oldReturnQuantity;

    if (updateReturnDto.quantity !== undefined) {
      // 1. إلغاء تأثير المرتجع القديم مؤقتاً على الفاتورة
      const itemInInvoiceBefore = sale.items.find(
        (item) => String(item.productId) === String(returnDoc.productId),
      );

      if (itemInInvoiceBefore) {
        itemInInvoiceBefore.quantity += oldReturnQuantity;
      } else {
        sale.items.push({
          productId: returnDoc.productId,
          quantity: oldReturnQuantity,
          price: returnDoc.refundAmount / oldReturnQuantity,
        });
      }

      sale.totalAmount += returnDoc.refundAmount;
      sale.finalAmount = sale.totalAmount - sale.discount;

      // تعديل كمية المخزن القديمة فقط لو كان المنتج موجوداً
      if (product) {
        product.quantity = Math.round(product.quantity - oldReturnQuantity);
      }

      // 2. التحقق من الكمية الجديدة بناءً على الفاتورة المحدثة
      const freshItemInInvoice = sale.items.find(
        (item) => String(item.productId) === String(returnDoc.productId),
      );
      const maxAvailableToReturn = freshItemInInvoice
        ? freshItemInInvoice.quantity
        : 0;

      if (newReturnQuantity > maxAvailableToReturn) {
        throw new BadRequestException(
          `طلب مرفوص! الكمية القصوى المتاحة للإرجاع من هذه الفاتورة هي (${maxAvailableToReturn}) قطعة.`,
        );
      }

      // 3. تطبيق المرتجع الجديد بالكمية الجديدة
      const itemPrice = freshItemInInvoice!.price;
      const newRefundAmount = newReturnQuantity * itemPrice;

      freshItemInInvoice!.quantity -= newReturnQuantity;
      sale.totalAmount -= newRefundAmount;

      if (sale.totalAmount <= 0) {
        sale.totalAmount = 0;
        sale.discount = 0;
        sale.finalAmount = 0;
      } else {
        if (sale.discount > sale.totalAmount) {
          sale.discount = sale.totalAmount;
        }
        sale.finalAmount = sale.totalAmount - sale.discount;
      }

      if (freshItemInInvoice!.quantity === 0) {
        sale.items = sale.items.filter(
          (item) => String(item.productId) !== String(returnDoc.productId),
        );
      }

      // تحديث كمية المخزن الجديدة فقط لو كان المنتج موجوداً
      if (product) {
        product.quantity = Math.round(product.quantity + newReturnQuantity);
        await product.save();
      }

      await sale.save();

      returnDoc.quantity = newReturnQuantity;
      returnDoc.refundAmount = newRefundAmount;
    }

    return await returnDoc.save();
  }

  async remove(id: string): Promise<{ message: string }> {
    const returnDoc = await this.returnModel.findById(id).exec();
    if (!returnDoc) {
      throw new NotFoundException(`حركة المرتجع ذات المعرف ${id} غير موجودة!`);
    }

    // 1. تنقيص الكمية من المخزن فقط في حالة وجود المنتج ومخزونه يسمح
    const product = await this.productModel.findById(returnDoc.productId);
    if (product) {
      if (product.quantity < returnDoc.quantity) {
        throw new BadRequestException(
          'المخزن مكشوف! الكمية الحالية بالستوك لا تسمح بإلغاء حركة المرتجع.',
        );
      }
      product.quantity = Math.round(product.quantity - returnDoc.quantity);
      await product.save();
    }

    // 2. إعادة تعديل الفاتورة الأصلية
    const sale = await this.saleModel.findOne({
      invoiceNumber: returnDoc.invoiceNumber,
    });
    if (sale) {
      const itemInInvoice = sale.items.find(
        (item) => String(item.productId) === String(returnDoc.productId),
      );
      if (itemInInvoice) {
        itemInInvoice.quantity += returnDoc.quantity;
      } else {
        sale.items.push({
          productId: returnDoc.productId,
          quantity: returnDoc.quantity,
          price: returnDoc.refundAmount / returnDoc.quantity,
        });
      }
      sale.totalAmount += returnDoc.refundAmount;
      sale.finalAmount = sale.totalAmount - sale.discount;
      await sale.save();
    }

    await this.returnModel.findByIdAndDelete(id).exec();
    return {
      message: 'تم إلغاء حركة المرتجع وإعادة تسوية المخزن والفاتورة بنجاح',
    };
  }
}
