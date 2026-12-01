import { describe, it, expect } from 'vitest';
import { getMonthPresetRange } from '../utils/datePresets';

describe('getMonthPresetRange', () => {
  it('computes current and previous month bounds in WIB for December 2026', () => {
    const ref = new Date('2026-12-01T08:00:00Z'); // 15:00 WIB

    const mtd = getMonthPresetRange('mtd', ref);
    expect(mtd).toEqual({
      year: 2026,
      monthIndex: 11,
      monthName: 'Desember',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    const prev = getMonthPresetRange('prev_month', ref);
    expect(prev).toEqual({
      year: 2026,
      monthIndex: 10,
      monthName: 'November',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
    });
  });

  it('handles year rollover cleanly when current month is January', () => {
    const ref = new Date('2027-01-01T01:00:00Z'); // 08:00 WIB on Jan 1
    const prev = getMonthPresetRange('prev_month', ref);
    expect(prev).toEqual({
      year: 2026,
      monthIndex: 11,
      monthName: 'Desember',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
  });

  it('handles leap year February correctly', () => {
    const ref = new Date('2028-02-15T05:00:00Z');
    const mtd = getMonthPresetRange('mtd', ref);
    expect(mtd.endDate).toBe('2028-02-29');
  });
});
