import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto, QueryProductsDto, UpdateProductDto } from './dto/product.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ParseObjectIdPipe } from '../common/parse-objectid.pipe';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get() findAll(@Query() q: QueryProductsDto) { return this.products.findAll(q); }
  @Get('categories') categories() { return this.products.categories(); }
  @Get(':id') findOne(@Param('id', ParseObjectIdPipe) id: string) { return this.products.findOne(id); }

  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  create(@Body() dto: CreateProductDto) { return this.products.create(dto); }

  @Patch(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateProductDto) { return this.products.update(id, dto); }

  @Delete(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  remove(@Param('id', ParseObjectIdPipe) id: string) { return this.products.remove(id); }
}
