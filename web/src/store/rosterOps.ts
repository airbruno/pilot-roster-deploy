import type { Duty, ImportSummary, RosterMeta, RosterPayload } from "../domain/types";
import { dutyMonths, sortDuties } from "../domain/duties";
import { normalizeDuty, parseScheduleText } from "../domain/parser";
import { importSummary } from "../domain/summary";

function isDuty(duty: Duty | null): duty is Duty {
  return duty !== null;
}

/** Substitui apenas os meses presentes em nextDuties, preservando os demais. */
export function replaceDutiesForMonths(current: Duty[], nextDuties: Duty[]): Duty[] {
  const months = dutyMonths(nextDuties);
  return sortDuties(current.filter((duty) => !months.has(duty.date.slice(0, 7))).concat(nextDuties));
}

export interface ImportResult {
  ok: boolean;
  duties?: Duty[];
  imported?: Duty[];
  visibleMonth?: Date;
  summary?: ImportSummary;
  error?: string;
}

export function importDutiesFromText(current: Duty[], text: string): ImportResult {
  const imported = parseScheduleText(text);
  if (!imported.length) {
    return {
      ok: false,
      error: "Nao encontrei itens validos. O PDF precisa conter texto selecionavel com datas, horarios, aeroportos ou tipo de programação.",
    };
  }
  const [year, month] = imported[0].date.split("-").map(Number);
  return {
    ok: true,
    duties: replaceDutiesForMonths(current, imported),
    imported,
    visibleMonth: new Date(year, month - 1, 1),
    summary: importSummary(imported),
  };
}

export function applyRosterPayload(
  current: Duty[],
  currentMeta: RosterMeta,
  payload: RosterPayload,
  options: { replaceAll?: boolean } = {},
): { duties: Duty[]; meta: RosterMeta } {
  const { replaceAll = true } = options;
  const meta = { ...currentMeta, ...(payload.meta || {}) } as RosterMeta;
  const payloadDuties = Array.isArray(payload.duties)
    ? payload.duties.map((duty) => normalizeDuty(duty as unknown as Record<string, unknown>)).filter(isDuty)
    : [];
  const duties = replaceAll ? sortDuties(payloadDuties) : replaceDutiesForMonths(current, payloadDuties);
  return { duties, meta };
}

export function upsertDuty(current: Duty[], duty: Duty): Duty[] {
  const index = current.findIndex((item) => item.id === duty.id);
  const next = index >= 0 ? current.map((item, i) => (i === index ? duty : item)) : [...current, duty];
  return sortDuties(next);
}

export function deleteDuty(current: Duty[], id: string): { duties: Duty[]; changed: boolean } {
  const duties = current.filter((item) => item.id !== id);
  return { duties, changed: duties.length !== current.length };
}
