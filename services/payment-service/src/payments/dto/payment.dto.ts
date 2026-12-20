import { IsIn, IsNumber, IsString, Matches, Min, MinLength } from 'class-validator';

export class CreatePaymentDto {
  @IsString() orderId: string;
  @IsString() userId: string;
  @IsNumber() @Min(0.01) amount: number;
}
export class PayDto {
  @IsString() @Matches(/^\d{12,19}$/, { message: 'cardNumber must be 12-19 digits' }) cardNumber: string;
  @IsString() @MinLength(2) cardHolder: string;
}
export class ProviderEventDto {
  @IsString() eventId: string;
  @IsIn(['payment.succeeded', 'payment.failed']) event: string;
  @IsString() paymentId: string;
  @IsString() orderId: string;
}
