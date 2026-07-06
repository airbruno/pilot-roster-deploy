import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./harness.mjs";

async function adminApp() {
  const context = await loadApp({ now: "2026-07-06T12:00:00", pathname: "/piloto" });
  context.app.state.mode = "admin";
  return context;
}

function setForm(app, values) {
  const field = app.els.dutyField;
  Object.entries(values).forEach(([key, value]) => {
    if (field[key]) field[key].value = value;
  });
}

test("adicionar item manual insere duty e fecha o modal", async () => {
  const { app } = await adminApp();
  app.state.editingDutyId = null;
  setForm(app, { date: "2026-07-15", type: "Voo", from: "GRU", to: "GIG", flight: "LA1234", start: "08:00", end: "09:05", reportTime: "", notes: "" });
  app.submitDutyForm({ preventDefault() {} });
  assert.equal(app.state.duties.length, 1);
  assert.equal(app.state.duties[0].flight, "LA1234");
  assert.equal(app.state.duties[0].date, "2026-07-15");
  assert.equal(app.els.dutyModal.hidden, true, "modal fecha apos salvar");
});

test("editar item preserva o id e substitui os campos", async () => {
  const { app } = await adminApp();
  const original = app.normalizeDuty({ date: "2026-07-15", type: "Voo", from: "GRU", to: "GIG", flight: "LA1234", start: "08:00", end: "09:05" });
  app.state.duties = [original];
  app.state.editingDutyId = original.id;
  setForm(app, { date: "2026-07-15", type: "Voo", from: "GRU", to: "SDU", flight: "LA1234", start: "08:00", end: "09:10", reportTime: "", notes: "" });
  app.submitDutyForm({ preventDefault() {} });
  assert.equal(app.state.duties.length, 1, "edicao nao cria duplicata");
  assert.equal(app.state.duties[0].id, original.id, "id preservado");
  assert.equal(app.state.duties[0].to, "SDU");
  assert.equal(app.state.duties[0].end, "09:10");
});

test("validacao rejeita data ausente e horario invalido", async () => {
  const { app } = await adminApp();
  app.state.editingDutyId = null;
  setForm(app, { date: "", type: "Voo", from: "", to: "", flight: "", start: "", end: "", reportTime: "", notes: "" });
  app.submitDutyForm({ preventDefault() {} });
  assert.equal(app.state.duties.length, 0);
  assert.match(app.els.dutyFormError.textContent, /data/i);

  setForm(app, { date: "2026-07-15", start: "99:99" });
  app.submitDutyForm({ preventDefault() {} });
  assert.equal(app.state.duties.length, 0);
  assert.match(app.els.dutyFormError.textContent, /início/i);
});

test("excluir item remove do estado", async () => {
  const { app } = await adminApp();
  const duty = app.normalizeDuty({ date: "2026-07-15", type: "Folga", from: "GRU" });
  app.state.duties = [duty];
  assert.equal(app.deleteDutyById(duty.id), true);
  assert.equal(app.state.duties.length, 0);
  assert.equal(app.deleteDutyById("inexistente"), false);
});

test("editor lista os itens do mes visivel para o piloto", async () => {
  const { app, querySelector } = await adminApp();
  app.state.duties = [app.normalizeDuty({ date: "2026-07-15", type: "Voo", from: "GRU", to: "GIG", flight: "LA1234", start: "08:00", end: "09:05" })];
  app.state.visibleMonth = new Date(2026, 6, 1);
  app.render();
  const html = querySelector("#dutyEditorList").innerHTML;
  assert.match(html, /GRU → GIG/);
  assert.match(html, /duty-edit/);
  assert.match(html, /duty-delete/);
});
