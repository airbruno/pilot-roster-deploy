import { expect, test } from "vitest";
import { normalizeDuty } from "../src/domain/parser";
import { badgeLabel } from "../src/domain/duties";
import { currentPilotStatus } from "../src/domain/status";
import { decodeSharePayload, encodeSharePayload } from "../src/domain/share";
import type { Duty } from "../src/domain/types";

function roster(): Duty[] {
  return [
    { date: "2026-07-06", type: "Voo", flight: "LA3000", from: "CGH", to: "BSB", start: "06:00", end: "07:50", reportTime: "05:15" },
    { date: "2026-07-20", type: "Reserva", from: "GRU", start: "09:00", end: "17:00" },
  ].map((duty) => normalizeDuty(duty)!);
}

test("status: voo em andamento mostra rota e pouso", () => {
  const status = currentPilotStatus(roster(), new Date("2026-07-06T06:30:00"));
  expect(status.title).toMatch(/Voando LA3000/);
  expect(status.detail).toBe("CGH → BSB · pousa 07:50");
  expect(status.cls).toBe("flight");
});

test("status: dia livre aponta o proximo compromisso", () => {
  const status = currentPilotStatus(roster(), new Date("2026-07-10T10:00:00"));
  expect(status.title).toMatch(/Próximo/);
});

test("status: sem itens", () => {
  const status = currentPilotStatus([], new Date("2026-07-10T10:00:00"));
  expect(status.title).toBe("Sem programação registrada");
});

test("badge de sobreaviso extra (HSBE) e destacado", () => {
  const duty = normalizeDuty({ date: "2026-07-15", type: "Sobreaviso", flight: "HSBE-1", from: "GRU" })!;
  expect(badgeLabel(duty)).toBe("Sobreaviso (extra)");
});

test("share: roundtrip preserva acentos", () => {
  const duties = [normalizeDuty({ date: "2026-07-10", type: "Férias", notes: "observação ç", from: "GRU" })!];
  const encoded = encodeSharePayload({ pilotName: "João Pé-de-Vento" }, duties);
  const decoded = decodeSharePayload(encoded);
  expect(decoded.meta.pilotName).toBe("João Pé-de-Vento");
  expect(decoded.duties[0].notes).toBe("observação ç");
});
