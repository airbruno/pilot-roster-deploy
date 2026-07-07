import type { Duty, DutyInput } from "./types";
import {
  extractScheduleYear,
  minutesFromTime,
  normalizeText,
  normalizeTime,
  parseDate,
  parseFlexibleDate,
} from "./dates";
import { typeToClass } from "./duties";
import { iflightNeoCodes, iflightNeoTags, iflightPreservedCodes } from "./codes";

function isDuty(duty: Duty | null): duty is Duty {
  return duty !== null;
}

export function inferReportTime(input: DutyInput): string {
  if (input.reportTime || input.apresentacao || input.report) {
    return String(input.reportTime || input.apresentacao || input.report);
  }
  const typeClassName = typeToClass(input.type || input.tipo || "Voo");
  if (typeClassName === "off") return "";

  const notes = String(input.notes || input.observacoes || input.obs || "");
  const times = [...notes.matchAll(/\b(?:[01]?\d|2[0-3])(?::|h)[0-5]\d\b/g)]
    .map((match) => normalizeTime(match[0].replace("h", ":")))
    .filter(Boolean);
  if (!times.length) return "";

  const start = normalizeTime(input.start || input.inicio || "");
  if (typeClassName === "flight") return times[0] && times[0] !== start ? times[0] : "";
  if (["reserve", "standby"].includes(typeClassName)) return times[0] || "";
  return "";
}

export function inferStoredDutyType(input: DutyInput): string {
  const rawType = input.type || input.tipo || "";
  const candidates = [
    input.notes || input.observacoes || input.obs || "",
    input.flight || input.voo || "",
    rawType,
  ].filter(Boolean);
  const neoCode = candidates.map((candidate) => iflightNeoEventCode(String(candidate))).find(Boolean);
  if (neoCode && iflightNeoTags[neoCode]) return iflightNeoTags[neoCode];
  return String(rawType || "Voo");
}

export function normalizeDuty(input: DutyInput): Duty | null {
  const date = parseDate(input.date || input.data);
  if (!date) return null;
  const type = inferStoredDutyType(input);
  return {
    id: (input.id as string) || crypto.randomUUID(),
    date,
    reportTime: inferReportTime(input),
    start: String(input.start || input.inicio || ""),
    end: String(input.end || input.fim || ""),
    dutyEnd: String(input.dutyEnd || input.fimJornada || input.fim_jornada || input.debrief || ""),
    type,
    from: String(input.from || input.origem || "").trim().toUpperCase(),
    to: String(input.to || input.destino || "").trim().toUpperCase(),
    flight: String(input.flight || input.voo || "").trim(),
    hotel: String(input.hotel || "").trim(),
    notes: String(input.notes || input.observacoes || input.obs || "").trim(),
  };
}

export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let cell = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function findNextDutyEnd(timeMatches: string[], departure: string, arrival: string): string {
  const departureIndex = timeMatches.indexOf(departure);
  const arrivalIndex = timeMatches.indexOf(arrival, Math.max(departureIndex + 1, 0));
  const candidate = timeMatches[arrivalIndex + 1];
  if (!candidate) return "";

  const departureMinutes = minutesFromTime(departure);
  const arrivalMinutes = minutesFromTime(arrival);
  const candidateMinutes = minutesFromTime(candidate);
  if (departureMinutes === null || arrivalMinutes === null || candidateMinutes === null) return "";

  return candidateMinutes >= arrivalMinutes ? candidate : "";
}

function findActivityEnd(timeMatches: string[]): string {
  if (!timeMatches.length) return "";
  if (timeMatches.length >= 5) return timeMatches[timeMatches.length - 3];
  if (timeMatches.length >= 2) return timeMatches[1];
  return timeMatches[timeMatches.length - 1];
}

