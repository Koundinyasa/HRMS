import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
 
export class GetAttendanceOverviewDetailsDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(25)
  employeeId!: string;
 
  @IsOptional()
  @IsDateString()
  attendanceDate?: string;
}