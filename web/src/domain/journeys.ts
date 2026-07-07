import type { Duty, JourneyBlock } from "./types";
import { elapsedMinutesBetween, formatTimeWithDayShift, minutesFromTime } from "./dates";
import { typeToClass } from "./duties";
import { JOURNEY_SPLIT_GAP_MINUTES } from "./codes";

function displayOrderKeyForDuty(duty: Duty, index: number, duties: Duty[]): number {
  if (typeToClass(duty.type) !== "flight" || duty.reportTime) return index;
  const dutyStart = minutesFromTime(duty.start);
  if (dutyStart === null || dutyStart > 6 * 60) return index;

  const anchorIndex = duties.findIndex((candidate, candidateIndex) => {
    if (candidateIndex === index || typeToClass(candidate.type) !== "flight") return false;
    const candidateStart = minutesFromTime(candidate.start);
    if (candidateStart === null || candidateStart <= dutyStart) return false;
    if (!candidate.to || !duty.from || candidate.to !== duty.from) return false;
    const gap = elapsedMinutesBetween(candidate.end, duty.start);
    return gap !== null && gap <= 3 * 60;
  });

  return anchorIndex >= 0 ? anchorIndex + 0.1 + dutyStart / (24 * 60 * 100) : index;
}

export function orderDutiesForJourneyDisplay(dayDuties: Duty[]): Duty[] {
  return dayDuties
    .map((duty, index) => ({ duty, order: displayOrderKeyForDuty(duty, index, dayDuties), index }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ duty }) => duty);
}

export function shouldStartNewJourney(currentFlightBlock: JourneyBlock, duty: Duty): boolean {
  if (!duty.reportTime) return false;
  const previousDuty = currentFlightBlock?.duties.at(-1);
  if (!previousDuty) return true;
  const previousEnd = previousDuty.dutyEnd || previousDuty.end;
  if (!previousEnd) return false;
  const nextStart = duty.reportTime || duty.start;
  const gap = elapsedMinutesBetween(previousEnd, nextStart);
  return gap === null || gap >= JOURNEY_SPLIT_GAP_MINUTES;
}

export function splitDayDutiesIntoJourneyBlocks(dayDuties: Duty[]): JourneyBlock[] {
  const blocks: JourneyBlock[] = [];
  let currentFlightBlock: JourneyBlock | null = null;

  orderDutiesForJourneyDisplay(dayDuties).forEach((duty) => {
    if (typeToClass(duty.type) !== "flight") {
      currentFlightBlock = null;
      blocks.push({ type: "activity", duties: [duty] });
      return;
    }

    if (!currentFlightBlock || shouldStartNewJourney(currentFlightBlock, duty)) {
      currentFlightBlock = { type: "flight", duties: [] };
      blocks.push(currentFlightBlock);
    }
    currentFlightBlock.duties.push(duty);
  });

  return blocks;
}

export function formatJourneyDutyEnd(duties: Duty[]): string {
  const dutyEndDuty = [...duties].reverse().find((duty) => duty.dutyEnd || duty.end);
  if (!dutyEndDuty) return "";
  const dutyEnd = dutyEndDuty.dutyEnd || dutyEndDuty.end;
  const reference = duties[0]?.start || dutyEndDuty.start || "";
  return formatTimeWithDayShift(dutyEnd, reference);
}
