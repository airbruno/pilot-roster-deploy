import { useEffect } from "react";
import type { Duty } from "../domain/types";
import { normalizeDuty } from "../domain/parser";
import { decodeSharePayload } from "../domain/share";
import { useAppStore } from "../store/useAppStore";
import { ensureUserProfile, logout, onAuthChange, roleForPath } from "../firebase/auth";
import { claimFamilyAccess, loadFamilyAccess } from "../firebase/family";
import { loadPilotProfile } from "../firebase/roster";

export function isPilotPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, "") === "/piloto";
}

function visibleMonthFromDuties(duties: Duty[]): Date | undefined {
  const first = duties[0];
  if (!first) return undefined;
  return new Date(Number(first.date.slice(0, 4)), Number(first.date.slice(5, 7)) - 1, 1);
}

/** Le o link ?share= e hidrata o modo familiar somente-leitura. */
function tryHydrateShare(): boolean {
  const share = new URLSearchParams(window.location.search).get("share");
  if (!share) return false;
  try {
    const payload = decodeSharePayload(share);
    const duties = (payload.duties || [])
      .map((duty) => normalizeDuty(duty as unknown as Record<string, unknown>))
      .filter((duty): duty is Duty => duty !== null);
    useAppStore.getState().hydrateShare(payload.meta || {}, duties, visibleMonthFromDuties(duties));
    useAppStore.getState().setAuthReady(true);
    return true;
  } catch {
    return false;
  }
}

/** Assina o estado de autenticacao e prepara perfil, modo e piloto alvo. */
export function useSession(pathname: string): void {
  useEffect(() => {
    if (tryHydrateShare()) return;

    const role = roleForPath(pathname);
    useAppStore.getState().setMode(role);

    const unsubscribe = onAuthChange(async (user) => {
      const store = useAppStore.getState();
      store.setUser(user);
      if (!user) {
        store.setProfile(null);
        store.setTargetPilotId("");
        store.setAuthReady(true);
        return;
      }

      store.pushLoading("Carregando acesso...");
      try {
        let profile = await ensureUserProfile(user, role);
        store.setProfile(profile);

        if (isPilotPath(pathname) && profile.role !== "pilot") {
          store.setProfile(null);
          store.setTargetPilotId("");
          await logout();
          return;
        }

        if (isPilotPath(pathname) && profile.role === "pilot") {
          store.setMode("pilot");
          store.setTargetPilotId(user.uid);
          const pilotProfile = await loadPilotProfile(user.uid);
          store.setMeta({ pilotName: pilotProfile.displayName || profile.name || store.meta.pilotName });
          store.hydrateLocal();
          loadFamilyAccess(user.uid).then(store.setFamilyAccess).catch((error) => console.error(error));
        } else {
          store.setMode("family");
          try {
            const claim = await claimFamilyAccess();
            if (claim?.claimed) profile = await ensureUserProfile(user, role);
          } catch (error) {
            console.error(error);
          }
          store.setProfile(profile);
          store.setTargetPilotId(profile.pilotIds?.[0] || "");
        }
      } catch (error) {
        console.error(error);
      } finally {
        store.popLoading();
        store.setAuthReady(true);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}
