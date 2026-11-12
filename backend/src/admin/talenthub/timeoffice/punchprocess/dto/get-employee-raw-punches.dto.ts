import { IsString, IsNotEmpty, MaxLength, IsOptional, IsDateString } from 'class-validator';

export class GetEmployeeRawPunchesDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(25)
  employeeId!: string;

  @IsOptional()
  @IsDateString()
  date?: string;
}