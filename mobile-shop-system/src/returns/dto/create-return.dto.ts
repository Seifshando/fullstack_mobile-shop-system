import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class CreateReturnDto {
  @IsString()
  @IsNotEmpty()
  invoiceNumber!: string;

  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsNumber()
  @Min(1)
  quantity!: number;
}