import {
  AttendanceNoteDto,
  AttendanceView,
  EmployeeView,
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
  Inject,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { rm } from 'node:fs/promises';
import { photoUpload } from './photo-upload';
import { CurrentUser, Roles } from './security';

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

  /** Records today's check-in; date and time come from the server clock. */
  @Post('check-in')
  @ApiConsumes('multipart/form-data')
  @ApiBody(photoBody(true))
  @UseInterceptors(FileInterceptor('photo', photoUpload))
  checkIn(
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() { notes }: AttendanceNoteDto,
  ) {
    return this.withPhoto(file, (photo) =>
      rpcCall<AttendanceView>(this.attendance, PATTERNS.ATTENDANCE_CHECK_IN, { employeeId: user.sub, photo, notes }),
    );
  }

  @Post('check-out')
  @ApiConsumes('multipart/form-data')
  @ApiBody(photoBody(false))
  @UseInterceptors(FileInterceptor('photo', photoUpload))
  checkOut(@CurrentUser() user: JwtPayload, @UploadedFile() file: Express.Multer.File | undefined) {
    return this.withPhoto(file, (photo) =>
      rpcCall<AttendanceView>(this.attendance, PATTERNS.ATTENDANCE_CHECK_OUT, { employeeId: user.sub, photo }),
    );
  }

  /** Today's record for the signed-in user, or null before check-in. */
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

  /** Monitoring for admin HRD (view only), joined with employee data from the employee service. */
  @Get()
  @Roles(Role.ADMIN)
  async findAll(@Query() query: ListAttendanceQueryDto) {
    const page = await rpcCall<Paginated<AttendanceView>>(this.attendance, PATTERNS.ATTENDANCE_FIND_ALL, query);
    const ids = [...new Set(page.data.map((a) => a.employeeId))];
    const employees = await rpcCall<EmployeeView[]>(this.employees, PATTERNS.EMPLOYEE_FIND_BY_IDS, ids);
    const byId = new Map(employees.map((e) => [e.id, e]));
    return {
      ...page,
      data: page.data.map((a) => {
        const e = byId.get(a.employeeId);
        return {
          ...a,
          employee: e
            ? { id: e.id, employeeCode: e.employeeCode, fullName: e.fullName, department: e.department, position: e.position }
            : null,
        };
      }),
    };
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
