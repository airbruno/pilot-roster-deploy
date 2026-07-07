import { expect, test } from "vitest";
import { normalizeDuty } from "../src/domain/parser";
import { formatJourneyDutyEnd, splitDayDutiesIntoJourneyBlocks } from "../src/domain/journeys";
import type { Duty } from "../src/domain/types";

function duties(): Duty[] {
  return [
    { date: "2026-06-29", type: "Voo", reportTime: "", start: "02:10", end: "05:20", dutyEnd: "05:50", from: "RBR", to: "BSB", flight: "LA3675" },
    { date: "2026-06-29", type: "Voo", reportTime: "05:15", start: "06:00", end: "07:50", dutyEnd: "08:20", from: "CGH", to: "BSB", flight: "LA3000" },
    { date: "2026-06-29", type: "Voo", reportTime: "21:20", start: "22:05", end: "01:30", dutyEnd: "03:25", from: "BSB", to: "RBR", flight: "LA3267" },
  ].map((duty) => normalizeDuty(duty)!);
}

test("agrupa jornadas do mesmo dia com base em apresentacao/gap", () => {
  const blocks = splitDayDutiesIntoJourneyBlocks(duties());
  const routesByBlock = blocks.map((block) => block.duties.map((duty) => `${duty.from}-${duty.to}`));
  expect(routesByBlock).toEqual([["CGH-BSB"], ["BSB-RBR", "RBR-BSB"]]);
});

test("cada jornada expoe apresentacao e fim de jornada corretos", () => {
  const blocks = splitDayDutiesIntoJourneyBlocks(duties());
  const [first, second] = blocks;
  expect(first.duties.find((duty) => duty.reportTime)?.reportTime).toBe("05:15");
  expect(second.duties.find((duty) => duty.reportTime)?.reportTime).toBe("21:20");
  expect(formatJourneyDutyEnd(first.duties)).toBe("08:20");
  // a 2a jornada termina no dia seguinte (05:50 +1)
  expect(formatJourneyDutyEnd(second.duties)).toBe("05:50 (+1)");
});
