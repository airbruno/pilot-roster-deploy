import type { DutyClass } from "./types";

/** Mapa de rotulo (normalizado) -> classe visual. */
export const typeClass: Record<string, DutyClass> = {
  voo: "flight",
  flight: "flight",
  reserva: "reserve",
  standby: "standby",
  treinamento: "training",
  training: "training",
  simulador: "training",
  "treinamento online": "training",
  folga: "off",
  off: "off",
  ferias: "off",
  "folga pedida": "off",
  licenca: "off",
  "dispensa medica": "off",
  afastamento: "off",
  inativo: "off",
  sobreaviso: "standby",
  "stand by": "standby",
  administrativo: "event",
  operacional: "event",
  deslocamento: "event",
  documento: "event",
  "exame medico": "event",
  ausencia: "event",
  atraso: "event",
  suspensao: "event",
  troca: "event",
  "fora de escala": "event",
  programacao: "event",
};

/** Grupos de codigos do iFlight Neo -> rotulo de exibicao. */
export const iflightNeoTagGroups: Array<{ label: string; codes: string[] }> = [
  { label: "Folga", codes: ["OFF", "DO", "DB", "DBC", "DC", "DCH", "DE", "DF", "DH", "DMO", "DOB", "DOBI", "DOM", "DOP", "DOPR", "DRC", "DS", "DU", "DW"] },
  { label: "Folga pedida", codes: ["DR"] },
  { label: "Férias", codes: ["VC"] },
  { label: "Licença", codes: ["CAF", "DSVD", "FTG", "LEP", "LFS", "LNP", "LSNA", "SAED", "SAER"] },
  { label: "Dispensa médica", codes: ["INSS", "JIS", "SICA", "SICK", "SW"] },
  { label: "Treinamento", codes: ["A319", "A320", "A32I", "A350", "ACF", "APE", "AQP", "B767", "B777", "C32F", "C350", "C767", "C777", "CAT", "CFI", "CHK", "CPER", "CRM", "CRMT", "DEA", "DNI", "DTRN", "EMG", "ENS", "EQP", "FCH", "FCI", "FCN", "FUEL", "GPS", "I320", "I350", "I763", "I777", "ICFI", "ICRM", "IFR", "ITAI", "LID", "M320", "M350", "M767", "M777", "MAR", "MCK", "MET", "NEO2", "PBN", "PID", "PRA", "PSO", "R320", "R350", "R767", "R777", "RCFI", "REG", "REXP", "RP32", "RP35", "RPB6", "RPB7", "RTAI", "S320", "SAFE", "SEC", "SEG", "SER", "TAI", "TEOP", "TRH", "TRNG", "TRTO", "TST"] },
  { label: "Treinamento online", codes: ["ONTR", "SGSO", "WEB", "WEB1", "WEB2", "WEB3", "WEB4", "WEB5"] },
  { label: "Simulador", codes: ["AVL_JJ", "CATS_JJ", "EXT_JJ", "LOFT_JJ", "PBNS_JJ", "REC_JJ", "RNP_JJ", "SIM_JJ"] },
  { label: "Administrativo", codes: ["ADM", "CEQ", "CH", "MT", "OPCT", "OPR", "OPT", "PSNA", "SFTY"] },
  { label: "Operacional", codes: ["APR", "BUS", "CDM", "LOSA", "OWC", "OWN", "REP"] },
  { label: "Deslocamento", codes: ["DCGH", "DGRU", "TEMP"] },
  { label: "Documento", codes: ["CMA", "PASS", "VUSA", "WCCF", "WCHT"] },
  { label: "Exame médico", codes: ["ME"] },
  { label: "Ausência", codes: ["FMF", "JI", "JIJ", "LCH", "NS", "NSC", "NSJ", "NSP", "NSS"] },
  { label: "Atraso", codes: ["ATZ", "ATZJ"] },
  { label: "Inativo", codes: ["PCMA"] },
  { label: "Suspensão", codes: ["SUSP"] },
  { label: "Troca", codes: ["SWAP"] },
  { label: "Fora de escala", codes: ["OUT"] },
  { label: "Reserva", codes: ["ASB1", "ASB2"] },
];

export const iflightNeoTags: Record<string, string> = iflightNeoTagGroups.reduce((acc, group) => {
  group.codes.forEach((code) => {
    acc[code] = group.label;
  });
  return acc;
}, {} as Record<string, string>);

export const iflightNeoCodes: string[] = Object.keys(iflightNeoTags).sort((a, b) => b.length - a.length);

export const iflightPreservedCodes = new Set(["ASB", "HSB", "HSBE", "DO"]);

export const JOURNEY_SPLIT_GAP_MINUTES = 6 * 60;
