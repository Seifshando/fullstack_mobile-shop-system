import { IsString, IsNotEmpty, IsEnum, MinLength, IsNumber, IsOptional, Min } from 'class-validator';

export class CreateUserDto {
  @IsString({ message: 'اسم المستخدم يجب أن يكون نصاً' })
  @IsNotEmpty({ message: 'اسم المستخدم لا يمكن أن يكون فارغاً' })
  username!: string;

  @IsString()
  @IsNotEmpty({ message: 'كلمة المرور مطلوبة' })
  @MinLength(6, { message: 'كلمة المرور لا يمكن أن تقل عن 6 أحرف أو أرقام' })
  password!: string;

  @IsString()
  @IsNotEmpty({ message: 'اسم الموظف الثلاثي مطلوب' })
  name!: string;

  @IsString()
  @IsNotEmpty({ message: 'يجب تحديد صلاحية الموظف' })
  @IsEnum(['ADMIN', 'CASHIER', 'EMPLOYEE'], { message: 'الصلاحية يجب أن تكون ADMIN أو CASHIER أو EMPLOYEE' })
  role!: string;

  @IsNumber({}, { message: 'المرتب الأساسي يجب أن يكون رقماً' })
  @IsNotEmpty({ message: 'المرتب الأساسي مطلوب' })
  @Min(0, { message: 'المرتب لا يمكن أن يكون بالسالب' })
  baseSalary!: number;

  @IsNumber({}, { message: 'رصيد السلف يجب أن يكون رقماً' })
  @IsOptional() // عشان لو الموظف معندوش سلفة ميضربش خطأ
  @Min(0, { message: 'رصيد السلف لا يمكن أن يكون بالسالب' })
  advanceBalance?: number;
}