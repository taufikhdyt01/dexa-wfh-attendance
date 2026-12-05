import { today } from './attendance.service';

describe('today()', () => {
  it('uses the company time zone (Asia/Jakarta, UTC+7), not UTC', () => {
    expect(today(new Date('2026-12-04T16:59:59Z'))).toBe('2026-12-04');
    expect(today(new Date('2026-12-04T17:00:00Z'))).toBe('2026-12-05');
  });
});
