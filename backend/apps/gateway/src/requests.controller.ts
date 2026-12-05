import {
  CorrectionView,
  CreateCorrectionDto,
  CreateLeaveDto,
  JwtPayload,
  LeaveRequestView,
  ListRequestsQueryDto,
  MyRequestsQueryDto,
  Paginated,
  PATTERNS,
  Role,
  rpcCall,
  SERVICES,
  ReviewRequestDto,
} from '@app/common';
import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { withEmployees } from './employee-lookup';
import { CurrentUser, Roles } from './security';

/** Patterns for one kind of request reviewed by admin HRD. */
interface RequestPatterns {
  create: string;
  findAll: string;
  cancel: string;
  review: string;
}

/**
 * Same lifecycle for leave and clock-out corrections: the employee submits or cancels their own,
 * admin HRD lists everyone's and approves or rejects.
 */
abstract class ReviewableRequestsController<T extends { employeeId: number }> {
  constructor(
    protected readonly attendance: ClientProxy,
    protected readonly employees: ClientProxy,
    private readonly patterns: RequestPatterns,
  ) {}

  protected submit(user: JwtPayload, dto: object) {
    return rpcCall<T>(this.attendance, this.patterns.create, {
      ...dto,
      employeeId: user.sub,
    });
  }

  @Get('me')
  mine(@CurrentUser() user: JwtPayload, @Query() query: MyRequestsQueryDto) {
    return rpcCall<Paginated<T>>(this.attendance, this.patterns.findAll, {
      ...query,
      employeeId: user.sub,
    });
  }

  @Get()
  @Roles(Role.ADMIN)
  async findAll(@Query() query: ListRequestsQueryDto) {
    const page = await rpcCall<Paginated<T>>(
      this.attendance,
      this.patterns.findAll,
      query,
    );
    return { ...page, data: await withEmployees(this.employees, page.data) };
  }

  @Patch(':id/cancel')
  cancel(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return rpcCall<T>(this.attendance, this.patterns.cancel, {
      id,
      employeeId: user.sub,
    });
  }

  @Patch(':id/review')
  @Roles(Role.ADMIN)
  review(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewRequestDto,
  ) {
    return rpcCall<T>(this.attendance, this.patterns.review, {
      ...dto,
      id,
      reviewerId: user.sub,
    });
  }
}

@ApiTags('Leave requests')
@ApiBearerAuth()
@Controller('leave-requests')
export class LeaveRequestsController extends ReviewableRequestsController<LeaveRequestView> {
  constructor(
    @Inject(SERVICES.ATTENDANCE) attendance: ClientProxy,
    @Inject(SERVICES.EMPLOYEE) employees: ClientProxy,
  ) {
    super(attendance, employees, {
      create: PATTERNS.LEAVE_CREATE,
      findAll: PATTERNS.LEAVE_FIND_ALL,
      cancel: PATTERNS.LEAVE_CANCEL,
      review: PATTERNS.LEAVE_REVIEW,
    });
  }

  /** Annual leave, sick leave or permission for one or more days. */
  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateLeaveDto) {
    return this.submit(user, dto);
  }
}

@ApiTags('Clock-out corrections')
@ApiBearerAuth()
@Controller('attendance-corrections')
export class CorrectionsController extends ReviewableRequestsController<CorrectionView> {
  constructor(
    @Inject(SERVICES.ATTENDANCE) attendance: ClientProxy,
    @Inject(SERVICES.EMPLOYEE) employees: ClientProxy,
  ) {
    super(attendance, employees, {
      create: PATTERNS.CORRECTION_CREATE,
      findAll: PATTERNS.CORRECTION_FIND_ALL,
      cancel: PATTERNS.CORRECTION_CANCEL,
      review: PATTERNS.CORRECTION_REVIEW,
    });
  }

  /** Asks admin HRD to fill in a forgotten clock-out on a past day. */
  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateCorrectionDto) {
    return this.submit(user, dto);
  }
}
