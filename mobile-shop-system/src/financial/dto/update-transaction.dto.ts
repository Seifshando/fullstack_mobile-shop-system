import { IsOptional, IsNumber, IsString, Min } from 'class-validator';

export class UpdateTransactionDto {
  @IsOptional()
  @IsNumber({}, { message: 'المبلغ يجب أن يكون رقماً!' })
  @Min(1, { message: 'أقل مبلغ هو 1 جنيه!' })
  amount?: number;

  @IsOptional()
  @IsString({ message: 'السبب يجب أن يكون نصاً!' })
  reason?: string;

  @IsOptional()
  @IsString({ message: 'المصدر يجب أن يكون نصاً!' })
  source?: string;
}