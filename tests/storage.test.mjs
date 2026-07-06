import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./harness.mjs";

test("loadLocal descarta JSON corrompido e limpa a chave", async () => {
  const { app, localStorage } = await loadApp();
  localStorage.setItem("pilot-family-schedule-v1", "{corrompido!!");
  app.loadLocal();
  assert.equal(app.state.duties.length, 0);
  assert.equal(localStorage.getItem("pilot-family-schedule-v1"), null);
});

test("cache de escala publicada corrompido devolve false e limpa a chave", async () => {
  const { app, localStorage } = await loadApp();
  const key = app.publishedRosterCacheKey("2026-07");
  localStorage.setItem(key, "nao-e-json");
  assert.equal(app.loadPublishedRosterCache("2026-07"), false);
  assert.equal(localStorage.getItem(key), null);
});

test("storage cheio nao derruba o app ao salvar (saveLocal e cache)", async () => {
  const { app } = await loadApp({ localStorageOptions: { failOnSet: true } });
  app.state.duties = [app.normalizeDuty({ date: "2026-07-10", type: "Folga" })];
  assert.doesNotThrow(() => app.saveLocal());
  assert.doesNotThrow(() => app.savePublishedRosterCache({ meta: {}, duties: [] }, "2026-07"));
});

test("storage cheio nao impede a importacao de concluir", async () => {
  const { app, querySelector } = await loadApp({ localStorageOptions: { failOnSet: true } });
  app.importDuties("Escala 2026\n10-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50", "teste");
  assert.equal(app.state.duties.length, 1);
  assert.match(querySelector("#importStatus").className, /ok/);
});

test("payload de compartilhamento faz roundtrip com acentos", async () => {
  const { app } = await loadApp();
  app.state.meta.pilotName = "João Pé-de-Vento";
  app.state.duties = [app.normalizeDuty({ date: "2026-07-10", type: "Férias", notes: "observação ç" })];
  const encoded = app.encodeSharePayload();
  const decoded = app.decodeSharePayload(encoded);
  assert.equal(decoded.meta.pilotName, "João Pé-de-Vento");
  assert.equal(decoded.duties[0].notes, "observação ç");
});

test("share corrompido na URL e ignorado sem quebrar", async () => {
  const { app } = await loadApp({ search: "?share=%%%nao-e-base64" });
  assert.equal(app.readShareFromUrl(), false);
  assert.equal(app.state.duties.length, 0);
});

test("cache publicada e separada por piloto e mes", async () => {
  const { app } = await loadApp();
  assert.equal(app.publishedRosterCacheKey("2026-07"), "pilot-family-published-v1-2026-07");
  app.firebaseState.targetPilotId = "piloto-abc";
  assert.equal(app.publishedRosterCacheKey("2026-07"), "pilot-family-published-v1-piloto-abc-2026-07");
});
