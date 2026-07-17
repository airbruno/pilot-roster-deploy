import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./harness.mjs";

const NOW = "2026-07-06T06:30:00";

function julyRoster(app) {
  return [
    { date: "2026-07-05", type: "Folga", from: "GRU" },
    { date: "2026-07-06", type: "Voo", flight: "LA3000", from: "CGH", to: "BSB", start: "06:00", end: "07:50", reportTime: "05:15" },
    { date: "2026-07-08", type: "Voo", flight: "LA3267", from: "BSB", to: "RBR", start: "22:05", end: "01:30" },
    { date: "2026-07-10", type: "Sobreaviso", from: "GRU", start: "18:00", end: "23:00" },
    { date: "2026-07-11", type: "Reserva", from: "GRU", start: "09:00", end: "17:00" },
  ].map((duty) => app.normalizeDuty(duty));
}

async function loadWithRoster() {
  const context = await loadApp({ now: NOW });
  const { app } = context;
  app.state.duties = julyRoster(app);
  app.sortDuties();
  app.state.visibleMonth = new Date(2026, 6, 1);
  app.render();
  return context;
}

test("calendario renderiza os dias com dados e colapsa corridas vazias", async () => {
  const { querySelector } = await loadWithRoster();
  const html = querySelector("#calendar").innerHTML;
  // Dias 5,6,7(inativo),8,9,10,11 aparecem como cartoes; 1-4 e 12-31 colapsam.
  const days = (html.match(/data-date="2026-07-\d{2}"/g) || []);
  assert.ok(days.includes('data-date="2026-07-06"'), "dia de hoje deve ter cartao proprio");
  assert.ok(days.length >= 7 && days.length <= 10, `esperava ~7 cartoes de dia, veio ${days.length}`);
  assert.ok(html.includes("day-empty-range"), "corridas de dias vazios devem ser colapsadas");
  assert.match(html, /dias sem programação/);
});

test("dia vazio isolado nao colapsa; corrida de 2+ colapsa", async () => {
  const { app, querySelector } = await loadApp({ now: NOW });
  app.state.duties = [
    { date: "2026-07-10", type: "Folga", from: "GRU" },
    { date: "2026-07-12", type: "Folga", from: "GRU" },
  ].map((duty) => app.normalizeDuty(duty));
  app.state.visibleMonth = new Date(2026, 6, 1);
  app.render();
  const html = querySelector("#calendar").innerHTML;
  // 11 fica isolado entre 10 e 12 -> cartao normal "Sem dados".
  assert.ok(html.includes('data-date="2026-07-11"'), "dia vazio isolado permanece como cartao");
  // 1-9 e 13-31 sao corridas -> colapsadas.
  assert.ok(html.includes("day-empty-range"), "corridas de vazios colapsam");
});

test("dia de hoje recebe destaque e mostra o status atual do piloto", async () => {
  const { querySelector } = await loadWithRoster();
  const html = querySelector("#calendar").innerHTML;
  const todayCard = html.split("<article").find((part) => part.includes('data-date="2026-07-06"'));
  assert.ok(todayCard.includes('class="day today"'), "cartao de hoje deve ter classe today");
  assert.ok(todayCard.includes("LA3000"), "voo de hoje deve aparecer no cartao");
  assert.ok(todayCard.includes('badge flight'), "badge de hoje deve ser de voo");
});

test("badges refletem o tipo de cada dia (folga, sobreaviso, reserva)", async () => {
  const { querySelector } = await loadWithRoster();
  const cards = querySelector("#calendar").innerHTML.split("<article");
  const cardFor = (date) => cards.find((part) => part.includes(`data-date="${date}"`));
  assert.ok(cardFor("2026-07-05").includes("badge off"));
  assert.ok(cardFor("2026-07-10").includes("badge standby"));
  assert.ok(cardFor("2026-07-11").includes("badge reserve"));
});

