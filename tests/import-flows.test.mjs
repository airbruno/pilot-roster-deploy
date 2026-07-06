import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./harness.mjs";

const rosterJulho = [
  "Escala Julho 2026",
  "10-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50",
  "11-Jul-2026 DO GRU 00:00 23:59",
  "12-Jul-2026 ASB1 GRU 09:00 17:00",
].join("\n");

const rosterJulhoAtualizado = [
  "Escala Julho 2026",
  "10-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50",
  "11-Jul-2026 08:20 LA4111 FO BSB 09:00 REC 11:10",
  "12-Jul-2026 ASB1 GRU 09:00 17:00",
  "13-Jul-2026 DO GRU 00:00 23:59",
].join("\n");

const rosterAgosto = [
  "Escala Agosto 2026",
  "02-Ago-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50",
].join("\n");

test("importar escala popula estado, mes visivel e persiste local", async () => {
  const { app, localStorage, querySelector } = await loadApp();
  app.importDuties(rosterJulho, "teste");
  assert.equal(app.state.duties.length, 3);
  assert.equal(app.monthKey(app.state.visibleMonth), "2026-07");
  const stored = JSON.parse(localStorage.getItem("pilot-family-schedule-v1"));
  assert.equal(stored.duties.length, 3);
  const status = querySelector("#importStatus");
  assert.match(status.innerHTML, /3 item\(ns\) importado\(s\)/);
  assert.match(status.className, /ok/);
});

test("reimportar a mesma escala substitui o mes (nao duplica)", async () => {
  const { app } = await loadApp();
  app.importDuties(rosterJulho, "teste");
  app.importDuties(rosterJulho, "teste");
  assert.equal(app.state.duties.length, 3);
});

test("reimportar escala corrigida substitui apenas o mes afetado", async () => {
  const { app } = await loadApp();
  app.importDuties(rosterJulho, "teste");
  app.importDuties(rosterAgosto, "teste");
  assert.equal(app.state.duties.length, 4);
  app.importDuties(rosterJulhoAtualizado, "teste");
  const julho = app.state.duties.filter((duty) => duty.date.startsWith("2026-07"));
  const agosto = app.state.duties.filter((duty) => duty.date.startsWith("2026-08"));
  assert.equal(julho.length, 4);
  assert.equal(agosto.length, 1);
});

test("importar texto sem itens validos mostra erro e mantem escala anterior", async () => {
  const { app, querySelector } = await loadApp();
  app.importDuties(rosterJulho, "teste");
  app.importDuties("texto sem nada de escala", "teste");
  assert.equal(app.state.duties.length, 3);
  assert.match(querySelector("#importStatus").className, /error/);
});

test("addDuty insere item mantendo ordenacao por data e hora", async () => {
  const { app } = await loadApp();
  app.importDuties(rosterJulho, "teste");
  app.addDuty(app.normalizeDuty({ date: "2026-07-10", start: "02:00", type: "Voo", from: "GIG", to: "CGH", flight: "LA9999" }));
  assert.equal(app.state.duties[0].flight, "LA9999");
});

test("escala salva localmente e restaurada por loadLocal", async () => {
  const first = await loadApp();
  first.app.importDuties(rosterJulho, "teste");
  const snapshot = first.localStorage.getItem("pilot-family-schedule-v1");

  const second = await loadApp();
  second.localStorage.setItem("pilot-family-schedule-v1", snapshot);
  second.app.loadLocal();
  assert.equal(second.app.state.duties.length, 3);
});

test("resumo da importacao avisa sobre voos incompletos", async () => {
  const { app } = await loadApp();
  const duties = app.parseScheduleText(JSON.stringify([
    { date: "2026-07-10", type: "Voo", flight: "LA1234", from: "GRU" },
  ]));
  const summary = app.importSummary(duties);
  assert.ok(summary.warnings.some((warning) => warning.includes("origem, destino ou horário")));
});
