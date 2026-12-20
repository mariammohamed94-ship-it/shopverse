import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { AddItemDto, UpdateItemDto } from './dto/cart.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}
  @Get() get(@CurrentUser() u: AuthUser) { return this.cart.get(u.sub); }
  @Post('items') add(@CurrentUser() u: AuthUser, @Body() dto: AddItemDto) { return this.cart.addItem(u.sub, dto); }
  @Patch('items/:productId') update(@CurrentUser() u: AuthUser, @Param('productId') pid: string, @Body() dto: UpdateItemDto) { return this.cart.updateItem(u.sub, pid, dto); }
  @Delete('items/:productId') remove(@CurrentUser() u: AuthUser, @Param('productId') pid: string) { return this.cart.removeItem(u.sub, pid); }
  @Delete() clear(@CurrentUser() u: AuthUser) { return this.cart.clear(u.sub); }
}
