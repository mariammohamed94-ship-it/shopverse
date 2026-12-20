import { IsIn, IsOptional, IsString } from 'class-validator';
import { SHIPMENT_STATUSES } from '../schemas/shipment.schema';

export class CreateShipmentDto {
  @IsString() orderId: string;
  @IsOptional() @IsIn(['standard', 'express', 'overnight']) carrier?: string;
}
export class UpdateShipmentStatusDto {
  @IsIn(SHIPMENT_STATUSES) status: string;
  @IsOptional() @IsString() note?: string;
}
