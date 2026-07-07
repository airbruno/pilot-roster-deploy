import type { CalendarSegment, Duty } from "../domain/types";
import { badgeLabel, calendarSegments, datesForVisibleMonth, dutiesForMonth, typeToClass } from "../domain/duties";
import { formatMonth, formatWeekdayName, todayKey } from "../domain/dates";
import { splitDayDutiesIntoJourneyBlocks } from "../domain/journeys";
import { Badge } from "../ui/Badge";
import { JourneyBlockView } from "./DutyBlocks";

function BedIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 11V5.5A1.5 1.5 0 0 1 4.5 4h2A2.5 2.5 0 0 1 9 6.5V11" />
      <path d="M3 18v-7h14.5A3.5 3.5 0 0 1 21 14.5V18" />
      <path d="M3 18v2M21 18v2M3 14h18" />
    </svg>
  );
}

function DayCard({ segment, today }: { segment: Extract<CalendarSegment, { type: "day" }>; today: string }) {
  const { date, key, dayDuties, inactive } = segment;
  const primary = dayDuties[0];
  const isToday = key === today;

  return (
    <article
      className={`rounded-2xl border p-4 transition-colors ${
        isToday ? "border-flight/60 bg-flight/[0.06]" : "border-line bg-panel/70"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-extrabold text-ink">{date.getDate()}</span>
          <span className="text-sm font-medium text-muted">{formatWeekdayName(date)}</span>
        </div>
        {primary ? (
          <Badge cls={typeToClass(primary.type)}>{badgeLabel(primary)}</Badge>
        ) : inactive ? (
          <Badge cls="flight">Voo</Badge>
        ) : null}
      </div>

      {dayDuties.length ? (
        <div className="space-y-2">
          {splitDayDutiesIntoJourneyBlocks(dayDuties).map((block, index, blocks) => (
            <JourneyBlockView key={index} block={block} index={index} total={blocks.length} />
          ))}
        </div>
      ) : inactive ? (
        <div className="flex items-center gap-2 border-l-2 border-flight/60 pl-3 text-sm font-semibold text-muted">
          <BedIcon /> Inativo
        </div>
      ) : (
        <div className="text-sm text-muted/70">Sem dados</div>
      )}
    </article>
  );
}

function EmptyRange({ segment }: { segment: Extract<CalendarSegment, { type: "empty-range" }> }) {
  const first = segment.days[0];
  const last = segment.days[segment.days.length - 1];
  const monthName = formatMonth(first.date).split(" ")[0];
  const range = first.key === last.key ? `${first.date.getDate()}` : `${first.date.getDate()}–${last.date.getDate()}`;
  return (
    <div className="flex items-center justify-between rounded-2xl border border-dashed border-line/70 px-4 py-3 text-sm">
      <span className="font-semibold text-muted">
        {range} de {monthName}
      </span>
      <span className="text-muted/70">{segment.days.length} dias sem programação</span>
    </div>
  );
}

export function Calendar({ duties, visibleMonth }: { duties: Duty[]; visibleMonth: Date }) {
  if (!duties.length) {
    return (
      <div className="rounded-2xl border border-line bg-panel/70 p-8 text-center">
        <p className="font-bold text-ink">Nenhuma escala publicada ainda.</p>
        <p className="mt-1 text-sm text-muted">Assim que o piloto publicar uma escala, os dias aparecem aqui.</p>
      </div>
    );
  }

  const today = todayKey();
  const segments = calendarSegments(datesForVisibleMonth(visibleMonth), dutiesForMonth(duties, visibleMonth), today);

  return (
    <div className="space-y-3">
      {segments.map((segment, index) =>
        segment.type === "day" ? (
          <DayCard key={segment.key} segment={segment} today={today} />
        ) : (
          <EmptyRange key={`range-${index}`} segment={segment} />
        ),
      )}
    </div>
  );
}
