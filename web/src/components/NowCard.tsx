import type { Duty } from "../domain/types";
import { currentPilotStatus } from "../domain/status";
import { dutyBarClass } from "../ui/dutyStyles";

function formatUpdated(updatedAt: string): string {
  if (!updatedAt) return "";
  return `Atualizado ${new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(updatedAt))}`;
}

export function NowCard({ duties, updatedAt, fresh, onSeen }: { duties: Duty[]; updatedAt: string; fresh: boolean; onSeen?: () => void }) {
  if (!duties.length) return null;
  const status = currentPilotStatus(duties);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-surface to-panel p-4">
      <span className={`absolute inset-y-0 left-0 w-1 ${dutyBarClass[status.cls]}`} aria-hidden />
      <div className="flex items-start justify-between gap-3 pl-2">
        <div className="min-w-0">
          <p className="text-[0.65rem] font-bold tracking-[0.09em] text-muted uppercase">Agora</p>
          <strong className="block text-lg font-extrabold text-ink">{status.title}</strong>
          {status.detail && <span className="text-sm font-medium text-muted">{status.detail}</span>}
        </div>
        <div className="flex flex-col items-end gap-1.5 whitespace-nowrap text-right">
          {updatedAt && <span className="text-[0.7rem] font-medium text-muted">{formatUpdated(updatedAt)}</span>}
          {fresh && (
            <button
              type="button"
              onClick={onSeen}
              className="rounded-full bg-off px-2.5 py-0.5 text-[0.68rem] font-bold text-[#04120c]"
            >
              Escala atualizada
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