test("dia sem dados entre dois voos aparece como inativo (pernoite)", async () => {
  const { querySelector } = await loadWithRoster();
  const cards = querySelector("#calendar").innerHTML.split("<article");
  const day7 = cards.find((part) => part.includes('data-date="2026-07-07"'));
  assert.ok(day7.includes("Inativo"), "dia 7 deve aparecer como inativo entre os voos dos dias 6 e 8");
});

test("resumo do mes bate com os itens renderizados", async () => {
  const { app, querySelector } = await loadWithRoster();
  assert.equal(querySelector("#offDays").textContent, "1");
  assert.equal(querySelector("#standbyDays").textContent, "1");
  assert.equal(querySelector("#reserveDays").textContent, "1");
  assert.equal(querySelector("#inactiveDays").textContent, String(app.inactiveDatesForMonth().length));
});

test("mes sem escala mostra estado vazio orientando o usuario", async () => {
  const { app, querySelector } = await loadApp({ now: NOW });
  app.state.duties = [];
  app.render();
  assert.match(querySelector("#calendar").innerHTML, /empty-state/);
});

test("navegar para mes sem itens mostra o mes vazio e preserva o historico", async () => {
  const { app, querySelector } = await loadWithRoster();
  app.state.visibleMonth = new Date(2026, 7, 1);
  app.render();
  const html = querySelector("#calendar").innerHTML;
  assert.equal((html.match(/data-date="2026-08-\d{2}"/g) || []).length, 0, "mes vazio colapsa todos os dias");
  assert.match(html, /Nenhuma escala disponível para agosto de 2026/);
  assert.ok(!html.includes("LA3000"), "voos de julho nao devem vazar para agosto");
  assert.equal(app.state.duties.length, 5, "duties de julho continuam no estado");
});

test("abertura posiciona o card de hoje apenas uma vez", async () => {
  const { app, querySelector } = await loadWithRoster();
  const todayCard = querySelector('.day[data-date="2026-07-06"]');

  assert.equal(app.scrollToToday({ initial: true }), true);
  assert.equal(todayCard.scrollCalls.length, 1);
  assert.equal(todayCard.scrollCalls[0].behavior, "auto");
  assert.equal(todayCard.scrollCalls[0].block, "start");

  assert.equal(app.scrollToToday({ initial: true }), false, "sincronizacao nao deve reposicionar a tela");
  assert.equal(todayCard.scrollCalls.length, 1);
});

test("posicionamento inicial nao altera um mes escolhido manualmente", async () => {
  const { app } = await loadWithRoster();
  app.state.visibleMonth = new Date(2026, 7, 1);
  assert.equal(app.scrollToToday({ initial: true }), false);
  assert.equal(app.monthKey(app.state.visibleMonth), "2026-08");
});

test("resumo conta dias distintos, nao itens (2 voos no mesmo dia = 0 folgas)", async () => {
  const { app, querySelector } = await loadApp({ now: NOW });
  app.state.duties = [
    { date: "2026-07-05", type: "Folga", from: "GRU" },
    { date: "2026-07-05", type: "Folga", from: "GRU", notes: "duplicado" },
    { date: "2026-07-09", type: "Sobreaviso", from: "GRU", start: "08:00", end: "14:00" },
    { date: "2026-07-09", type: "Sobreaviso", from: "GRU", start: "18:00", end: "23:00" },
  ].map((duty) => app.normalizeDuty(duty));
  app.state.visibleMonth = new Date(2026, 6, 1);
  app.render();
  assert.equal(querySelector("#offDays").textContent, "1", "dois itens de folga no mesmo dia contam 1 dia");
  assert.equal(querySelector("#standbyDays").textContent, "1", "dois sobreavisos no mesmo dia contam 1 dia");
});

test("cartao Agora mostra voo em andamento com pouso", async () => {
  const { app, querySelector } = await loadWithRoster();
  app.state.mode = "family";
  app.render();
  assert.equal(querySelector("#nowCard").hidden, false);
  assert.match(querySelector("#nowStatus").textContent, /Voando LA3000/);
  assert.match(querySelector("#nowDetail").textContent, /CGH → BSB · pousa 07:50/);
});

