import type { Duty, DutyClass, ImportSummary } from "./types";
import { formatMonth, minutesFromTime, normalizeText } from "./dates";
import { dutyMonths, typeToClass } from "./duties";
import { splitDayDutiesIntoJourneyBlocks } from "./journeys";

export function importedMonthLabel(imported: Duty[]): string {
  const months = [...dutyMonths(imported)].sort();
  if (!months.length) return "";
  if (months.length === 1) {
    const [year, month] = months[0].split("-").map(Number);
    return formatMonth(new Date(year, month - 1, 1));
  }
  return `${months.length} meses`;
}

export function importSummary(imported: Duty[]): ImportSummary {
  const counts: Record<DutyClass, number> = { flight: 0, off: 0, reserve: 0, standby: 0, training: 0, event: 0 };
  imported.forEach((duty) => {
    counts[typeToClass(duty.type)] += 1;
  });

  const warnings: string[] = [];
  const unknown = imported.filter((duty) => typeToClass(duty.type) === "event" && normalizeText(duty.type) === "programacao");
  const incompleteFlights = imported.filter(
    (duty) => typeToClass(duty.type) === "flight" && (!duty.from || !duty.to || !duty.start || !duty.end),
  );
  const overnightFlights = imported.filter((duty) => {
    if (typeToClass(duty.type) !== "flight") return false;
    const start = minutesFromTime(duty.start);
    const end = minutesFromTime(duty.end);
    return start !== null && end !== null && end < start;
  });
  const multiJourneyDays = [...new Set(imported.filter((duty) => typeToClass(duty.type) === "flight").map((duty) => duty.date))].filter(
    (date) => splitDayDutiesIntoJourneyBlocks(imported.filter((duty) => duty.date === date)).filter((block) => block.type === "flight").length > 1,
  );

  if (unknown.length) warnings.push(`${unknown.length} item(ns) ficaram como Programação.`);
  if (incompleteFlights.length) warnings.push(`${incompleteFlights.length} voo(s) precisam de origem, destino ou horário.`);
  if (overnightFlights.length) warnings.push(`${overnightFlights.length} voo(s) cruzam a meia-noite.`);
  if (multiJourneyDays.length) warnings.push(`${multiJourneyDays.length} dia(s) têm mais de uma jornada.`);

  return {
    month: importedMonthLabel(imported),
    total: imported.length,
    counts,
    warnings,
  };
}
