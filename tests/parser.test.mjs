import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./harness.mjs";

const { app } = await loadApp();

test("texto vazio ou sem escala nao gera itens", () => {
  assert.equal(app.parseScheduleText("").length, 0);
  assert.equal(app.parseScheduleText("   \n\n  ").length, 0);
  assert.equal(app.parseScheduleText("relatorio sem datas nem horarios").length, 0);
});

test("conteudo binario de PDF malformado nao gera itens nem lanca erro", () => {
  const junk = "%PDF-1.4\n%âãÏÓ\nxref 0 12 trailer <</Root 1 0 R>> startxref 116 %%EOF";
  assert.equal(app.parseScheduleText(junk).length, 0);
});

test("JSON de escala e aceito (array e objeto com duties)", () => {
  const duty = { date: "2026-07-10", type: "Folga", from: "GRU" };
  assert.equal(app.parseScheduleText(JSON.stringify([duty])).length, 1);
  assert.equal(app.parseScheduleText(JSON.stringify({ duties: [duty] })).length, 1);
});

test("JSON com registros sem data descarta apenas os invalidos", () => {
  const parsed = app.parseScheduleText(JSON.stringify([
    { date: "2026-07-10", type: "Folga" },
    { type: "Voo", flight: "LA1234" },
  ]));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].date, "2026-07-10");
});

test("CSV com cabecalho em portugues", () => {
  const csv = "data,inicio,fim,tipo,origem,destino,voo\n15/07/2026,08:00,09:05,Voo,GRU,GIG,LA1234";
  const parsed = app.parseScheduleText(csv);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].flight, "LA1234");
  assert.equal(parsed[0].from, "GRU");
  assert.equal(parsed[0].date, "2026-07-15");
});

test("linha compacta do iFlight Neo vira voo com rota e horarios", () => {
  const text = "Escala Julho 2026\n15-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50";
  const parsed = app.parseScheduleText(text);
  assert.equal(parsed.length, 1);
  const duty = parsed[0];
  assert.equal(duty.type, "Voo");
  assert.equal(duty.flight, "LA3000");
  assert.equal(duty.from, "CGH");
  assert.equal(duty.to, "BSB");
  assert.equal(duty.start, "06:00");
  assert.equal(duty.end, "07:50");
  assert.equal(duty.reportTime, "05:15");
});

test("codigos iFlight Neo viram os tipos rotulados", () => {
  const text = [
    "Escala 2026",
    "11-Jul-2026 DR GRU 00:00 23:59",
    "12-Jul-2026 VC GRU 00:00 23:59",
    "13-Jul-2026 SICK GRU 00:00 23:59",
    "14-Jul-2026 WEB4 09:00 10:00",
    "15-Jul-2026 HSBE-1 GRU 18:00 23:00",
    "16-Jul-2026 ASB1 GRU 09:00 17:00",
  ].join("\n");
  const byDate = Object.fromEntries(app.parseScheduleText(text).map((duty) => [duty.date, duty]));
  assert.equal(byDate["2026-07-11"].type, "Folga pedida");
  assert.equal(byDate["2026-07-12"].type, "Férias");
  assert.equal(byDate["2026-07-13"].type, "Dispensa médica");
  assert.equal(byDate["2026-07-14"].type, "Treinamento online");
  assert.equal(byDate["2026-07-15"].type, "Sobreaviso");
  assert.equal(byDate["2026-07-16"].type, "Reserva");
});

test("linhas duplicadas do PDF nao geram itens duplicados", () => {
  const line = "15-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50";
  const parsed = app.parseScheduleText(`Escala 2026\n${line}\n${line}\n${line}`);
  assert.equal(parsed.length, 1);
});

test("voo que cruza a meia-noite mantem horarios e exibe (+1)", () => {
  const parsed = app.parseScheduleText("Escala 2026\n20-Jul-2026 21:20 LA3267 FO BSB 22:05 RBR 01:30");
  assert.equal(parsed.length, 1);
  assert.equal(app.formatDutyTimeRange(parsed[0]), "22:05-01:30 (+1)");
});

test("cabecalhos e rodapes tipicos de PDF sao ignorados", () => {
  const text = [
    "Roster Report 2026",
    "Pagina 1 de 3",
    "Emitido em 01/07/2026 10:00",
    "15-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50",
  ].join("\n");
  const parsed = app.parseScheduleText(text);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].flight, "LA3000");
});

test("ano da escala e detectado no texto para datas sem ano", () => {
  assert.equal(app.extractScheduleYear("Escala de julho de 2027"), 2027);
});

test("folga do dia inteiro sem horario (DO GRU) continua sendo importada", () => {
  const parsed = app.parseScheduleText("Escala 2026\n11-Jul-2026 DO GRU");
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].type, "Folga");
  assert.equal(parsed[0].date, "2026-07-11");
  assert.equal(app.typeToClass(parsed[0].type), "off");
});
