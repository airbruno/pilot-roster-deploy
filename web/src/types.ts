export type Mode = "family" | "pilot";

export interface UserProfile {
  role: "pilot" | "family";
  name: string;
  email: string;
  pilotIds: string[];
  createdAt?: string;
}

export interface FamilyAccessItem {
  id: string;
  email: string;
  familyUid: string;
  familyName: string;
  status: "active" | "pending";
}

export type SyncMode = "idle" | "syncing" | "ready" | "offline" | "error";

export interface SyncState {
  mode: SyncMode;
  message: string;
  source: string;
}
