import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "./store/useAppStore";
import { useSession, isPilotPath } from "./hooks/useSession";
import { useRoster } from "./hooks/useRoster";
import { roleForPath } from "./firebase/auth";
import { FamilyView } from "./components/FamilyView";
import { LoginScreen } from "./components/LoginScreen";

function LoadingScreen() {
  return (
    <div className="grid min-h-full place-items-center">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel/70 px-5 py-3 text-sm font-semibold text-muted">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-flight" />
        Carregando…
      </div>
    </div>
  );
}

export function App() {
  const pathname = window.location.pathname;
  useSession(pathname);
  useRoster();

  const { authReady, user, isShare } = useAppStore(
    useShallow((s) => ({ authReady: s.authReady, user: s.user, isShare: s.isShare })),
  );

  if (!authReady) return <LoadingScreen />;
  if (isShare) return <FamilyView />;
  if (user) {
    // Piloto e familia veem a agenda; painel de importacao/edicao do piloto entra a seguir.
    void isPilotPath(pathname);
    return <FamilyView />;
  }
  return <LoginScreen role={roleForPath(pathname)} />;
}
