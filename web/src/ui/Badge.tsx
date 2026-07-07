import type { DutyClass } from "../domain/types";
import { dutyBadgeClass } from "./dutyStyles";

export function Badge({ cls, children }: { cls: DutyClass; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold ${dutyBadgeClass[cls]}`}>
      {children}
    </span>
  );
}
