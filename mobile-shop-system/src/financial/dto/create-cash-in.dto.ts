import { IsNotEmpty, IsNumber, IsString, IsOptional, Min } from 'class-validator';

export class CreateCashInDto {
  @IsNotEmpty({ message: 'يجب تحديد مبلغ الإيداع!' })
  @IsNumber({}, { message: 'المبلغ يجب أن يكون رقماً صحيحاً!' })
  @Min(1, { message: 'أقل مبلغ للإيداع هو 1 جنيه!' })
  amount!: number;

  @IsNotEmpty({ message: 'يجب كتابة سبب الإيداع بالتفصيل!' })
  @IsString({ message: 'السبب يجب أن يكون نصاً!' })
  reason!: string;

  // 🆕 اختياري: مصدر الإيداع
  @IsOptional()
  @IsString({ message: 'المصدر يجب أن يكون نصاً!' })
  source?: string;
}