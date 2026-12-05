import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Runs before any test module is imported; `.env` never overrides values set here.
process.env.JWT_SECRET ??= 'test-secret';
process.env.APP_TIMEZONE ??= 'Asia/Jakarta';
process.env.AUTH_PORT ??= '4001';
process.env.EMPLOYEE_PORT ??= '4002';
process.env.ATTENDANCE_PORT ??= '4003';
// Tests must never touch the real attendance database or upload folder.
process.env.ATTENDANCE_DB_NAME = 'attendance_test';
process.env.UPLOAD_DIR = mkdtempSync(join(tmpdir(), 'hris-uploads-'));
