import { ListRequestsQueryDto, PATTERNS } from '@app/common';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CancelPayload,
  CreateCorrectionPayload,
  CreateLeavePayload,
  RequestsService,
  ReviewPayload,
} from './requests.service';

@Controller()
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @MessagePattern(PATTERNS.LEAVE_CREATE)
  createLeave(@Payload() payload: CreateLeavePayload) {
    return this.requests.createLeave(payload);
  }

  @MessagePattern(PATTERNS.LEAVE_FIND_ALL)
  findLeaves(@Payload() query: ListRequestsQueryDto) {
    return this.requests.findLeaves(query);
  }

  @MessagePattern(PATTERNS.LEAVE_CANCEL)
  cancelLeave(@Payload() payload: CancelPayload) {
    return this.requests.cancelLeave(payload);
  }

  @MessagePattern(PATTERNS.LEAVE_REVIEW)
  reviewLeave(@Payload() payload: ReviewPayload) {
    return this.requests.reviewLeave(payload);
  }

  @MessagePattern(PATTERNS.CORRECTION_CREATE)
  createCorrection(@Payload() payload: CreateCorrectionPayload) {
    return this.requests.createCorrection(payload);
  }

  @MessagePattern(PATTERNS.CORRECTION_FIND_ALL)
  findCorrections(@Payload() query: ListRequestsQueryDto) {
    return this.requests.findCorrections(query);
  }

  @MessagePattern(PATTERNS.CORRECTION_CANCEL)
  cancelCorrection(@Payload() payload: CancelPayload) {
    return this.requests.cancelCorrection(payload);
  }

  @MessagePattern(PATTERNS.CORRECTION_REVIEW)
  reviewCorrection(@Payload() payload: ReviewPayload) {
    return this.requests.reviewCorrection(payload);
  }
}
