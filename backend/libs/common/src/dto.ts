import { OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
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

export class ExportAttendanceQueryDto extends OmitType(ListAttendanceQueryDto, ['page', 'limit'] as const) {}

export class DateRangeQueryDto extends OmitType(ExportAttendanceQueryDto, ['employeeId'] as const) {}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @IsString()
  @Length(8, 64)
  newPassword!: string;
}

export class UpdateWorkScheduleDto {
  /** HH:mm, e.g. 09:00 */
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'workStartTime must be HH:mm' })
  workStartTime!: string;

  /** Minutes after the start time that still count as on time */
  @IsInt()
  @Min(0)
  @Max(240)
  lateToleranceMinutes!: number;

  /** 0 = Sunday ... 6 = Saturday */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  workDays!: number[];
}

export class HolidayDto {
  /** YYYY-MM-DD */
  @IsDateString({ strict: true })
  date!: string;

  @IsString()
  @Length(2, 100)
  name!: string;
}

export class UpdateHolidayDto extends PartialType(HolidayDto) {}
