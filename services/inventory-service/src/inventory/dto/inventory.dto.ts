import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class InitStockDto {
  @IsString() productId: string;
  @IsInt() @Min(0) quantity: number;
}
export class SetStockDto {
  @IsInt() @Min(0) quantity: number;
  @IsOptional() @IsInt() @Min(0) lowStockThreshold?: number;
}
export class ReserveItemDto {
  @IsString() productId: string;
  @IsInt() @Min(1) quantity: number;
}
export class ReserveStockDto {
  @IsString() orderId: string;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => ReserveItemDto) items: ReserveItemDto[];
}
export class ReleaseStockDto {
  @IsString() orderId: string;
}
