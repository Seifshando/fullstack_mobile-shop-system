import { Controller, Post, Get, Body, UseGuards, Req } from '@nestjs/common';
import { FinancialService } from './financial.service';
import { CreateAdvancedDto } from './dto/create-advance.dto';
import { RolesGuard } from 'src/auth/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from 'src/auth/roles.decorator';
import { CreateCashInDto } from './dto/create-cash-in.dto';

@Controller('financial')
@UseGuards(AuthGuard('jwt'), RolesGuard) // 🔒 البوابة مأمنة بالهوية والصلاحية معاً!
export class FinancialController {
  constructor(private readonly financialService: FinancialService) {}

  @Post('advance')
  @Roles('ADMIN', 'CASHIER') // ⛔ الصرف مسموح فقط للأدمن والكاشير المسؤول عن الخزنة!
  async recordAdvance(@Body() createAdvanceDto: CreateAdvancedDto, @Req() req: any) {
    const adminId = req.user.userId;
    return await this.financialService.createAdvancePayment(createAdvanceDto, adminId);
  }

  @Post('cash-in')
  @Roles('ADMIN', 'CASHIER') // 🔒 مسموح فقط للأدمن والكاشير بتغذية الخزنة
  async recordCashIn(@Body() createCashInDto: CreateCashInDto, @Req() req: any) {
    const adminId = req.user.userId;
    return await this.financialService.createCashIn(createCashInDto, adminId);
  }

  @Get('history')
  @Roles('ADMIN', 'CASHIER') // رؤية كشف حساب الخزنة للمسؤولين فقط
  async getHistory() {
    return await this.financialService.getHistory();
  }
}