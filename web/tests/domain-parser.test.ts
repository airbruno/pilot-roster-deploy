import { describe, expect, test } from "vitest";
import { normalizeDuty, parseScheduleText } from "../src/domain/parser";
import { typeToClass, formatDutyTimeRange } from "../src/domain/duties";

describe("parseScheduleText", () => {
  test("texto vazio ou sem escala nao gera itens", () => {
    expect(parseScheduleText("")).toHaveLength(0);
    expect(parseScheduleText("   \n\n  ")).toHaveLength(0);
    expect(parseScheduleText("relatorio sem datas nem horarios")).toHaveLength(0);
  });

  test("conteudo binario de PDF malformado nao gera itens nem lanca erro", () => {
    const junk = "%PDF-1.4\n%âãÏÓ\nxref 0 12 trailer <</Root 1 0 R>> startxref 116 %%EOF";
    expect(parseScheduleText(junk)).toHaveLength(0);
  });

  test("JSON de escala e aceito (array e objeto com duties)", () => {
    const duty = { date: "2026-07-10", type: "Folga", from: "GRU" };
    expect(parseScheduleText(JSON.stringify([duty]))).toHaveLength(1);
    expect(parseScheduleText(JSON.stringify({ duties: [duty] }))).toHaveLength(1);
  });

  test("JSON com registros sem data descarta apenas os invalidos", () => {
    const parsed = parseScheduleText(JSON.stringify([{ date: "2026-07-10", type: "Folga" }, { type: "Voo", flight: "LA1234" }]));
    expect(parsed).toHaveLength(1);
    expect(parsed[0].date).toBe("2026-07-10");
  });

  test("CSV com cabecalho em portugues", () => {
    const csv = "data,inicio,fim,tipo,origem,destino,voo\n15/07/2026,08:00,09:05,Voo,GRU,GIG,LA1234";
    const parsed = parseScheduleText(csv);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].flight).toBe("LA1234");
    expect(parsed[0].from).toBe("GRU");
    expect(parsed[0].date).toBe("2026-07-15");
  });

  test("linha compacta do iFlight Neo vira voo com rota e horarios", () => {
    const parsed = parseScheduleText("Escala Julho 2026\n15-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50");
    expect(parsed).toHaveLength(1);
    const duty = parsed[0];
    expect(duty.type).toBe("Voo");
    expect(duty.flight).toBe("LA3000");
    expect(duty.from).toBe("CGH");
    expect(duty.to).toBe("BSB");
    expect(duty.start).toBe("06:00");
    expect(duty.end).toBe("07:50");
    expect(duty.reportTime).toBe("05:15");
  });

  test("codigos iFlight Neo viram os tipos rotulados", () => {
    const text = [
      "Escala 2026",
      "11-Jul-2026 DR GRU 00:00 23:59",
      "12-Jul-2026 VC GRU 00:00 23:59",
      "13-Jul-2026 SICK GRU 00:00 23:59",
      "14-Jul-2026 WEB4 09:00 10:00",
      "15-Jul-2026 HSBE-1 GRU 18:00 23:00",
      "16-Jul-2026 ASB1 GRU 09:00 17:00",
    ].join("\n");
    const byDate = Object.fromEntries(parseScheduleText(text).map((duty) => [duty.date, duty]));
    expect(byDate["2026-07-11"].type).toBe("Folga pedida");
    expect(byDate["2026-07-12"].type).toBe("Férias");
    expect(byDate["2026-07-13"].type).toBe("Dispensa médica");
    expect(byDate["2026-07-14"].type).toBe("Treinamento online");
    expect(byDate["2026-07-15"].type).toBe("Sobreaviso");
    expect(byDate["2026-07-16"].type).toBe("Reserva");
  });

  test("linhas duplicadas do PDF nao geram itens duplicados", () => {
    const line = "15-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50";
    expect(parseScheduleText(`Escala 2026\n${line}\n${line}\n${line}`)).toHaveLength(1);
  });

  test("voo que cruza a meia-noite mantem horarios e exibe (+1)", () => {
    const parsed = parseScheduleText("Escala 2026\n20-Jul-2026 21:20 LA3267 FO BSB 22:05 RBR 01:30");
    expect(parsed).toHaveLength(1);
    expect(formatDutyTimeRange(parsed[0])).toBe("22:05-01:30 (+1)");
  });

  test("cabecalhos e rodapes tipicos de PDF sao ignorados", () => {
    const text = ["Roster Report 2026", "Pagina 1 de 3", "Emitido em 01/07/2026 10:00", "15-Jul-2026 05:15 LA3000 FO CGH 06:00 BSB 07:50"].join("\n");
    const parsed = parseScheduleText(text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].flight).toBe("LA3000");
  });

  test("folga do dia inteiro sem horario (DO GRU) continua sendo importada", () => {
    const parsed = parseScheduleText("Escala 2026\n11-Jul-2026 DO GRU");
    expect(parsed).toHaveLength(1);
    expect(parsed[0].type).toBe("Folga");
    expect(parsed[0].date).toBe("2026-07-11");
    expect(typeToClass(parsed[0].type)).toBe("off");
  });
});

describe("normalizeDuty", () => {
  test("exige data e normaliza campos", () => {
    expect(normalizeDuty({ type: "Voo" })).toBeNull();
    const duty = normalizeDuty({ date: "15/07/2026", from: " gru ", to: "gig", flight: " LA1234 ", type: "Voo" });
    expect(duty).not.toBeNull();
    expect(duty!.date).toBe("2026-07-15");
    expect(duty!.from).toBe("GRU");
    expect(duty!.to).toBe("GIG");
    expect(duty!.flight).toBe("LA1234");
    expect(duty!.id).toBeTruthy();
  });
});

describe("typeToClass", () => {
  test("mapeia tipos com e sem acento", () => {
    expect(typeToClass("Folga")).toBe("off");
    expect(typeToClass("FÉRIAS")).toBe("off");
    expect(typeToClass("Sobreaviso")).toBe("standby");
    expect(typeToClass("Reserva")).toBe("reserve");
    expect(typeToClass("Treinamento online")).toBe("training");
    expect(typeToClass("tipo desconhecido")).toBe("flight");
  });
});
