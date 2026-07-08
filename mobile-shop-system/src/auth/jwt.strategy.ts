import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
// import { JwtModuleOptions } from '@nestjs/jwt';
import { RedisService } from 'src/common/Services';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly redisService: RedisService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'SUPER_SECRET_KEY_KHALED_MOBILE_2026',
    });
  }

  async validate(payload: any) {
    // التشيك هل التوكن المبعوتة هي المعتمدة حالياً في راديس
    const redisKey = `session:${payload.username}`;
    const activeTokenInRedis = await this.redisService.get<string>(redisKey);
    
    if (!activeTokenInRedis) {
      throw new UnauthorizedException('انتهت صلاحية الجلسة أو تم تسجيل الخروج، يرجى إعادة تسجيل الدخول!');
    }

    return { 
      userId: payload.sub, 
      username: payload.username, 
      name: payload.name, 
      role: payload.role 
    };
  }
}