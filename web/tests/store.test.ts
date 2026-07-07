import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { normalizeDuty } from "../src/domain/parser";
import { applyRosterPayload, deleteDuty, importDutiesFromText, replaceDutiesForMonths, upsertDuty } from "../src/store/rosterOps";
import {
  isRosterFresh,
  loadLocal,
  loadPublishedRosterCache,
  markRosterSeen,
  publishedRosterCacheKey,
  saveLocal,
  savePublishedRosterCache,
} from "../src/store/persistence";
import type { Duty, RosterMeta } from "../src/domain/types";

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
const rosterAgosto = ["Escala Agosto 2026", "02-Ago-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50"].join("\n");

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("import e operacoes de roster", () => {
  test("importa e ajusta o mes visivel", () => {
    const result = importDutiesFromText([], rosterJulho);
    expect(result.ok).toBe(true);
    expect(result.duties).toHaveLength(3);
    expect(result.visibleMonth?.getMonth()).toBe(6); // julho
  });

  test("reimportar o mesmo mes nao duplica", () => {
    const first = importDutiesFromText([], rosterJulho).duties!;
    const second = importDutiesFromText(first, rosterJulho).duties!;
    expect(second).toHaveLength(3);
  });

  test("reimportar mes corrigido substitui apenas o mes afetado", () => {
    let duties = importDutiesFromText([], rosterJulho).duties!;
    duties = importDutiesFromText(duties, rosterAgosto).duties!;
    expect(duties).toHaveLength(4);
    duties = importDutiesFromText(duties, rosterJulhoAtualizado).duties!;
    expect(duties.filter((d) => d.date.startsWith("2026-07"))).toHaveLength(4);
    expect(duties.filter((d) => d.date.startsWith("2026-08"))).toHaveLength(1);
  });

  test("texto sem itens devolve erro", () => {
    const result = importDutiesFromText([], "texto sem escala");
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/itens validos/i);
  });

  test("replaceDutiesForMonths preserva outros meses e ordena", () => {
    const julho = importDutiesFromText([], rosterJulho).duties!;
    const extra = normalizeDuty({ date: "2026-07-10", start: "02:00", type: "Voo", from: "GIG", to: "CGH", flight: "LA9999" })!;
    const merged = replaceDutiesForMonths(julho, [extra, ...julho]);
    expect(merged[0].flight).toBe("LA9999");
  });

  test("upsertDuty adiciona e edita preservando id", () => {
    const original = normalizeDuty({ date: "2026-07-15", type: "Voo", from: "GRU", to: "GIG", flight: "LA1234" })!;
    const added = upsertDuty([], original);
    expect(added).toHaveLength(1);
    const edited = upsertDuty(added, { ...original, to: "SDU" });
    expect(edited).toHaveLength(1);
    expect(edited[0].id).toBe(original.id);
    expect(edited[0].to).toBe("SDU");
  });

  test("deleteDuty remove e sinaliza mudanca", () => {
    const duty = normalizeDuty({ date: "2026-07-15", type: "Folga", from: "GRU" })!;
    expect(deleteDuty([duty], duty.id)).toEqual({ duties: [], changed: true });
    expect(deleteDuty([duty], "x").changed).toBe(false);
  });

  test("applyRosterPayload com replaceAll=false mescla por mes", () => {
    const julho = importDutiesFromText([], rosterJulho).duties!;
    const meta: RosterMeta = { pilotName: "Bruno", updatedAt: "" };
    const { duties } = applyRosterPayload(julho, meta, { meta: {}, duties: [normalizeDuty({ date: "2026-08-02", type: "Folga", from: "GRU" })!] }, { replaceAll: false });
    expect(duties.filter((d) => d.date.startsWith("2026-07"))).toHaveLength(3);
    expect(duties.filter((d) => d.date.startsWith("2026-08"))).toHaveLength(1);
  });
});

describe("persistencia local", () => {
  const meta: RosterMeta = { pilotName: "Bruno", updatedAt: "2026-07-06T10:00:00.000Z" };
  const duties: Duty[] = [normalizeDuty({ date: "2026-07-10", type: "Folga", from: "GRU" })!];

  test("saveLocal / loadLocal roundtrip", () => {
    saveLocal(meta, duties);
    const loaded = loadLocal();
    expect(loaded?.duties).toHaveLength(1);
    expect(loaded?.meta.pilotName).toBe("Bruno");
  });

  test("loadLocal descarta JSON corrompido e limpa a chave", () => {
    localStorage.setItem("pilot-family-schedule-v1", "{corrompido!!");
    expect(loadLocal()).toBeNull();
    expect(localStorage.getItem("pilot-family-schedule-v1")).toBeNull();
  });

  test("cache publicada corrompida devolve null e limpa a chave", () => {
    const key = publishedRosterCacheKey("piloto-1", "2026-07");
    localStorage.setItem(key, "nao-e-json");
    expect(loadPublishedRosterCache("piloto-1", "2026-07")).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
  });

  test("cache publicada separada por piloto e mes", () => {
    expect(publishedRosterCacheKey("", "2026-07")).toBe("pilot-family-published-v1-2026-07");
    expect(publishedRosterCacheKey("abc", "2026-07")).toBe("pilot-family-published-v1-abc-2026-07");
    savePublishedRosterCache("abc", { meta, duties }, "2026-07");
    expect(loadPublishedRosterCache("abc", "2026-07")?.duties).toHaveLength(1);
  });

  test("storage cheio nao derruba saveLocal (quota)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError");
    });
    expect(() => saveLocal(meta, duties)).not.toThrow();
  });

  test("badge de novidade acende so quando updatedAt e mais novo que o visto", () => {
    const ctx = { mode: "family" as const, isShare: false, pilotId: "abc", updatedAt: "2026-07-06T12:00:00.000Z" };
    expect(isRosterFresh(ctx)).toBe(true);
    markRosterSeen(ctx);
    expect(isRosterFresh(ctx)).toBe(false);
    expect(isRosterFresh({ ...ctx, updatedAt: "2026-07-07T09:00:00.000Z" })).toBe(true);
  });

  test("modo share nunca marca novidade", () => {
    expect(isRosterFresh({ mode: "family", isShare: true, pilotId: "abc", updatedAt: "2026-07-06T12:00:00.000Z" })).toBe(false);
  });
});
