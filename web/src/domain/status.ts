import type { Duty, DutyClass, PilotStatus } from "./types";
import { dateKey, formatDate, minutesFromTime } from "./dates";
import { badgeLabel, dutyRoutePlain, dutiesForDate, formatDutyTimeRange, isInactiveDate, typeToClass } from "./duties";

function isTimeWithinDuty(nowMinutes: number, start: string, end: string): boolean {
  const startMinutes = minutesFromTime(start);
  if (startMinutes === null) return false;
  const endMinutes = minutesFromTime(end);
  if (endMinutes === null) return nowMinutes >= startMinutes;
  if (endMinutes >= startMinutes) return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  return nowMinutes >= startMinutes; // jornada que vira o dia
}

export function currentPilotStatus(duties: Duty[], referenceDate: Date = new Date()): PilotStatus {
  const todayK = dateKey(referenceDate);
  const nowMinutes = referenceDate.getHours() * 60 + referenceDate.getMinutes();
  const todays = dutiesForDate(duties, todayK)
    .slice()
    .sort((a, b) => (minutesFromTime(a.start) ?? 0) - (minutesFromTime(b.start) ?? 0));
  const flights = todays.filter((duty) => typeToClass(duty.type) === "flight");

  const ongoing = flights.find((duty) => isTimeWithinDuty(nowMinutes, duty.start, duty.end));
  if (ongoing) {
    const landing = ongoing.end ? ` · pousa ${ongoing.end}` : "";
    return { title: `Voando ${ongoing.flight || ""}`.trim(), detail: `${dutyRoutePlain(ongoing)}${landing}`, cls: "flight" };
  }

  const nextFlight = flights.find((duty) => {
    const startMinutes = minutesFromTime(duty.start);
    return startMinutes !== null && startMinutes >= nowMinutes;
  });
  if (nextFlight) {
    return { title: `Próximo voo hoje às ${nextFlight.start}`, detail: dutyRoutePlain(nextFlight), cls: "flight" };
  }

  const primary = todays[0];
  if (primary) {
    const cls = typeToClass(primary.type);
    const labels: Partial<Record<DutyClass, string>> = {
      off: "De folga hoje",
      standby: "Sobreaviso hoje",
      reserve: "Reserva hoje",
      training: "Treinamento hoje",
    };
    const title = labels[cls] || `${badgeLabel(primary)} hoje`;
    const timeRange = formatDutyTimeRange(primary);
    const detail = [primary.from, timeRange].filter(Boolean).join(" · ");
    return { title, detail, cls };
  }

  if (isInactiveDate(duties, todayK)) {
    return { title: "Pernoite entre voos", detail: "Sem voo publicado para hoje", cls: "flight" };
  }

  const upcoming = duties
    .filter((duty) => duty.date > todayK)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (upcoming) {
    return {
      title: `Próximo: ${badgeLabel(upcoming)}`,
      detail: `${formatDate(upcoming.date)} · ${dutyRoutePlain(upcoming)}`,
      cls: typeToClass(upcoming.type),
    };
  }

  return { title: "Sem programação registrada", detail: "", cls: "off" };
}
