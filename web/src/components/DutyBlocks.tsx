import type { Duty, JourneyBlock } from "../domain/types";
import { formatDutyTimeRange, dutyPlaceLabel, flightRadarUrl, typeToClass } from "../domain/duties";
import { formatJourneyDutyEnd } from "../domain/journeys";
import { dutyBorderClass } from "../ui/dutyStyles";

function FlightDuty({ duty }: { duty: Duty }) {
  const url = flightRadarUrl(duty.flight);
  const time = formatDutyTimeRange(duty);
  return (
    <div className="border-l-2 border-flight/70 pl-3">
      {duty.flight ? (
        url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-flight hover:underline">
            {duty.flight.toUpperCase()}
          </a>
        ) : (
          <span className="text-sm font-bold text-flight">{duty.flight.toUpperCase()}</span>
        )
      ) : (
        <span className="text-sm font-bold text-flight">Voo</span>
      )}
      <div className="text-[0.95rem] font-bold text-ink">
        {duty.from && duty.to ? (
          <>
            {duty.from} <span className="text-muted">→</span> {duty.to}
          </>
        ) : (
          dutyPlaceLabel(duty)
        )}
      </div>
      {time && <div className="text-xs font-medium text-muted">{time}</div>}
    </div>
  );
}

function ActivityDuty({ duty }: { duty: Duty }) {
  const cls = typeToClass(duty.type);
  const time = formatDutyTimeRange(duty);
  const base = duty.from || duty.to || "";
  return (
    <div className={`border-l-2 pl-3 ${dutyBorderClass[cls]}`}>
      {base && <div className="text-[0.95rem] font-bold text-ink">{base}</div>}
      {time && <div className="text-xs font-medium text-muted">{time}</div>}
    </div>
  );
}

function DutyLine({ duty }: { duty: Duty }) {
  return typeToClass(duty.type) === "flight" ? <FlightDuty duty={duty} /> : <ActivityDuty duty={duty} />;
}

export function JourneyBlockView({ block, index, total }: { block: JourneyBlock; index: number; total: number }) {
  if (block.type !== "flight") {
    return (
      <div className="space-y-2">
        {block.duties.map((duty) => (
          <DutyLine key={duty.id} duty={duty} />
        ))}
      </div>
    );
  }

  const report = block.duties.find((duty) => duty.reportTime)?.reportTime;
  const dutyEnd = formatJourneyDutyEnd(block.duties);

  return (
    <div className="rounded-xl bg-navy/60 p-3 space-y-2">
      {total > 1 && <div className="text-[0.7rem] font-bold tracking-wide text-muted uppercase">Jornada {index + 1}</div>}
      {report && <div className="text-xs font-bold text-muted">Apresentação: {report}</div>}
      {block.duties.map((duty) => (
        <DutyLine key={duty.id} duty={duty} />
      ))}
      {dutyEnd && <div className="text-xs font-bold text-muted">Fim da jornada: {dutyEnd}</div>}
    </div>
  );
}
