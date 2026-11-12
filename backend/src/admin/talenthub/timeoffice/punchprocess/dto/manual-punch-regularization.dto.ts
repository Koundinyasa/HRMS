import { Type } from 'class-transformer';
import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsDateString,
  IsInt,
  IsIn,
  IsOptional,
  IsNumber,
} from 'class-validator';

export class ManualPunchRegularizationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(25)
  employeeId!: string;

  @IsDateString()
  punchTimestamp!: string;

  @Type(() => Number)
  @IsInt()
  @IsIn([60, 61])
  punchType!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  longitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  geoFenceId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  clientLocationId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  verificationStatus?: string;

  @IsOptional()
  @IsString()
  punchLocation?: string;
}