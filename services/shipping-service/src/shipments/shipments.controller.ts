import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto, UpdateShipmentStatusDto } from './dto/shipment.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { ParseObjectIdPipe } from '../common/parse-objectid.pipe';

@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipments: ShipmentsService) {}

  @Get('rates') rates() { return this.shipments.rates(); }
  @Get('track/:trackingNumber') track(@Param('trackingNumber') n: string) { return this.shipments.track(n); }

  @Get('mine') @UseGuards(JwtAuthGuard) mine(@CurrentUser() u: AuthUser) { return this.shipments.mine(u.sub); }
  @Get() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') all() { return this.shipments.all(); }

  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  create(@Body() dto: CreateShipmentDto) { return this.shipments.create(dto); }

  @Patch(':id/status') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateShipmentStatusDto) { return this.shipments.updateStatus(id, dto); }
}
