import {
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
  IsArray,
  ValidateNested,
  IsOptional,
  IsMongoId,
} from 'class-validator';
import { Type } from 'class-transformer';

class SaleItemDto {
  @IsString()
  @IsNotEmpty({ message: 'معرف المنتج مطلوب' })
  productId!: string;

  @IsNumber()
  @Min(1, { message: 'الكمية لا يمكن أن تقل عن 1' })
  quantity!: number;

  @IsNumber({}, { message: 'سعر المنتج يجب أن يكون رقماً' })
  @Min(0, { message: 'السعر لا يمكن أن يكون بالسالب' })
  price!: number;
}

export class CreateSaleDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items!: SaleItemDto[];

  @IsMongoId({ message: 'يجب إرسال معرف الموظف ObjectId بشكل صحيح' })
  @IsNotEmpty({ message: 'معرف الموظف sellerId مطلوب لربط الحسابات المالية' })
  sellerId!: string;

  @IsString()
  @IsNotEmpty({ message: 'اسم البائع مطلوب' })
  sellerName!: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  discount?: number;
}