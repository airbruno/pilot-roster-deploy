import { expect, test } from "vitest";
import { normalizeDuty } from "../src/domain/parser";
import {
  calendarSegments,
  datesForVisibleMonth,
  distinctDutyDays,
  dutiesForMonth,
  inactiveDatesForMonth,
  isInactiveDate,
  typeToClass,
} from "../src/domain/duties";
import type { CalendarSegment, Duty } from "../src/domain/types";

function julyRoster(): Duty[] {
  return [
    { date: "2026-07-05", type: "Folga", from: "GRU" },
    { date: "2026-07-06", type: "Voo", flight: "LA3000", from: "CGH", to: "BSB", start: "06:00", end: "07:50", reportTime: "05:15" },
    { date: "2026-07-08", type: "Voo", flight: "LA3267", from: "BSB", to: "RBR", start: "22:05", end: "01:30" },
    { date: "2026-07-10", type: "Sobreaviso", from: "GRU", start: "18:00", end: "23:00" },
    { date: "2026-07-11", type: "Reserva", from: "GRU", start: "09:00", end: "17:00" },
  ].map((duty) => normalizeDuty(duty)!);
}

const JULY = new Date(2026, 6, 1);

test("resumo conta dias distintos por tipo, nao itens", () => {
  const duties = [
    { date: "2026-07-05", type: "Folga", from: "GRU" },
    { date: "2026-07-05", type: "Folga", from: "GRU", notes: "dup" },
    { date: "2026-07-09", type: "Sobreaviso", from: "GRU", start: "08:00", end: "14:00" },
    { date: "2026-07-09", type: "Sobreaviso", from: "GRU", start: "18:00", end: "23:00" },
  ].map((duty) => normalizeDuty(duty)!);
  const month = dutiesForMonth(duties, JULY);
  expect(distinctDutyDays(month, (duty) => typeToClass(duty.type) === "off")).toBe(1);
  expect(distinctDutyDays(month, (duty) => typeToClass(duty.type) === "standby")).toBe(1);
});

test("dia sem dados entre dois voos e inativo (pernoite)", () => {
  const duties = julyRoster();
  expect(isInactiveDate(duties, "2026-07-07")).toBe(true);
  expect(inactiveDatesForMonth(duties, JULY)).toContain("2026-07-07");
});

test("calendarSegments colapsa corridas de 2+ dias vazios e preserva dias com dados", () => {
  const duties = julyRoster();
  const segments = calendarSegments(datesForVisibleMonth(JULY), dutiesForMonth(duties, JULY), "2026-07-06");
  const dayKeys = segments.filter((s): s is Extract<CalendarSegment, { type: "day" }> => s.type === "day").map((s) => s.key);
  const ranges = segments.filter((s) => s.type === "empty-range");

  expect(dayKeys).toContain("2026-07-06");
  expect(dayKeys).toContain("2026-07-07"); // inativo continua como dia
  expect(dayKeys).toContain("2026-07-09"); // vazio isolado entre 8 e 10 nao colapsa
  expect(ranges.length).toBe(2); // 1-4 e 12-31
  const today = segments.find((s) => s.type === "day" && s.key === "2026-07-06");
  expect(today && today.type === "day" && today.isToday).toBe(true);
});

test("mes sem itens colapsa tudo num unico bloco", () => {
  const duties = julyRoster();
  const august = new Date(2026, 7, 1);
  const segments = calendarSegments(datesForVisibleMonth(august), dutiesForMonth(duties, august), "2026-07-06");
  expect(segments.filter((s) => s.type === "day")).toHaveLength(0);
  expect(segments.filter((s) => s.type === "empty-range")).toHaveLength(1);
});
