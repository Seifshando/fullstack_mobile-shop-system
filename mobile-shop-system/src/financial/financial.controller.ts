import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { FinancialService } from './financial.service';
import { CreateAdvancedDto } from './dto/create-advance.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { RolesGuard } from 'src/auth/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from 'src/auth/roles.decorator';
import { CreateCashInDto } from './dto/create-cash-in.dto';

@Controller('financial')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class FinancialController {
  constructor(private readonly financialService: FinancialService) {}

  @Post('advance')
  @Roles('ADMIN', 'CASHIER')
  async recordAdvance(@Body() createAdvanceDto: CreateAdvancedDto, @Req() req: any) {
    const adminId = req.user.userId;
    return await this.financialService.createAdvancePayment(createAdvanceDto, adminId);
  }

  // 🆕 مصروف عام
  @Post('expense')
  @Roles('ADMIN', 'CASHIER')
  async recordExpense(@Body() createExpenseDto: CreateExpenseDto, @Req() req: any) {
    const adminId = req.user.userId;
    return await this.financialService.createExpense(createExpenseDto, adminId);
  }

  @Post('cash-in')
  @Roles('ADMIN', 'CASHIER')
  async recordCashIn(@Body() createCashInDto: CreateCashInDto, @Req() req: any) {
    const adminId = req.user.userId;
    return await this.financialService.createCashIn(createCashInDto, adminId);
  }

  @Get('history')
  @Roles('ADMIN', 'CASHIER')
  async getHistory() {
    return await this.financialService.getHistory();
  }

  // 🆕 الجرد
  @Get('report')
  @Roles('ADMIN', 'CASHIER')
  async getReport(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return await this.financialService.getReport(startDate, endDate);
  }

  @Patch('transaction/:id')
  @Roles('ADMIN', 'CASHIER')
  async updateTransaction(
    @Param('id') id: string,
    @Body() updateTransactionDto: UpdateTransactionDto,
  ) {
    return await this.financialService.updateTransaction(id, updateTransactionDto);
  }

  @Delete('transaction/:id')
  @Roles('ADMIN', 'CASHIER')
  async deleteTransaction(@Param('id') id: string) {
    return await this.financialService.deleteTransaction(id);
  }
}