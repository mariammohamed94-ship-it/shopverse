import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto, PayDto, ProviderEventDto } from './dto/payment.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ProviderWebhookGuard } from './provider-webhook.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { ParseObjectIdPipe } from '../common/parse-objectid.pipe';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /** Webhook receiver for the payment provider */
  @Post('webhook') @HttpCode(200) @UseGuards(ProviderWebhookGuard)
  webhook(@Body() evt: ProviderEventDto) { return this.payments.handleProviderEvent(evt); }

  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  create(@Body() dto: CreatePaymentDto) { return this.payments.create(dto); }

  @Get() @UseGuards(JwtAuthGuard)
  byOrder(@Query('orderId') orderId: string, @CurrentUser() u: AuthUser) { return this.payments.listForOrder(orderId, u); }

  @Get(':id') @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() u: AuthUser) { return this.payments.findOne(id, u); }

  @Get(':id/deliveries') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  deliveries(@Param('id', ParseObjectIdPipe) id: string) { return this.payments.deliveriesFor(id); }

  @Post(':id/pay') @HttpCode(202) @UseGuards(JwtAuthGuard)
  pay(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: PayDto, @CurrentUser() u: AuthUser) { return this.payments.pay(id, dto, u); }
}
