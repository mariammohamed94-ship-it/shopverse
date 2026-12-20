import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { AddWishlistDto, MoveToCartDto } from './dto/wishlist.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser, BearerToken } from '../common/current-user.decorator';
import { ParseObjectIdPipe } from '../common/parse-objectid.pipe';

@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get('trending') trending(@Query('limit', new ParseIntPipe({ optional: true })) limit?: number) { return this.wishlist.trending(limit || 8); }

  @Get() @UseGuards(JwtAuthGuard) get(@CurrentUser() u: AuthUser) { return this.wishlist.get(u.sub); }
  @Post() @UseGuards(JwtAuthGuard) add(@CurrentUser() u: AuthUser, @Body() dto: AddWishlistDto) { return this.wishlist.add(u.sub, dto.productId); }
  @Delete(':productId') @UseGuards(JwtAuthGuard)
  remove(@CurrentUser() u: AuthUser, @Param('productId', ParseObjectIdPipe) pid: string) { return this.wishlist.remove(u.sub, pid); }
  @Post(':productId/move-to-cart') @UseGuards(JwtAuthGuard)
  move(@CurrentUser() u: AuthUser, @Param('productId', ParseObjectIdPipe) pid: string, @Body() dto: MoveToCartDto, @BearerToken() token: string) {
    return this.wishlist.moveToCart(u.sub, pid, token, dto.quantity);
  }
}
