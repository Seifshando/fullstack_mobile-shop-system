import { IsNotEmpty, IsNumber, IsString, Min, IsOptional } from 'class-validator';

export class CreatePurchaseDto {
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsNumber()
  @Min(1)
  quantity!: number;

  @IsNumber()
  @Min(0)
  purchasePrice!: number;

  @IsString()
  @IsOptional()
  supplierName?: string;
}