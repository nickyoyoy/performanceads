const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export interface MonthPresetRange {
  year: number;
  monthIndex: number; // 0-11
  monthName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

function getWibYearMonth(referenceDate: Date = new Date()): {
  year: number;
  month: number; // 1-12
} {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).format(referenceDate);

  const [yStr, mStr] = formatted.split('-');
  return {
    year: parseInt(yStr, 10),
    month: parseInt(mStr, 10),
  };
}

/**
 * Computes the start/end YYYY-MM-DD bounds and display metadata for
 * 'mtd' (current WIB month) or 'prev_month' (previous WIB month).
 */
export function getMonthPresetRange(
  preset: 'mtd' | 'prev_month',
  referenceDate: Date = new Date()
): MonthPresetRange {
  const { year, month } = getWibYearMonth(referenceDate);
  const offset = preset === 'prev_month' ? -1 : 0;

  const target = new Date(Date.UTC(year, month - 1 + offset, 1));
  const targetYear = target.getUTCFullYear();
  const targetMonthIndex = target.getUTCMonth(); // 0-11
  const targetMonthNum = targetMonthIndex + 1;
  const lastDay = new Date(Date.UTC(targetYear, targetMonthNum, 0)).getUTCDate();

  const mm = String(targetMonthNum).padStart(2, '0');
  const ddEnd = String(lastDay).padStart(2, '0');

  return {
    year: targetYear,
    monthIndex: targetMonthIndex,
    monthName: MONTH_NAMES_ID[targetMonthIndex],
    startDate: `${targetYear}-${mm}-01`,
    endDate: `${targetYear}-${mm}-${ddEnd}`,
  };
}
