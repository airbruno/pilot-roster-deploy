import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./harness.mjs";

const { app } = await loadApp();

test("parseDate aceita ISO e dd/mm/aaaa", () => {
  assert.equal(app.parseDate("2026-07-15"), "2026-07-15");
  assert.equal(app.parseDate("15/07/2026"), "2026-07-15");
  assert.equal(app.parseDate("5/7/26"), "2026-07-05");
});

test("parseDate rejeita valores invalidos", () => {
  assert.equal(app.parseDate(""), "");
  assert.equal(app.parseDate("abc"), "");
  assert.equal(app.parseDate("2026-07"), "");
  assert.equal(app.parseDate(null), "");
});

test("parseDate rejeita datas impossiveis (ex.: 31 de fevereiro)", () => {
  assert.equal(app.parseDate("31/02/2026"), "");
  assert.equal(app.parseDate("2026-02-31"), "");
  assert.equal(app.parseDate("2026-13-01"), "");
  assert.equal(app.parseDate("00/01/2026"), "");
});

test("parseFlexibleDate entende formatos de roster", () => {
  assert.equal(app.parseFlexibleDate("11-Jul-2026", 2026), "2026-07-11");
  assert.equal(app.parseFlexibleDate("11-julho-26", 2026), "2026-07-11");
  assert.equal(app.parseFlexibleDate("11/07", 2026), "2026-07-11");
  assert.equal(app.parseFlexibleDate("sem data aqui", 2026), "");
});

test("normalizeTime normaliza e valida horarios", () => {
  assert.equal(app.normalizeTime("9:30"), "09:30");
  assert.equal(app.normalizeTime("0930"), "09:30");
  assert.equal(app.normalizeTime("23:59"), "23:59");
  assert.equal(app.normalizeTime(""), "");
  assert.equal(app.normalizeTime("9h30"), "");
});

test("normalizeTime rejeita horarios fora do relogio", () => {
  assert.equal(app.normalizeTime("25:00"), "");
  assert.equal(app.normalizeTime("12:75"), "");
  assert.equal(app.normalizeTime("2475"), "");
});

test("minutesFromTime devolve null para entrada invalida", () => {
  assert.equal(app.minutesFromTime("08:30"), 510);
  assert.equal(app.minutesFromTime("banana"), null);
  assert.equal(app.minutesFromTime(""), null);
});

test("normalizeDuty exige data e normaliza campos", () => {
  assert.equal(app.normalizeDuty({ type: "Voo" }), null);
  const duty = app.normalizeDuty({
    date: "15/07/2026",
    from: " gru ",
    to: "gig",
    flight: " LA1234 ",
    type: "Voo",
  });
  assert.equal(duty.date, "2026-07-15");
  assert.equal(duty.from, "GRU");
  assert.equal(duty.to, "GIG");
  assert.equal(duty.flight, "LA1234");
  assert.ok(duty.id);
});

test("typeToClass mapeia tipos com e sem acento", () => {
  assert.equal(app.typeToClass("Folga"), "off");
  assert.equal(app.typeToClass("FÉRIAS"), "off");
  assert.equal(app.typeToClass("Sobreaviso"), "standby");
  assert.equal(app.typeToClass("Reserva"), "reserve");
  assert.equal(app.typeToClass("Treinamento online"), "training");
  assert.equal(app.typeToClass("tipo desconhecido"), "flight");
});

test("escapeHtml neutraliza conteudo perigoso vindo do PDF", () => {
  assert.equal(
    app.escapeHtml(`<img src=x onerror="alert(1)">`),
    "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;",
  );
});
