import NepaliDate from "nepali-date-converter";

export default NepaliDate;
export { NepaliDate };

export interface NepaliDateResult {
  year: number;
  month: number; // 1-indexed (1-12)
  day: number; // 1-indexed (1-32)
  str: string; // "YYYY/MM/DD"
}

/**
 * Converts Gregorian (AD) date to Nepali Bikram Sambat (BS) using nepali-date-converter
 */
export function adToBs(dateInput: Date | string | number): NepaliDateResult {
  const dateObj =
    typeof dateInput === "string" || typeof dateInput === "number"
      ? new Date(dateInput)
      : dateInput;

  const d = isNaN(dateObj.getTime()) ? new NepaliDate() : new NepaliDate(dateObj);
  const year = d.getYear();
  const month = d.getMonth() + 1; // 1-indexed
  const day = d.getDate();
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  return {
    year,
    month,
    day,
    str: `${year}/${mm}/${dd}`,
  };
}

/**
 * Formats date into "YYYY/MM/DD" in Bikram Sambat using nepali-date-converter
 */
export function formatBsDate(dateInput: Date | string | number): string {
  const dateObj =
    typeof dateInput === "string" || typeof dateInput === "number"
      ? new Date(dateInput)
      : dateInput;

  if (isNaN(dateObj.getTime())) return "";
  const d = new NepaliDate(dateObj);
  return d.format("YYYY/MM/DD");
}

/**
 * Formats date into standard Nepali Fiscal Year (e.g. "2081/082" or "2082/083")
 * In Nepal, the fiscal year starts in Shrawan (Month 4) and ends in Ashad (Month 3).
 */
export function getFiscalYear(dateInput: Date | string | number = new Date()): string {
  const dateObj =
    typeof dateInput === "string" || typeof dateInput === "number"
      ? new Date(dateInput)
      : dateInput;

  const d = isNaN(dateObj.getTime()) ? new NepaliDate() : new NepaliDate(dateObj);
  const year = d.getYear();
  const month = d.getMonth() + 1; // 1 = Baisakh, 4 = Shrawan

  if (month >= 4) {
    const nextYearSuffix = String((year + 1) % 100).padStart(3, "0");
    return `${year}/${nextYearSuffix}`;
  } else {
    const prevYear = year - 1;
    const curYearSuffix = String(year % 100).padStart(3, "0");
    return `${prevYear}/${curYearSuffix}`;
  }
}

export const BS_MONTH_NAMES = [
  "Baisakh",
  "Jestha",
  "Ashad",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Timezone-safe conversion from AD "YYYY-MM-DD" to BS "YYYY-MM-DD".
 */
export function adStringToBsString(adStr: string): string {
  if (!adStr) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(adStr.trim());
  if (!match) return "";
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const localDate = new Date(y, m - 1, d);
  if (
    isNaN(localDate.getTime()) ||
    localDate.getFullYear() !== y ||
    localDate.getMonth() !== m - 1 ||
    localDate.getDate() !== d
  ) {
    return "";
  }
  try {
    const bs = new NepaliDate(localDate);
    return `${bs.getYear()}-${pad2(bs.getMonth() + 1)}-${pad2(bs.getDate())}`;
  } catch {
    return "";
  }
}

/**
 * Timezone-safe conversion from BS "YYYY-MM-DD" or "YYYY/MM/DD" to AD "YYYY-MM-DD".
 * Returns null if the BS date is invalid or out of range.
 */
export function bsStringToAdString(bsStr: string): string | null {
  if (!bsStr) return null;
  const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(bsStr.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1970 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 32) return null;
  try {
    const bs = new NepaliDate(y, m - 1, d);
    if (bs.getYear() !== y || bs.getMonth() + 1 !== m || bs.getDate() !== d) {
      return null;
    }
    const js = bs.toJsDate();
    return `${js.getFullYear()}-${pad2(js.getMonth() + 1)}-${pad2(js.getDate())}`;
  } catch {
    return null;
  }
}

export function getBsMonthDays(year: number, monthIndex0: number): number {
  let days = 29;
  for (let d = 29; d <= 32; d++) {
    try {
      const test = new NepaliDate(year, monthIndex0, d);
      if (test.getYear() === year && test.getMonth() === monthIndex0 && test.getDate() === d) {
        days = d;
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  return days;
}

export function getBsMonthStartWeekday(year: number, monthIndex0: number): number {
  const first = new NepaliDate(year, monthIndex0, 1);
  return first.toJsDate().getDay();
}
