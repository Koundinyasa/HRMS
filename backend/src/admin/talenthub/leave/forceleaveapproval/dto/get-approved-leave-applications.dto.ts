import { Type, Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsDateString,
  IsBoolean,
  IsInt,
  Min,
} from 'class-validator';
 
export class GetApprovedLeaveApplicationsDto {
  @IsOptional()
  @IsString()
  approverId?: string;
 
  @IsOptional()
  @IsDateString()
  fromDate?: string;
 
  @IsOptional()
  @IsDateString()
  toDate?: string;
 
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === '1') return true;
    if (value === 'false' || value === '0') return false;
    return value;
  })
  @IsBoolean()
  isCurrentMonth: boolean = true;
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  employmentStatusId?: number;
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  designationId?: number;
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  leaveTypeId?: number;
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  structureId?: number;
 
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  attendanceStatusId?: number;
}

