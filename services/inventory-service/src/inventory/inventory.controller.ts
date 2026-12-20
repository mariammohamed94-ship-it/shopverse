import { Body, Controller, Get, MessageEvent, Param, Post, Put, Sse, UseGuards } from '@nestjs/common';
import { Observable } from 'rxjs';
import { InventoryService } from './inventory.service';
import { StockEventsService } from './stock-events.service';
import { InitStockDto, ReleaseStockDto, ReserveStockDto, SetStockDto } from './dto/inventory.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { ParseObjectIdPipe } from '../common/parse-objectid.pipe';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService, private readonly events: StockEventsService) {}

  /** SSE endpoint - public, consumed by the browser EventSource */
  @Sse('stream')
  stream(): Observable<MessageEvent> { return this.events.stream(); }

  @Get() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  list() { return this.inventory.list(); }

  @Get(':productId')
  get(@Param('productId', ParseObjectIdPipe) productId: string) { return this.inventory.get(productId); }

  @Post('init') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  init(@Body() dto: InitStockDto) { return this.inventory.init(dto); }

  @Put(':productId') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  set(@Param('productId', ParseObjectIdPipe) productId: string, @Body() dto: SetStockDto) { return this.inventory.set(productId, dto); }

  @Post('reserve') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  reserve(@Body() dto: ReserveStockDto) { return this.inventory.reserve(dto); }

  @Post('release') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  release(@Body() dto: ReleaseStockDto) { return this.inventory.release(dto.orderId); }
}
