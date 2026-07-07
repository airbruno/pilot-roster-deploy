import type { CalendarSegment, Duty, DutyClass } from "./types";
import { typeClass } from "./codes";
import { dateKey, formatTimeWithDayShift, monthKey, normalizeText } from "./dates";

export function typeToClass(type: unknown): DutyClass {
  return typeClass[normalizeText(type)] || "flight";
}

export function isBaseOnlyType(type: unknown): boolean {
  return ["reserve", "standby", "off"].includes(typeToClass(type));
}

export function dutyPlaceLabel(duty: Duty, separator = "-"): string {
  if (isBaseOnlyType(duty.type)) return duty.from || duty.to || duty.type;
  if (duty.from && duty.to) return `${duty.from}${separator}${duty.to}`;
  return duty.flight || duty.from || duty.to || duty.type;
}

export function dutyRoutePlain(duty: Duty): string {
  if (duty.from && duty.to) return `${duty.from} → ${duty.to}`;
  return dutyPlaceLabel(duty);
}

export function badgeLabel(duty: Duty): string {
  if (typeToClass(duty.type) === "standby" && /\bHSBE(?:-\d+)?\b/i.test(`${duty.flight || ""} ${duty.notes || ""}`)) {
    return "Sobreaviso (extra)";
  }
  return duty.type;
}

export function flightRadarUrl(flight: string): string {
  const slug = normalizeText(flight).replace(/[^a-z0-9]/g, "");
  return slug ? `https://www.flightradar24.com/data/flights/${slug}` : "";
}

export function formatDutyTimeRange(duty: Duty): string {
  if (!duty.start && !duty.end) return "";
  if (!duty.start) return formatTimeWithDayShift(duty.end, duty.start);
  if (!duty.end) return duty.start;
  return `${duty.start}-${formatTimeWithDayShift(duty.end, duty.start)}`;
}

export function sortDuties(duties: Duty[]): Duty[] {
  return [...duties].sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
}

export function dutyMonths(duties: Duty[]): Set<string> {
  return new Set(duties.map((duty) => duty.date?.slice(0, 7)).filter(Boolean));
}

export function dutiesForMonth(duties: Duty[], month: Date): Duty[] {
  const key = monthKey(month);
  return duties.filter((duty) => duty.date.startsWith(key));
}

export function dutiesForDate(duties: Duty[], key: string): Duty[] {
  return duties.filter((duty) => duty.date === key);
}

export function datesForVisibleMonth(month: Date): Array<{ date: Date; key: string }> {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return Array.from({ length: lastDay }, (_, index) => {
    const date = new Date(year, monthIndex, index + 1);
    return { date, key: dateKey(date) };
  });
}

export function isBetweenFlightDays(key: string, monthDuties: Duty[]): boolean {
  const before = [...monthDuties].reverse().find((duty) => duty.date < key && typeToClass(duty.type) === "flight");
  const after = monthDuties.find((duty) => duty.date > key && typeToClass(duty.type) === "flight");
  return Boolean(before && after);
}

export function isInactiveDate(duties: Duty[], key: string): boolean {
  const monthDuties = duties.filter((duty) => duty.date.startsWith(key.slice(0, 7)));
  return !dutiesForDate(duties, key).length && isBetweenFlightDays(key, monthDuties);
}

export function inactiveDatesForMonth(duties: Duty[], month: Date): string[] {
  const monthDuties = dutiesForMonth(duties, month);
  return datesForVisibleMonth(month)
    .filter(({ key }) => !monthDuties.some((duty) => duty.date === key) && isBetweenFlightDays(key, monthDuties))
    .map(({ key }) => key);
}

export function distinctDutyDays(monthDuties: Duty[], predicate: (duty: Duty) => boolean): number {
  return new Set(monthDuties.filter(predicate).map((duty) => duty.date)).size;
}

export function calendarSegments(
  monthDates: Array<{ date: Date; key: string }>,
  monthDuties: Duty[],
  currentToday: string,
): CalendarSegment[] {
  const segments: CalendarSegment[] = [];
  let emptyRun: Array<{ date: Date; key: string }> = [];
  const flushEmpty = () => {
    if (!emptyRun.length) return;
    if (emptyRun.length >= 2) {
      segments.push({ type: "empty-range", days: emptyRun.slice() });
    } else {
      emptyRun.forEach(({ date, key }) =>
        segments.push({ type: "day", date, key, dayDuties: [], inactive: false, isToday: false }),
      );
    }
    emptyRun = [];
  };
  monthDates.forEach(({ date, key }) => {
    const dayDuties = monthDuties.filter((duty) => duty.date === key);
    const inactive = !dayDuties.length && isBetweenFlightDays(key, monthDuties);
    const isToday = key === currentToday;
    if (!dayDuties.length && !inactive && !isToday) {
      emptyRun.push({ date, key });
      return;
    }
    flushEmpty();
    segments.push({ type: "day", date, key, dayDuties, inactive, isToday });
  });
  flushEmpty();
  return segments;
}
