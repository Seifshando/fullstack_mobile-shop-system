import { IsNotEmpty, IsNumber, IsString, Min, IsMongoId } from 'class-validator';

export class CreateAdvancedDto { // 👈 تأكد من الاسم هنا
  @IsNotEmpty({ message: 'يجب تحديد الموظف المستفيد!' })
  @IsMongoId({ message: 'معرف الموظف غير صحيح!' })
  employeeId!: string; // 👈 ضفنا !

  @IsNotEmpty({ message: 'يجب تحديد مبلغ السلفة!' })
  @IsNumber({}, { message: 'المبلغ يجب أن يكون رقماً صحيحاً!' })
  @Min(1, { message: 'أقل مبلغ للسلفة هو 1 جنيه!' })
  amount!: number; // 👈 ضفنا !

  @IsNotEmpty({ message: 'يجب كتابة سبب الصرف بالتفصيل!' })
  @IsString({ message: 'السبب يجب أن يكون نصاً!' })
  reason!: string; // 👈 ضفنا !
}