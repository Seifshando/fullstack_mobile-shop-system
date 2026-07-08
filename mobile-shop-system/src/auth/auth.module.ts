import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy';
import { RedisService } from 'src/common/Services';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'SUPER_SECRET_KEY_KHALED_MOBILE_2026',
      signOptions: { 
        // 👈 كاستينج محترم للـ Type بتاع الباكتج من غير any
        expiresIn: (process.env.JWT_EXPIRES_IN || '10h') as NonNullable<JwtModuleOptions['signOptions']>['expiresIn'] 
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, RedisService],
})
export class AuthModule {}