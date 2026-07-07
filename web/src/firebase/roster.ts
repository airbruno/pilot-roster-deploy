import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./client";
import type { RosterPayload } from "../domain/types";

export interface PilotProfile {
  displayName?: string;
  familyNote?: string;
  activeRosterMonth?: string;
  updatedAt?: string;
}

export async function loadPilotProfile(pilotId: string): Promise<PilotProfile> {
  const snapshot = await getDoc(doc(db, "pilots", pilotId));
  return snapshot.exists() ? (snapshot.data() as PilotProfile) : {};
}

export async function loadRosterMonth(pilotId: string, month: string): Promise<RosterPayload | null> {
  const snapshot = await getDoc(doc(db, "pilots", pilotId, "rosters", month));
  return snapshot.exists() ? (snapshot.data() as RosterPayload) : null;
}

export async function publishRoster(pilotId: string, month: string, payload: RosterPayload): Promise<void> {
  await setDoc(
    doc(db, "pilots", pilotId),
    { displayName: payload.meta.pilotName, activeRosterMonth: month, updatedAt: payload.updatedAt },
    { merge: true },
  );
  await setDoc(doc(db, "pilots", pilotId, "rosters", month), payload);
}
