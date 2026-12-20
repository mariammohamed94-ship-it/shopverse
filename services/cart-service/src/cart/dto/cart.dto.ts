import { IsInt, IsString, Max, Min } from 'class-validator';

export class AddItemDto {
  @IsString() productId: string;
  @IsInt() @Min(1) @Max(20) quantity: number;
}
export class UpdateItemDto {
  @IsInt() @Min(1) @Max(20) quantity: number;
}
