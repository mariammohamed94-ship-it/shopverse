import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { StockEventsService } from './stock-events.service';
import { StockItem, StockItemSchema } from './schemas/stock-item.schema';
import { StockMovement, StockMovementSchema } from './schemas/stock-movement.schema';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';

@Module({
  imports: [MongooseModule.forFeature([
    { name: StockItem.name, schema: StockItemSchema },
    { name: StockMovement.name, schema: StockMovementSchema },
  ])],
  controllers: [InventoryController],
  providers: [InventoryService, StockEventsService, JwtAuthGuard, RolesGuard],
})
export class InventoryModule {}
