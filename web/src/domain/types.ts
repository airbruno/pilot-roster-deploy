export type DutyClass = "flight" | "reserve" | "standby" | "training" | "off" | "event";

export interface Duty {
  id: string;
  date: string; // yyyy-mm-dd
  reportTime: string;
  start: string; // HH:MM ou ""
  end: string;
  dutyEnd: string;
  type: string; // rotulo de exibicao (ex.: "Voo", "Folga", "Sobreaviso")
  from: string;
  to: string;
  flight: string;
  hotel: string;
  notes: string;
}

/** Entrada crua para normalizeDuty (aceita apelidos PT/EN de campos). */
export type DutyInput = Record<string, unknown>;

export interface RosterMeta {
  pilotName: string;
  updatedAt: string;
  [key: string]: unknown;
}

export interface RosterPayload {
  meta: Partial<RosterMeta>;
  duties: Duty[];
  publishedBy?: string;
  updatedAt?: string;
}

export type JourneyBlock = { type: "flight" | "activity"; duties: Duty[] };

export interface PilotStatus {
  title: string;
  detail: string;
  cls: DutyClass;
}

export interface ImportSummary {
  month: string;
  total: number;
  counts: Record<"flight" | "off" | "reserve" | "standby" | "training" | "event", number>;
  warnings: string[];
}

export type CalendarSegment =
  | { type: "day"; date: Date; key: string; dayDuties: Duty[]; inactive: boolean; isToday: boolean }
  | { type: "empty-range"; days: Array<{ date: Date; key: string }> };
