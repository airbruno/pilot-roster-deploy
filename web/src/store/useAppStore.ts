import { create } from "zustand";
import type { User } from "firebase/auth";
import type { Duty, RosterMeta, RosterPayload } from "../domain/types";
import { startOfCurrentMonth } from "../domain/dates";
import type { FamilyAccessItem, Mode, SyncMode, UserProfile } from "../types";
import { loadLocal, saveLocal } from "./persistence";
import { applyRosterPayload, deleteDuty, importDutiesFromText, type ImportResult, upsertDuty } from "./rosterOps";

interface AppState {
  meta: RosterMeta;
  duties: Duty[];
  visibleMonth: Date;
  mode: Mode;
  isShare: boolean;
  editingDutyId: string | null;

  user: User | null;
  profile: UserProfile | null;
  targetPilotId: string;
  familyAccess: FamilyAccessItem[];
  authReady: boolean;

  sync: { mode: SyncMode; message: string; source: string };
  loadingDepth: number;
  loadingMessage: string;

  // acoes
  setMode: (mode: Mode) => void;
  setVisibleMonth: (date: Date) => void;
  shiftMonth: (amount: number) => void;
  goToCurrentMonth: () => void;
  setDuties: (duties: Duty[]) => void;
  setMeta: (meta: Partial<RosterMeta>) => void;

  importText: (text: string) => ImportResult;
  upsert: (duty: Duty) => void;
  remove: (id: string) => boolean;
  applyPayload: (payload: RosterPayload, options?: { replaceAll?: boolean }) => void;
  hydrateLocal: () => void;
  hydrateShare: (meta: Partial<RosterMeta>, duties: Duty[], visibleMonth?: Date) => void;

  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setTargetPilotId: (id: string) => void;
  setFamilyAccess: (items: FamilyAccessItem[]) => void;
  setAuthReady: (ready: boolean) => void;
  setSync: (mode: SyncMode, message?: string, source?: string) => void;
  setEditingDuty: (id: string | null) => void;
  pushLoading: (message: string) => void;
  popLoading: () => void;
}

function persistIfPilot(state: AppState) {
  if (state.mode === "pilot" && !state.isShare) saveLocal(state.meta, state.duties);
}

export const useAppStore = create<AppState>((set, get) => ({
  meta: { pilotName: "Piloto", updatedAt: new Date().toISOString() },
  duties: [],
  visibleMonth: startOfCurrentMonth(),
  mode: "family",
  isShare: false,
  editingDutyId: null,

  user: null,
  profile: null,
  targetPilotId: "",
  familyAccess: [],
  authReady: false,

  sync: { mode: "idle", message: "", source: "" },
  loadingDepth: 0,
  loadingMessage: "Carregando...",

  setMode: (mode) => set({ mode }),
  setVisibleMonth: (visibleMonth) => set({ visibleMonth }),
  shiftMonth: (amount) =>
    set((s) => ({ visibleMonth: new Date(s.visibleMonth.getFullYear(), s.visibleMonth.getMonth() + amount, 1) })),
  goToCurrentMonth: () => set({ visibleMonth: startOfCurrentMonth() }),
  setDuties: (duties) => set({ duties }),
  setMeta: (meta) => set((s) => ({ meta: { ...s.meta, ...meta } })),

  importText: (text) => {
    const result = importDutiesFromText(get().duties, text);
    if (result.ok && result.duties && result.visibleMonth) {
      set((s) => ({
        duties: result.duties!,
        visibleMonth: result.visibleMonth!,
        meta: { ...s.meta, updatedAt: new Date().toISOString() },
      }));
      persistIfPilot(get());
    }
    return result;
  },

  upsert: (duty) => {
    set((s) => ({
      duties: upsertDuty(s.duties, duty),
      meta: { ...s.meta, updatedAt: new Date().toISOString() },
      visibleMonth: new Date(Number(duty.date.slice(0, 4)), Number(duty.date.slice(5, 7)) - 1, 1),
    }));
    persistIfPilot(get());
  },

  remove: (id) => {
    const { duties, changed } = deleteDuty(get().duties, id);
    if (changed) {
      set((s) => ({ duties, meta: { ...s.meta, updatedAt: new Date().toISOString() } }));
      persistIfPilot(get());
    }
    return changed;
  },

  applyPayload: (payload, options) => {
    const { duties, meta } = applyRosterPayload(get().duties, get().meta, payload, options);
    set({ duties, meta });
  },

  hydrateLocal: () => {
    const local = loadLocal();
    if (!local) return;
    set((s) => ({ meta: { ...s.meta, ...local.meta }, duties: local.duties }));
  },

  hydrateShare: (meta, duties, visibleMonth) =>
    set((s) => ({
      meta: { ...s.meta, ...meta },
      duties,
      mode: "family",
      isShare: true,
      ...(visibleMonth ? { visibleMonth } : {}),
    })),

  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  setTargetPilotId: (targetPilotId) => set({ targetPilotId }),
  setFamilyAccess: (familyAccess) => set({ familyAccess }),
  setAuthReady: (authReady) => set({ authReady }),
  setSync: (mode, message = "", source = "") => set({ sync: { mode, message, source } }),
  setEditingDuty: (editingDutyId) => set({ editingDutyId }),
  pushLoading: (message) => set((s) => ({ loadingDepth: s.loadingDepth + 1, loadingMessage: message })),
  popLoading: () => set((s) => ({ loadingDepth: Math.max(0, s.loadingDepth - 1) })),
}));
