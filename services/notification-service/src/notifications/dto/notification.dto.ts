import { Type } from 'class-transformer';
import { IsInt, IsISO8601, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateNotificationDto {
  @IsString() userId: string;
  @IsString() type: string;
  @IsString() title: string;
  @IsString() message: string;
}
export class PollQueryDto {
  /** ISO timestamp of the last notification the client has already received */
  @IsOptional() @IsISO8601() since?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(60) timeout?: number;
}
