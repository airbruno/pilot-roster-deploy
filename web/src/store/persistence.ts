import type { Duty, RosterMeta, RosterPayload } from "../domain/types";
import { normalizeDuty } from "../domain/parser";
import type { Mode } from "../types";

const STORAGE_KEY = "pilot-family-schedule-v1";
const PUBLISHED_ROSTER_KEY = "pilot-family-published-v1";
const LAST_SEEN_KEY = "pilot-family-last-seen-v1";

function isDuty(duty: Duty | null): duty is Duty {
  return duty !== null;
}

function normalizeDuties(value: unknown): Duty[] {
  return Array.isArray(value) ? value.map((duty) => normalizeDuty(duty as Record<string, unknown>)).filter(isDuty) : [];
}

export interface LocalRoster {
  meta: Partial<RosterMeta>;
  duties: Duty[];
}

export function saveLocal(meta: RosterMeta, duties: Duty[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, duties }));
  } catch (error) {
    console.error(error);
  }
}

export function loadLocal(): LocalRoster | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored);
    return { meta: parsed.meta ?? {}, duties: normalizeDuties(parsed.duties) };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function publishedRosterCacheKey(pilotId: string, month: string): string {
  return pilotId ? `${PUBLISHED_ROSTER_KEY}-${pilotId}-${month}` : `${PUBLISHED_ROSTER_KEY}-${month}`;
}

export function savePublishedRosterCache(pilotId: string, payload: RosterPayload, month: string): void {
  try {
    localStorage.setItem(publishedRosterCacheKey(pilotId, month), JSON.stringify(payload));
  } catch (error) {
    console.error(error);
  }
}

export function loadPublishedRosterCache(pilotId: string, month: string): RosterPayload | null {
  const key = publishedRosterCacheKey(pilotId, month);
  const stored = localStorage.getItem(key);
  if (!stored) return null;
  try {
    const payload = JSON.parse(stored) as RosterPayload;
    return { meta: payload.meta ?? {}, duties: normalizeDuties(payload.duties) };
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}

function seenKey(pilotId: string): string {
  return pilotId ? `${LAST_SEEN_KEY}-${pilotId}` : LAST_SEEN_KEY;
}

interface FreshnessContext {
  mode: Mode;
  isShare: boolean;
  pilotId: string;
  updatedAt: string;
}

export function isRosterFresh({ mode, isShare, pilotId, updatedAt }: FreshnessContext): boolean {
  if (mode !== "family" || isShare || !updatedAt) return false;
  try {
    const seen = localStorage.getItem(seenKey(pilotId));
    return !seen || updatedAt > seen;
  } catch {
    return false;
  }
}

export function markRosterSeen({ mode, isShare, pilotId, updatedAt }: FreshnessContext): void {
  if (mode !== "family" || isShare || !updatedAt) return;
  try {
    localStorage.setItem(seenKey(pilotId), updatedAt);
  } catch (error) {
    console.error(error);
  }
}
