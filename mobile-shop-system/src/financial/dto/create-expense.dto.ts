import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class CreateExpenseDto {
  @IsNotEmpty({ message: 'يجب تحديد مبلغ المصروف!' })
  @IsNumber({}, { message: 'المبلغ يجب أن يكون رقماً صحيحاً!' })
  @Min(1, { message: 'أقل مبلغ للصرف هو 1 جنيه!' })
  amount!: number;

  @IsNotEmpty({ message: 'يجب كتابة سبب الصرف بالتفصيل!' })
  @IsString({ message: 'السبب يجب أن يكون نصاً!' })
  reason!: string;
}