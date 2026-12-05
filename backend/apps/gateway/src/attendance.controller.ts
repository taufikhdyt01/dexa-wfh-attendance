import {
  AttendanceNoteDto,
  AttendanceView,
  ExportAttendanceQueryDto,
  JwtPayload,
  ListAttendanceQueryDto,
  MyAttendanceQueryDto,
  Paginated,
  PATTERNS,
  Role,
  rpcCall,
  SERVICES,
} from '@app/common';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { rm } from 'node:fs/promises';
import { attendanceCsv } from './attendance-csv';
import { withEmployees } from './employee-lookup';
import { photoUpload } from './photo-upload';
import { CurrentUser, Roles } from './security';

// ponytail: single CSV request capped at 5000 rows; stream or paginate if reports grow beyond that.
const EXPORT_LIMIT = 5000;

const photoBody = (withNotes: boolean) => ({
  schema: {
    type: 'object',
    required: ['photo'],
    properties: {
      photo: { type: 'string', format: 'binary', description: 'JPG, PNG or WEBP, max 2 MB' },
      ...(withNotes && { notes: { type: 'string', maxLength: 255 } }),
    },
  },
});

@ApiTags('Attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(
    @Inject(SERVICES.ATTENDANCE) private readonly attendance: ClientProxy,
    @Inject(SERVICES.EMPLOYEE) private readonly employees: ClientProxy,
  ) {}

  /** Records today's clock-in; date and time come from the server clock. */
  @Post('clock-in')
  @ApiConsumes('multipart/form-data')
  @ApiBody(photoBody(true))
  @UseInterceptors(FileInterceptor('photo', photoUpload))
  clockIn(
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() { notes }: AttendanceNoteDto,
  ) {
    return this.withPhoto(file, (photo) =>
      rpcCall<AttendanceView>(this.attendance, PATTERNS.ATTENDANCE_CLOCK_IN, { employeeId: user.sub, photo, notes }),
    );
  }

  /** Records today's clock-out; an open break is closed automatically. */
  @Post('clock-out')
  @ApiConsumes('multipart/form-data')
  @ApiBody(photoBody(false))
  @UseInterceptors(FileInterceptor('photo', photoUpload))
  clockOut(@CurrentUser() user: JwtPayload, @UploadedFile() file: Express.Multer.File | undefined) {
    return this.withPhoto(file, (photo) =>
      rpcCall<AttendanceView>(this.attendance, PATTERNS.ATTENDANCE_CLOCK_OUT, { employeeId: user.sub, photo }),
    );
  }

  @Post('breaks/start')
  @HttpCode(200)
  startBreak(@CurrentUser() user: JwtPayload) {
    return rpcCall<AttendanceView>(this.attendance, PATTERNS.ATTENDANCE_BREAK_START, user.sub);
  }

  @Post('breaks/end')
  @HttpCode(200)
  endBreak(@CurrentUser() user: JwtPayload) {
    return rpcCall<AttendanceView>(this.attendance, PATTERNS.ATTENDANCE_BREAK_END, user.sub);
  }

  /** Today's record for the signed-in user, or null before clock-in. */
  @Get('today')
  async today(@CurrentUser() user: JwtPayload) {
    return { data: await rpcCall<AttendanceView | null>(this.attendance, PATTERNS.ATTENDANCE_TODAY, user.sub) };
  }

  @Get('me')
  mine(@CurrentUser() user: JwtPayload, @Query() query: MyAttendanceQueryDto) {
    return rpcCall<Paginated<AttendanceView>>(this.attendance, PATTERNS.ATTENDANCE_FIND_ALL, {
      ...query,
      employeeId: user.sub,
    });
  }

  /** Attendance report for admin HRD (view only), joined with employee data from the employee service. */
  @Get()
  @Roles(Role.ADMIN)
  async findAll(@Query() query: ListAttendanceQueryDto) {
    const page = await rpcCall<Paginated<AttendanceView>>(this.attendance, PATTERNS.ATTENDANCE_FIND_ALL, query);
    return { ...page, data: await withEmployees(this.employees, page.data) };
  }

  /** The report as a CSV file, using the same filters. */
  @Get('export')
  @Roles(Role.ADMIN)
  @ApiProduces('text/csv')
  async export(@Query() query: ExportAttendanceQueryDto, @Res({ passthrough: true }) res: Response) {
    const page = await rpcCall<Paginated<AttendanceView>>(this.attendance, PATTERNS.ATTENDANCE_FIND_ALL, {
      ...query,
      page: 1,
      limit: EXPORT_LIMIT,
    });
    const rows = await withEmployees(this.employees, page.data);
    const range = [query.dateFrom, query.dateTo].filter(Boolean).join('_to_') || 'all';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-report-${range}.csv"`);
    return attendanceCsv(rows);
  }

  /** Deletes the stored photo when the service rejects the request, so no orphan files are left. */
  private async withPhoto<T>(file: Express.Multer.File | undefined, send: (photo: string) => Promise<T>): Promise<T> {
    if (!file) throw new BadRequestException('photo is required');
    try {
      return await send(file.filename);
    } catch (err) {
      await rm(file.path, { force: true });
      throw err;
    }
  }
}
