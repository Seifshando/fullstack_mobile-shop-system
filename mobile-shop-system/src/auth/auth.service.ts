import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { RedisService } from 'src/common/Services';
import { UsersService } from 'src/users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService, // حقن الخدمة المحدثة
  ) {}

  async login(loginDto: LoginDto) {
    const { username, password } = loginDto;

    const user = await this.usersService.findByUsername(username);
    if (!user) {
      throw new UnauthorizedException('خطأ في اسم المستخدم أو كلمة المرور!');
    }
    // if (password !== user.passwordHash) { 
    // throw new UnauthorizedException('خطأ في اسم المستخدم أو كلمة المرور!');
    // }

    
    // const userName = await this.usersService.findByUsername(username)
    // if(!userName) throw new UnauthorizedException('خطأ في اسم المستخدم أو كلمة المرور!');

    // const isPasswordMatch = await bcrypt.compare(password, user.passwordHash);
    
    // if (!isPasswordMatch) {
    // }

    // 🚨 1. التشيك السريع من راديس: هل الموظف ده عنده توكن شغالة دلوقتي؟
    const redisKey = `session:${username}`;
    const activeToken = await this.redisService.get<string>(redisKey);
    
    if (activeToken) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'أنت مسجل دخول بالفعل من جهاز آخر، ولديك جلسة نشطة لا زالت صالحة!',
        activeToken: activeToken, // بنرجعهاله عشان لو محتاجها
      });
    }

    // 2. لو مفيش توكن نشطة، بنعمل توكن جديدة
    const payload = { 
      sub: user._id, 
      username: user.username, 
      name: user.name, 
      role: user.role 
    };
    const newAccessToken = this.jwtService.sign(payload);
    
    // 3. حفظ التوكن في Redis وتحديد وقت التدمير الذاتي بـ 10 ساعات (36000 ثانية)
    const tenHoursInSeconds = 10 * 60 * 60;
    await this.redisService.set(redisKey, newAccessToken, tenHoursInSeconds);

    return {
      message: 'تم تسجيل الدخول بنجاح وتوليد شفت جديد لمدة 10 ساعات ⚡',
      access_token: newAccessToken,
      user: {
        name: user.name,
        role: user.role,
      }
    };
  }

  async logout(username: string) {
  const redisKey = `session:${username}`;
  await this.redisService.deleteKey(redisKey);
  return { message: 'تم تسجيل الخروج بنجاح وتنظيف الجلسة من السيرفر 🧼' };
}
}