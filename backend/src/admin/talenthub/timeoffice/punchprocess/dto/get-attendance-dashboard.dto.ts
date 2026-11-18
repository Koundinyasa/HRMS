import { IsDateString, IsOptional } from 'class-validator';

export class GetAttendanceDashboardDto {
  @IsOptional()
  @IsDateString()
  date?: string;
}
