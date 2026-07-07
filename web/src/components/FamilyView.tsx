import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "../store/useAppStore";
import { isRosterFresh, markRosterSeen } from "../store/persistence";
import { logout } from "../firebase/auth";
import { Topbar } from "./Topbar";
import { NowCard } from "./NowCard";
import { SummaryStrip } from "./SummaryStrip";
import { Calendar } from "./Calendar";

export function FamilyView() {
  const { duties, meta, visibleMonth, isShare, targetPilotId, shiftMonth, goToCurrentMonth } = useAppStore(
    useShallow((s) => ({
      duties: s.duties,
      meta: s.meta,
      visibleMonth: s.visibleMonth,
      isShare: s.isShare,
      targetPilotId: s.targetPilotId,
      shiftMonth: s.shiftMonth,
      goToCurrentMonth: s.goToCurrentMonth,
    })),
  );
  const [, forceRerender] = useState(0);
  const fresh = isRosterFresh({ mode: "family", isShare, pilotId: targetPilotId, updatedAt: meta.updatedAt });

  return (
    <main role="main" className="safe-px mx-auto w-full max-w-md space-y-4 py-5">
      <Topbar
        subtitle="Portal da família"
        title={meta.pilotName || "Piloto"}
        visibleMonth={visibleMonth}
        onPrev={() => shiftMonth(-1)}
        onNext={() => shiftMonth(1)}
        onToday={goToCurrentMonth}
        onLogout={isShare ? undefined : () => void logout()}
      />
      <NowCard
        duties={duties}
        updatedAt={meta.updatedAt}
        fresh={fresh}
        onSeen={() => {
          markRosterSeen({ mode: "family", isShare, pilotId: targetPilotId, updatedAt: meta.updatedAt });
          forceRerender((n) => n + 1);
        }}
      />
      <SummaryStrip duties={duties} visibleMonth={visibleMonth} />
      <Calendar duties={duties} visibleMonth={visibleMonth} />
    </main>
  );
}
