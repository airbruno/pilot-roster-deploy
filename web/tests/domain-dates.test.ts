import { describe, expect, test } from "vitest";
import {
  extractScheduleYear,
  minutesFromTime,
  monthKey,
  normalizeText,
  normalizeTime,
  parseDate,
  parseFlexibleDate,
  startOfCurrentMonth,
} from "../src/domain/dates";

describe("parseDate", () => {
  test("aceita ISO e dd/mm/aaaa", () => {
    expect(parseDate("2026-07-15")).toBe("2026-07-15");
    expect(parseDate("15/07/2026")).toBe("2026-07-15");
    expect(parseDate("5/7/26")).toBe("2026-07-05");
  });

  test("rejeita valores invalidos", () => {
    expect(parseDate("")).toBe("");
    expect(parseDate("abc")).toBe("");
    expect(parseDate("2026-07")).toBe("");
    expect(parseDate(null)).toBe("");
  });

  test("rejeita datas impossiveis (31 de fevereiro etc.)", () => {
    expect(parseDate("31/02/2026")).toBe("");
    expect(parseDate("2026-02-31")).toBe("");
    expect(parseDate("2026-13-01")).toBe("");
    expect(parseDate("00/01/2026")).toBe("");
  });
});

test("parseFlexibleDate entende formatos de roster", () => {
  expect(parseFlexibleDate("11-Jul-2026", 2026)).toBe("2026-07-11");
  expect(parseFlexibleDate("11-julho-26", 2026)).toBe("2026-07-11");
  expect(parseFlexibleDate("11/07", 2026)).toBe("2026-07-11");
  expect(parseFlexibleDate("sem data aqui", 2026)).toBe("");
});

describe("normalizeTime", () => {
  test("normaliza formatos validos", () => {
    expect(normalizeTime("9:30")).toBe("09:30");
    expect(normalizeTime("0930")).toBe("09:30");
    expect(normalizeTime("23:59")).toBe("23:59");
  });

  test("rejeita entradas invalidas e horarios fora do relogio", () => {
    expect(normalizeTime("")).toBe("");
    expect(normalizeTime("9h30")).toBe("");
    expect(normalizeTime("25:00")).toBe("");
    expect(normalizeTime("12:75")).toBe("");
    expect(normalizeTime("2475")).toBe("");
  });
});

test("minutesFromTime devolve null para entrada invalida", () => {
  expect(minutesFromTime("08:30")).toBe(510);
  expect(minutesFromTime("banana")).toBeNull();
  expect(minutesFromTime("")).toBeNull();
});

test("normalizeText remove acentos", () => {
  expect(normalizeText("FÉRIAS")).toBe("ferias");
  expect(normalizeText("Programação")).toBe("programacao");
});

test("startOfCurrentMonth devolve o primeiro dia do mes atual", () => {
  const now = new Date();
  expect(monthKey(startOfCurrentMonth())).toBe(monthKey(now));
  expect(startOfCurrentMonth().getDate()).toBe(1);
});

test("extractScheduleYear detecta o ano no texto", () => {
  expect(extractScheduleYear("Escala de julho de 2027")).toBe(2027);
  expect(extractScheduleYear("sem ano", 2030)).toBe(2030);
});
