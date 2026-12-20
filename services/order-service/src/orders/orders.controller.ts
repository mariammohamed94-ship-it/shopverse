import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto, PaymentWebhookDto, UpdateStatusDto } from './dto/order.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { PaymentWebhookGuard } from './payment-webhook.guard';
import { CurrentUser, AuthUser, BearerToken } from '../common/current-user.decorator';
import { ParseObjectIdPipe } from '../common/parse-objectid.pipe';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('stats/public') stats() { return this.orders.stats(); }

  @Post('webhook/payment') @HttpCode(200) @UseGuards(PaymentWebhookGuard)
  webhook(@Body() dto: PaymentWebhookDto) { return this.orders.handlePaymentWebhook(dto); }

  @Post() @UseGuards(JwtAuthGuard)
  create(@CurrentUser() u: AuthUser, @BearerToken() token: string, @Body() dto: CreateOrderDto) { return this.orders.create(u, token, dto); }

  @Get() @UseGuards(JwtAuthGuard)
  list(@CurrentUser() u: AuthUser, @Query('all') all?: string) { return this.orders.list(u, all === 'true'); }

  @Get(':id') @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() u: AuthUser) { return this.orders.findOne(id, u); }

  @Patch(':id/cancel') @UseGuards(JwtAuthGuard)
  cancel(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() u: AuthUser) { return this.orders.cancel(id, u); }

  @Patch(':id/status') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  setStatus(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateStatusDto) { return this.orders.setStatus(id, dto); }
}
