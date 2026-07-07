export const monthNames: Record<string, number> = {
  jan: 1, janeiro: 1,
  feb: 2, fev: 2, fevereiro: 2,
  mar: 3, marco: 3, "março": 3,
  apr: 4, abr: 4, abril: 4,
  may: 5, mai: 5, maio: 5,
  jun: 6, junho: 6,
  jul: 7, julho: 7,
  aug: 8, ago: 8, agosto: 8,
  sep: 9, set: 9, setembro: 9,
  oct: 10, out: 10, outubro: 10,
  nov: 11, novembro: 11,
  dec: 12, dez: 12, dezembro: 12,
};

export function normalizeText(value: unknown): string {
  return String(value || "")
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export function normalizeTime(value: unknown): string {
  const raw = String(value || "").trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})$/) || raw.match(/^(\d{2})(\d{2})$/);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return "";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

export function minutesFromTime(value: unknown): number | null {
  const normalized = normalizeTime(value);
  if (!normalized) return null;
  const [hours, minutes] = normalized.split(":").map(Number);
  return hours * 60 + minutes;
}

export function isRealCalendarDate(isoDate: string): boolean {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function parseDate(value: unknown): string {
  const raw = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return isRealCalendarDate(raw) ? raw : "";
  const match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (!match) return "";
  const day = match[1].padStart(2, "0");
  const month = match[2].padStart(2, "0");
  const year = match[3].length === 2 ? `20${match[3]}` : match[3];
  const isoDate = `${year}-${month}-${day}`;
  return isRealCalendarDate(isoDate) ? isoDate : "";
}

export function parseFlexibleDate(value: unknown, fallbackYear: number): string {
  const raw = String(value || "").trim();
  const compactRosterDate = raw.match(/^(\d{1,2})-([A-Za-zçÇ]{3,9})-(\d{2,4})/);
  if (compactRosterDate) {
    const month = monthNames[normalizeText(compactRosterDate[2])];
    const year = compactRosterDate[3].length === 2 ? `20${compactRosterDate[3]}` : compactRosterDate[3];
    if (month) return `${year}-${String(month).padStart(2, "0")}-${compactRosterDate[1].padStart(2, "0")}`;
  }

  const rosterDate = raw.match(/\b(\d{1,2})[-\s]([A-Za-zçÇ]{3,9})[-\s](\d{2,4})\b/);
  if (rosterDate) {
    const month = monthNames[normalizeText(rosterDate[2])];
    const year = rosterDate[3].length === 2 ? `20${rosterDate[3]}` : rosterDate[3];
    if (month) return `${year}-${String(month).padStart(2, "0")}-${rosterDate[1].padStart(2, "0")}`;
  }

  const numeric = raw.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (numeric) {
    const day = numeric[1].padStart(2, "0");
    const month = numeric[2].padStart(2, "0");
    const year = numeric[3]
      ? numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]
      : String(fallbackYear);
    return `${year}-${month}-${day}`;
  }

  const named = normalizeText(raw).match(/\b(\d{1,2})\s*([a-zç]{3,9})\b/);
  if (named && monthNames[named[2]]) {
    return `${fallbackYear}-${String(monthNames[named[2]]).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
  }
  return "";
}

export function isNextDayTime(start: string, end: string): boolean {
  const startMinutes = minutesFromTime(start);
  const endMinutes = minutesFromTime(end);
  return startMinutes !== null && endMinutes !== null && endMinutes < startMinutes;
}

export function elapsedMinutesBetween(start: string, end: string): number | null {
  const startMinutes = minutesFromTime(start);
  const endMinutes = minutesFromTime(end);
  if (startMinutes === null || endMinutes === null) return null;
  return endMinutes >= startMinutes ? endMinutes - startMinutes : 24 * 60 - startMinutes + endMinutes;
}

export function formatTimeWithDayShift(time: string, referenceTime: string): string {
  if (!time) return "";
  return isNextDayTime(referenceTime, time) ? `${time} (+1)` : time;
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function startOfCurrentMonth(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function formatMonth(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(date);
}

export function formatDate(
  dateString: string,
  options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", weekday: "short" },
): string {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", options).format(new Date(year, month - 1, day));
}

export function formatWeekdayName(date: Date): string {
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" })
    .format(date)
    .toLocaleLowerCase("pt-BR");
  return weekday.charAt(0).toLocaleUpperCase("pt-BR") + weekday.slice(1);
}

export function extractScheduleYear(text: unknown, fallbackYear: number = new Date().getFullYear()): number {
  const yearMatch = String(text).match(/\b(20\d{2})\b/);
  return yearMatch ? Number(yearMatch[1]) : fallbackYear;
}
