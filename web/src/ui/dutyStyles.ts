import type { DutyClass } from "../domain/types";

export const dutyBadgeClass: Record<DutyClass, string> = {
  flight: "bg-flight/20 text-flight ring-1 ring-flight/30",
  off: "bg-off/20 text-off ring-1 ring-off/30",
  standby: "bg-standby/20 text-standby ring-1 ring-standby/30",
  reserve: "bg-reserve/20 text-reserve ring-1 ring-reserve/30",
  training: "bg-training/20 text-training ring-1 ring-training/30",
  event: "bg-event/25 text-slate-200 ring-1 ring-event/30",
};

export const dutyBarClass: Record<DutyClass, string> = {
  flight: "bg-flight",
  off: "bg-off",
  standby: "bg-standby",
  reserve: "bg-reserve",
  training: "bg-training",
  event: "bg-event",
};

export const dutyTextClass: Record<DutyClass, string> = {
  flight: "text-flight",
  off: "text-off",
  standby: "text-standby",
  reserve: "text-reserve",
  training: "text-training",
  event: "text-slate-300",
};

export const dutyBorderClass: Record<DutyClass, string> = {
  flight: "border-flight",
  off: "border-off",
  standby: "border-standby",
  reserve: "border-reserve",
  training: "border-training",
  event: "border-event",
};
