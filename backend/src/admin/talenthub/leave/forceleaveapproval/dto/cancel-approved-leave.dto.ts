import {
  IsArray,
  ArrayNotEmpty,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
 
export class CancelApprovedLeaveDto {
  @IsArray()
  @ArrayNotEmpty()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  leaveApplicationIds!: number[];
 
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}