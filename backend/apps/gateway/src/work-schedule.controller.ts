import {
  DateRangeQueryDto,
  HolidayDto,
  HolidayView,
  PATTERNS,
  Role,
  rpcCall,
  SERVICES,
  UpdateHolidayDto,
  UpdateWorkScheduleDto,
  WorkScheduleView,
} from '@app/common';
import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from './security';

/** Work hours, work days and holidays. Everyone can read them; only admin HRD can change them. */
@ApiTags('Work schedule')
@ApiBearerAuth()
@Controller('work-schedule')
export class WorkScheduleController {
  constructor(
    @Inject(SERVICES.ATTENDANCE) private readonly attendance: ClientProxy,
  ) {}

  @Get()
  get() {
    return rpcCall<WorkScheduleView>(
      this.attendance,
      PATTERNS.SCHEDULE_GET,
      {},
    );
  }

  @Put()
  @Roles(Role.ADMIN)
  update(@Body() dto: UpdateWorkScheduleDto) {
    return rpcCall<WorkScheduleView>(
      this.attendance,
      PATTERNS.SCHEDULE_UPDATE,
      dto,
    );
  }

  @Get('holidays')
  holidays(@Query() range: DateRangeQueryDto) {
    return rpcCall<HolidayView[]>(
      this.attendance,
      PATTERNS.HOLIDAY_FIND_ALL,
      range,
    );
  }

  @Post('holidays')
  @Roles(Role.ADMIN)
  createHoliday(@Body() dto: HolidayDto) {
    return rpcCall<HolidayView>(this.attendance, PATTERNS.HOLIDAY_CREATE, dto);
  }

  @Patch('holidays/:id')
  @Roles(Role.ADMIN)
  updateHoliday(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateHolidayDto,
  ) {
    return rpcCall<HolidayView>(this.attendance, PATTERNS.HOLIDAY_UPDATE, {
      id,
      dto,
    });
  }

  @Delete('holidays/:id')
  @Roles(Role.ADMIN)
  removeHoliday(@Param('id', ParseIntPipe) id: number) {
    return rpcCall<{ id: number }>(
      this.attendance,
      PATTERNS.HOLIDAY_REMOVE,
      id,
    );
  }
}
