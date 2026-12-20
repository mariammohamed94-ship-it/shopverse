import { IsOptional, IsInt, IsString, Min } from 'class-validator';
export class AddWishlistDto { @IsString() productId: string; }
export class MoveToCartDto { @IsOptional() @IsInt() @Min(1) quantity?: number; }