test("cartao Agora aponta proximo compromisso quando o dia esta livre", async () => {
  const { app } = await loadApp({ now: NOW });
  app.state.duties = [app.normalizeDuty({ date: "2026-07-20", type: "Reserva", from: "GRU", start: "09:00", end: "17:00" })];
  const status = app.currentPilotStatus(new Date("2026-07-06T10:00:00"));
  assert.match(status.title, /Próximo/);
});

test("badge de escala atualizada acende quando updatedAt e mais novo que o visto", async () => {
  const { app, localStorage } = await loadApp({ now: NOW });
  app.state.mode = "family";
  app.state.meta.updatedAt = "2026-07-06T12:00:00.000Z";
  assert.equal(app.isRosterFresh(), true, "sem registro de visto = novidade");
  app.markRosterSeen();
  assert.equal(app.isRosterFresh(), false, "apos marcar como visto, deixa de ser novidade");
  app.state.meta.updatedAt = "2026-07-07T09:00:00.000Z";
  assert.equal(app.isRosterFresh(), true, "escala mais nova volta a ser novidade");
});

test("modo compartilhamento nunca marca badge de novidade", async () => {
  const { app } = await loadApp({ now: NOW });
  app.state.mode = "family";
  app.state.isShare = true;
  app.state.meta.updatedAt = "2026-07-06T12:00:00.000Z";
  assert.equal(app.isRosterFresh(), false);
});

test("conteudo malicioso vindo da escala nao vira HTML no calendario", async () => {
  const { app, querySelector } = await loadApp({ now: NOW });
  app.state.duties = [app.normalizeDuty({
    date: "2026-07-06",
    type: "Folga",
    from: `<img src=x onerror=alert(1)>`,
    notes: "<script>alert(2)</script>",
  })];
  app.state.visibleMonth = new Date(2026, 6, 1);
  app.render();
  const html = querySelector("#calendar").innerHTML;
  assert.ok(!html.includes("<img src=x"), "HTML injetado deve sair escapado");
  assert.ok(!html.includes("<script>"), "script injetado deve sair escapado");
});

test("rotulo de sobreaviso extra (HSBE) e destacado", async () => {
  const { app } = await loadApp();
  const duty = app.normalizeDuty({ date: "2026-07-15", type: "Sobreaviso", flight: "HSBE-1", from: "GRU" });
  assert.equal(app.badgeLabel(duty), "Sobreaviso (extra)");
});

test("mes visivel inicia no mes atual, nao num mes fixo", async () => {
  const { app } = await loadApp({ now: "2026-03-15T10:00:00" });
  assert.equal(app.monthKey(app.state.visibleMonth), "2026-03");
});

function mockPilotDb(activeRosterMonth) {
  return {
    collection: () => ({
      doc: () => ({
        get: async () => ({ exists: true, data: () => ({ displayName: "Bruno", activeRosterMonth }) }),
      }),
    }),
  };
}

test("loadFirebasePilotProfile NAO pula para activeRosterMonth quando updateVisibleMonth=false", async () => {
  const { app } = await loadApp({ now: "2026-07-06T10:00:00" });
  app.firebaseState.db = mockPilotDb("2026-06");
  app.state.visibleMonth = new Date(2026, 6, 1); // julho (mes atual)
  await app.loadFirebasePilotProfile("uid", { updateVisibleMonth: false });
  assert.equal(app.monthKey(app.state.visibleMonth), "2026-07", "deve permanecer no mes atual");
  assert.equal(app.state.meta.pilotName, "Bruno", "ainda carrega o perfil do piloto");
});

test("loadFirebasePilotProfile ainda respeita activeRosterMonth quando updateVisibleMonth=true", async () => {
  const { app } = await loadApp({ now: "2026-07-06T10:00:00" });
  app.firebaseState.db = mockPilotDb("2026-06");
  app.state.visibleMonth = new Date(2026, 6, 1);
  await app.loadFirebasePilotProfile("uid", { updateVisibleMonth: true });
  assert.equal(app.monthKey(app.state.visibleMonth), "2026-06");
});
