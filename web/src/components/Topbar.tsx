import { formatMonth } from "../domain/dates";

function BrandMark() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-flight/15 text-flight">
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M27.7 6.5 13.9 19l1.7 7.1-2.2 1.2-3.5-5.1-5.8 2.1-1.3-2.2 5.1-4.1-2.2-8.4 2.2-1.1 4.9 6.1 12-10.6c1.1-.9 2.9-.3 3.3.9.2.6.1 1.1-.4 1.6Z" />
      </svg>
    </span>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}

export function Topbar({
  title,
  subtitle,
  visibleMonth,
  onPrev,
  onNext,
  onToday,
  onLogout,
}: {
  title: string;
  subtitle: string;
  visibleMonth: Date;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onLogout?: () => void;
}) {
  return (
    <header className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandMark />
          <div className="min-w-0">
            <p className="text-[0.65rem] font-bold tracking-[0.09em] text-muted uppercase">{subtitle}</p>
            <h1 className="truncate text-lg font-extrabold text-ink">{title}</h1>
          </div>
        </div>
        {onLogout && (
          <button type="button" onClick={onLogout} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-muted hover:text-ink">
            Sair
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={onPrev} aria-label="Mês anterior" className="grid h-10 w-10 place-items-center rounded-xl bg-flight text-white transition hover:brightness-110">
          <Chevron dir="left" />
        </button>
        <div className="flex-1 rounded-xl border border-line bg-panel/60 py-2.5 text-center text-base font-bold text-ink first-letter:uppercase">
          {formatMonth(visibleMonth)}
        </div>
        <button type="button" onClick={onNext} aria-label="Próximo mês" className="grid h-10 w-10 place-items-center rounded-xl bg-flight text-white transition hover:brightness-110">
          <Chevron dir="right" />
        </button>
        <button type="button" onClick={onToday} className="rounded-xl border border-line px-3.5 py-2.5 text-sm font-bold text-ink hover:bg-panel">
          Hoje
        </button>
      </div>
    </header>
  );
}
