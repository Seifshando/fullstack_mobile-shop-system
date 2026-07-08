import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return await this.authService.login(loginDto);
  }

  @Post('logout')
  @UseGuards(AuthGuard('jwt')) // 🔒 تأمين عشان نعرف مين اللي بيسجل خروج
  async logout(@Req() req: any) {
    // req.user بييجي من الـ JwtStrategy المحقون عندك
    const username = req.user.username; 
    return await this.authService.logout(username);
  }
}