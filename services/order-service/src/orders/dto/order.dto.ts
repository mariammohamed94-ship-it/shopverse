import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { ORDER_STATUSES } from '../schemas/order.schema';

export class AddressDto {
  @IsString() @MinLength(2) fullName: string;
  @IsString() @MinLength(3) street: string;
  @IsString() city: string;
  @IsString() country: string;
  @IsOptional() @IsString() phone?: string;
}
export class CreateOrderDto {
  @ValidateNested() @Type(() => AddressDto) shippingAddress: AddressDto;
}
export class UpdateStatusDto {
  @IsIn(ORDER_STATUSES) status: string;
}
export class PaymentWebhookDto {
  @IsString() eventId: string;
  @IsIn(['payment.succeeded', 'payment.failed']) event: string;
  @IsString() orderId: string;
  @IsString() paymentId: string;
}
