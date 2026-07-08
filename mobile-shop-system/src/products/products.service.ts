import { UpdateProductDto } from './dto/update-product.dto';
import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from './product.schema';
import { CreateProductDto } from './dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    // 🛡️ تشييك منطقية الأسعار: سعر البيع لازم يكون أكبر من سعر الشراء
    if (createProductDto.sellingPrice <= createProductDto.purchasePrice) {
      throw new BadRequestException('عفواً! يجب أن يكون سعر البيع أعلى من سعر الشراء لضمان هامش الربح.');
    }

    // تشييك سريع عشان الـ SKU (السيريال) ميتكررش في المخزن
    const existingProduct = await this.productModel.findOne({ sku: createProductDto.sku });
    if (existingProduct) {
      throw new ConflictException('هذا السيريال أو الباركود مسجل لمنتج آخر بالفعل!');
    }

    // حفظ المنتج الجديد في قاعدة البيانات
    const newProduct = new this.productModel(createProductDto);
    return await newProduct.save();
  }

  async findAll(): Promise<Product[]> {
    return await this.productModel.find().exec();
  }

  findOne(id: number) {
    return `This action returns a #${id} product`;
  }

  async update(id: string, updateProductDto: any): Promise<Product> {
    // 🛡️ تشييك منطقية الأسعار عند التعديل
    // لو باعت السعرين أو أحدهما، بنقارن القيمة الجديدة بالقيمة الحالية في الداتا بيز
    if (updateProductDto.sellingPrice !== undefined || updateProductDto.purchasePrice !== undefined) {
      const currentProduct = await this.productModel.findById(id);
      if (!currentProduct) {
        throw new NotFoundException(`المنتج ذو المعرف ${id} غير موجود!`);
      }

      const nextPurchasePrice = updateProductDto.purchasePrice !== undefined ? updateProductDto.purchasePrice : currentProduct.purchasePrice;
      const nextSellingPrice = updateProductDto.sellingPrice !== undefined ? updateProductDto.sellingPrice : currentProduct.sellingPrice;

      if (nextSellingPrice <= nextPurchasePrice) {
        throw new BadRequestException('عفواً! لا يمكن تعديل الأسعار بحيث يصبح سعر البيع أقل من أو يساوي سعر الشراء.');
      }
    }

    const updatedProduct = await this.productModel
      .findByIdAndUpdate(id, updateProductDto, { returnDocument: 'after' })
      .exec();
    
    if (!updatedProduct) {
      throw new NotFoundException(`المنتج ذو المعرف ${id} غير موجود!`);
    }
    return updatedProduct;
  }

  async remove(id: string): Promise<{ message: string }> {
    const result = await this.productModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`المنتج ذو المعرف ${id} غير موجود بالفعل!`);
    }
    return { message: 'تم حذف المنتج بنجاح من المخزن' };
  }
}