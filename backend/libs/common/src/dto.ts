import { OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Role } from './constants';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class CreateEmployeeDto {
  /** Nomor induk karyawan, e.g. EMP001 */
  @Matches(/^[A-Z0-9-]{3,20}$/, { message: 'employeeCode must be 3-20 uppercase letters, digits or dashes' })
  employeeCode!: string;

  @IsString()
  @Length(2, 100)
  fullName!: string;

  @IsEmail()
  @MaxLength(100)
  email!: string;

  @IsString()
  @Length(8, 64)
  password!: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsString()
  @Length(2, 100)
  position!: string;

  @IsString()
  @Length(2, 100)
  department!: string;

  @IsOptional()
  @Matches(/^\+?[0-9\s-]{8,20}$/, { message: 'phone must be 8-20 digits' })
  phone?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {}

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}

export class ListEmployeesQueryDto extends PaginationQueryDto {
  /** Matches name, email or employee code */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

export class ListAttendanceQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  employeeId?: number;

  /** YYYY-MM-DD, inclusive */
  @IsOptional()
  @IsDateString({ strict: true })
  dateFrom?: string;

  /** YYYY-MM-DD, inclusive */
  @IsOptional()
  @IsDateString({ strict: true })
  dateTo?: string;
}

export class MyAttendanceQueryDto extends OmitType(ListAttendanceQueryDto, ['employeeId'] as const) {}

export class AttendanceNoteDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}
