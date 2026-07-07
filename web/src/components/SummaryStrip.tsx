import type { Duty } from "../domain/types";
import { distinctDutyDays, dutiesForMonth, inactiveDatesForMonth, typeToClass } from "../domain/duties";

export function SummaryStrip({ duties, visibleMonth }: { duties: Duty[]; visibleMonth: Date }) {
  const month = dutiesForMonth(duties, visibleMonth);
  const items = [
    { label: "Folgas", value: distinctDutyDays(month, (d) => typeToClass(d.type) === "off"), tone: "text-off" },
    { label: "Reservas", value: distinctDutyDays(month, (d) => typeToClass(d.type) === "reserve"), tone: "text-reserve" },
    { label: "Sobreavisos", value: distinctDutyDays(month, (d) => typeToClass(d.type) === "standby"), tone: "text-standby" },
    { label: "Inativos", value: inactiveDatesForMonth(duties, visibleMonth).length, tone: "text-flight" },
  ];
  return (
    <div className="grid grid-cols-4 gap-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-line bg-panel/60 px-2 py-2 text-center">
          <div className={`text-xl font-extrabold ${item.tone}`}>{item.value}</div>
          <div className="text-[0.68rem] font-semibold text-muted">{item.label}</div>
        </div>
      ))}
    </div>
  );
}
