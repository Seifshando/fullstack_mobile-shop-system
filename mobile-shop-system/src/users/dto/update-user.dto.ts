import {
  IsString,
  IsOptional,
  IsEnum,
  MinLength,
  IsNumber,
  Min,
} from 'class-validator';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  @MinLength(6, { message: 'كلمة المرور الجديدة لا يمكن أن تقل عن 6 أحرف' })
  password?: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  @IsEnum(['ADMIN', 'CASHIER', 'EMPLOYEE'], {
    message: 'الصلاحية يجب أن تكون إما ADMIN أو CASHIER أو EMPLOYEE',
  })
  role?: string;

  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'المرتب لا يمكن أن يكون بالسالب' })
  baseSalary?: number;

  // 🎯 التعديل: السماح بتمرير رصيد السلف في التعديل
  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'رصيد السلف لا يمكن أن يكون بالسالب' })
  advanceBalance?: number;
}
