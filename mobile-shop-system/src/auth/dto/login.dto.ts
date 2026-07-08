import { IsString, IsNotEmpty } from 'class-validator';

export class LoginDto {
  @IsString({ message: 'اسم المستخدم يجب أن يكون نصاً' })
  @IsNotEmpty({ message: 'اسم المستخدم مطلوب' })
  username!: string;

  @IsString()
  @IsNotEmpty({ message: 'كلمة المرور مطلوبة' })
  password!: string;
}