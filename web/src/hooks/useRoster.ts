import { useEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { monthKey } from "../domain/dates";
import { useAppStore } from "../store/useAppStore";
import { isRosterFresh, loadPublishedRosterCache, markRosterSeen, savePublishedRosterCache } from "../store/persistence";
import { loadPilotProfile, loadRosterMonth } from "../firebase/roster";

/** Carrega a escala do mes visivel do piloto alvo, descartando cargas obsoletas
 *  quando o usuario troca de mes rapidamente (token de sequencia). */
export function useRoster(): void {
  const { targetPilotId, visibleMonth, isShare, mode, authReady } = useAppStore(
    useShallow((s) => ({
      targetPilotId: s.targetPilotId,
      visibleMonth: s.visibleMonth,
      isShare: s.isShare,
      mode: s.mode,
      authReady: s.authReady,
    })),
  );
  const seqRef = useRef(0);

  useEffect(() => {
    if (isShare || !authReady || !targetPilotId) return;
    const store = useAppStore.getState();
    const month = monthKey(visibleMonth);

    const cached = loadPublishedRosterCache(targetPilotId, month);
    if (cached) store.applyPayload(cached, { replaceAll: false });

    const loadId = ++seqRef.current;
    store.pushLoading("Carregando escala...");
    if (mode === "family") store.setSync("syncing", "Sincronizando escala...");

    void (async () => {
      try {
        await loadPilotProfile(targetPilotId).then((profile) => {
          if (loadId === seqRef.current && profile.displayName) store.setMeta({ pilotName: profile.displayName });
        });
        const payload = await loadRosterMonth(targetPilotId, month);
        if (loadId !== seqRef.current) return;

        if (!payload) {
          store.setDuties(store.duties.filter((duty) => !duty.date.startsWith(month)));
          store.setSync("idle", "Nenhuma escala publicada para este mês.");
          return;
        }

        store.applyPayload(payload, { replaceAll: false });
        const after = useAppStore.getState();
        savePublishedRosterCache(
          targetPilotId,
          { meta: after.meta, duties: after.duties.filter((duty) => duty.date.startsWith(month)) },
          month,
        );

        if (mode === "family") {
          const context = { mode: "family" as const, isShare, pilotId: targetPilotId, updatedAt: after.meta.updatedAt };
          store.setSync("ready", isRosterFresh(context) ? "Nova escala sincronizada." : "Escala já estava atualizada neste aparelho.", "network");
          setTimeout(() => markRosterSeen({ ...context, updatedAt: useAppStore.getState().meta.updatedAt }), 6000);
        }
      } catch (error) {
        console.error(error);
        store.setSync(
          navigator.onLine ? "error" : "offline",
          navigator.onLine ? "Não foi possível atualizar agora. Exibindo a última escala salva." : "Offline. Exibindo a última escala salva.",
          "cache",
        );
      } finally {
        store.popLoading();
      }
    })();
  }, [targetPilotId, visibleMonth, isShare, mode, authReady]);
}