function compactRosterBody(line: string): string {
  return String(line || "")
    .replace(/^\d{1,2}-[A-Za-zçÇ]{3,9}-\d{2,4}/, "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

function parseCompactFlightLine(line: string, date: string, timeMatches: string[]): Duty | null {
  const body = compactRosterBody(line);
  const compactFlight = body.match(
    /^(?:(\d{1,2}:\d{2}))?([A-Z]{2}\d{3,5})(?:FDT|FO|CA|CAPT|SEN)(?:OP|DH|PS)?([A-Z]{3})(\d{1,2}:\d{2})([A-Z]{3})(\d{1,2}:\d{2})/,
  );
  if (!compactFlight) return null;

  return normalizeDuty({
    date,
    reportTime: compactFlight[1] || "",
    start: compactFlight[4],
    end: compactFlight[6],
    dutyEnd: findNextDutyEnd(timeMatches, compactFlight[4], compactFlight[6]),
    type: "Voo",
    from: compactFlight[3],
    to: compactFlight[5],
    flight: compactFlight[2],
    notes: line,
  });
}

function compactActivityBase(line: string): string {
  const body = compactRosterBody(line);
  const activity = body.match(
    /(?:ASB|HSBE?|DO)(?:-\d+)?(?:\/\d{6}\/[A-Z0-9-]+)?(?:-?P)?(?:FDT|FO|CA|CAPT|SEN)?(?:OP|DH|PS)?(?:(?:\d{1,2}:\d{2}))*([A-Z]{3})/,
  );
  return activity ? activity[1] : "";
}

function compactActivityCode(line: string): string {
  const body = compactRosterBody(line);
  const activity = body.match(/^(?:\d{1,2}:\d{2})?(ASB|HSBE?|DO)(?=-|\d|FDT|FO|CA|CAPT|SEN|[A-Z]{3}|$)/);
  return activity ? activity[1] : "";
}

function iflightNeoEventCode(line: string): string {
  const body = compactRosterBody(line)
    .replace(/^(?:DOM|SEG|TER|QUA|QUI|SEX|SAB|SUN|MON|TUE|WED|THU|FRI|SAT)/, "")
    .replace(/^(?:(?:[01]?\d|2[0-3]):[0-5]\d)+/, "");
  for (const code of iflightNeoCodes) {
    if (iflightPreservedCodes.has(code)) continue;
    if (!body.startsWith(code)) continue;
    const rest = body.slice(code.length);
    if (!rest) return code;
    if (/^[-/]/.test(rest)) return code;
    if (/^(?:FDT|FO|CA|CAPT|SEN|OP|DH|PS)/.test(rest)) return code;
    if (/^(?:[01]?\d|2[0-3]):[0-5]\d/.test(rest)) return code;
    if (/^[A-Z]{3}(?=$|(?:[01]?\d|2[0-3]):[0-5]\d|FDT|FO|CA|CAPT|SEN|OP|DH|PS)/.test(rest)) return code;
  }
  return "";
}

function isIflightNeoCode(code: string): boolean {
  return Boolean(iflightNeoTags[code]);
}

function inferType(line: string, hasRouteOrFlight: boolean, neoCode = ""): string {
  const compactCode = compactActivityCode(line);
  if (compactCode === "ASB") return "Reserva";
  if (compactCode === "HSB" || compactCode === "HSBE") return "Sobreaviso";
  if (compactCode === "DO") return "Folga";
  if (neoCode && iflightNeoTags[neoCode]) return iflightNeoTags[neoCode];

  const normalized = normalizeText(line);
  if (/(^|[^a-z])(folga|day off|off|do)(?=[^a-z]|\d|$)/.test(normalized)) return "Folga";
  if (/(^|[^a-z])(sobreaviso|standby|hsb|hsbe)(?=[^a-z]|\d|$)/.test(normalized)) return "Sobreaviso";
  if (/(^|[^a-z])(reserva|sb|asb)(?=[^a-z]|\d|$)/.test(normalized)) return "Reserva";
  if (/\b(treinamento|simulador|simulator|curso|ground school|reciclagem)\b/.test(normalized)) return "Treinamento";
  if (/\b(posicionamento|deadhead|dh|deslocamento)\b/.test(normalized)) return "Voo";
  return hasRouteOrFlight ? "Voo" : "Programação";
}

export function parsePlainScheduleText(text: string): Duty[] {
  const fallbackYear = extractScheduleYear(text);
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 3);
  const duties: Array<Duty | null> = [];
  let activeDate = "";

  for (const line of lines) {
    const lineDate = parseFlexibleDate(line, fallbackYear);
    const date = lineDate || activeDate;
    if (!date) continue;
    if (lineDate) activeDate = date;

    const normalized = normalizeText(line);
    if (/^(data|date|pagina|page|emitido|impresso|trip|escala|roster report)\b/.test(normalized)) continue;
    if (/\/\d{6}\//.test(line) && !/\b(?:[01]?\d|2[0-3])(?::|h)[0-5]\d\b/.test(line)) continue;

    const timeMatches = [...line.matchAll(/(?:[01]?\d|2[0-3])(?::|h)[0-5]\d/g)]
      .map((match) => normalizeTime(match[0].replace("h", ":")))
      .filter(Boolean);
    const compactFlightDuty = parseCompactFlightLine(line, date, timeMatches);
    if (compactFlightDuty) {
      duties.push(compactFlightDuty);
      continue;
    }
    const neoCode = iflightNeoEventCode(line);

    const rosterFlight = line
      .toUpperCase()
      .match(
        /\b([A-Z]{2}\s?\d{3,5})\s+(?:(?:FDT|FO|CA|CAPT|SEN)\s+)?(?:(?:OP|DH)\s+)?([A-Z]{3})\s+((?:[01]?\d|2[0-3]):[0-5]\d)\s+([A-Z]{3})\s+((?:[01]?\d|2[0-3]):[0-5]\d)\b/,
      );
    if (rosterFlight) {
      const dutyEnd = findNextDutyEnd(timeMatches, rosterFlight[3], rosterFlight[5]);
      const reportTime = timeMatches[0] && timeMatches[0] !== rosterFlight[3] ? timeMatches[0] : "";
      duties.push(
        normalizeDuty({
          date,
          reportTime,
          start: rosterFlight[3],
          end: rosterFlight[5],
          dutyEnd,
          type: "Voo",
          from: rosterFlight[2],
          to: rosterFlight[4],
          flight: rosterFlight[1].replace(/\s+/, ""),
          notes: line,
        }),
      );
      continue;
    }

    const airportMatches = [...line.toUpperCase().matchAll(/\b[A-Z]{3}\b/g)]
      .map((match) => match[0])
      .filter(
        (code) =>
          !["PDF", "UTC", "DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB", "JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ", "ASB", "HSB"].includes(code),
      )
      .filter((code) => !isIflightNeoCode(code));
    if (!airportMatches.length) {
      const base = compactActivityBase(line);
      if (base) airportMatches.push(base);
    }
    const flightMatch = line.toUpperCase().match(/\b[A-Z]{2}\s?\d{3,5}\b/);
    const activityCode = compactActivityCode(line);
    const hasKeyword =
      /(^|[^A-Z])(voo|flight|folga|reserva|standby|treinamento|simulador|curso|posicionamento|deadhead|pernoite|DO|ASB|HSB|HSBE)(?=[^A-Z]|\d|$)/i.test(line) ||
      Boolean(activityCode) ||
      Boolean(neoCode);
    const hasRouteOrFlight = airportMatches.length >= 2 || Boolean(flightMatch);
    // Atividades sem horario (ex.: "DO GRU" = folga o dia todo) ainda sao validas
    // desde que haja base/aeroporto reconhecido.
    const keepTimelessActivity = (Boolean(activityCode) || Boolean(neoCode)) && airportMatches.length > 0;

    if (!lineDate && !hasKeyword && !hasRouteOrFlight) continue;
    if (!timeMatches.length && !hasRouteOrFlight && !neoCode && !keepTimelessActivity) continue;
    if (!hasKeyword && !hasRouteOrFlight && timeMatches.length < 2 && !keepTimelessActivity) continue;

    const type = inferType(line, hasRouteOrFlight, neoCode);
    const timedActivity = ["Reserva", "Sobreaviso", "Folga"].includes(type);
    const hasReport = ["Reserva", "Sobreaviso"].includes(type);
    const activityEnd = timedActivity ? findActivityEnd(timeMatches) : "";
    duties.push(
      normalizeDuty({
        date,
        reportTime: hasReport ? timeMatches[0] || "" : "",
        start: timeMatches[0] || "",
        end: activityEnd || timeMatches[1] || "",
        dutyEnd: activityEnd,
        type,
        from: airportMatches[0] || "",
        to: airportMatches[1] || "",
        flight: flightMatch ? flightMatch[0].replace(/\s+/, "") : "",
        hotel: /\b(hotel|pernoite|layover)\b/i.test(line)
          ? line.replace(/^.*?\b(hotel|pernoite|layover)\b[:\s-]*/i, "").slice(0, 80)
          : "",
        notes: line,
      }),
    );
  }

  const seen = new Set<string>();
  return duties.filter(isDuty).filter((duty) => {
    const key = [duty.date, duty.start, duty.end, duty.type, duty.from, duty.to, duty.flight].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function parseScheduleText(text: string): Duty[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed.map(normalizeDuty).filter(isDuty);
    if (Array.isArray(parsed.duties)) return parsed.duties.map(normalizeDuty).filter(isDuty);
  } catch {
    // fallback CSV/texto abaixo
  }

  const rows = parseCSV(trimmed);
  if (!rows.length) return [];

  const first = rows[0].map(normalizeText);
  const hasHeader = first.some((header) => ["data", "date", "inicio", "start", "tipo", "type"].includes(header));
  const headers = hasHeader ? first : ["data", "inicio", "fim", "tipo", "origem", "destino", "voo", "hotel", "observacoes"];
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const csvDuties = dataRows
    .map((row) => {
      const record: Record<string, string> = {};
      headers.forEach((header, index) => {
        record[header] = row[index] || "";
      });
      return normalizeDuty({
        date: record.data || record.date,
        start: record.inicio || record.start,
        reportTime: record.apresentacao || record.report || record.reporttime,
        end: record.fim || record.end,
        dutyEnd: record.fim_jornada || record.fimjornada || record.dutyend || record.debrief,
        type: record.tipo || record.type || "Voo",
        from: record.origem || record.from,
        to: record.destino || record.to,
        flight: record.voo || record.flight,
        hotel: record.hotel,
        notes: record.observacoes || record.notes || record.obs,
      });
    })
    .filter(isDuty);
  return csvDuties.length ? csvDuties : parsePlainScheduleText(trimmed);
}
