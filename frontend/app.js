const state = {
  meta: {
    pilotName: "Bruno",
    updatedAt: new Date().toISOString(),
  },
  duties: [],
  visibleMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  mode: "admin",
  isShare: false,
  editingDutyId: null,
};

const els = {
  adminTab: document.querySelector("#adminTab"),
  familyTab: document.querySelector("#familyTab"),
  offDays: document.querySelector("#offDays"),
  reserveDays: document.querySelector("#reserveDays"),
  standbyDays: document.querySelector("#standbyDays"),
  inactiveDays: document.querySelector("#inactiveDays"),
  updatedAt: document.querySelector("#updatedAt"),
  pilotName: document.querySelector("#pilotName"),
  fileInput: document.querySelector("#fileInput"),
  importStatus: document.querySelector("#importStatus"),
  publishButton: document.querySelector("#publishButton"),
  portalLabel: document.querySelector("#portalLabel"),
  monthTitle: document.querySelector("#monthTitle"),
  monthLabel: document.querySelector("#monthLabel"),
  prevMonth: document.querySelector("#prevMonth"),
  nextMonth: document.querySelector("#nextMonth"),
  refreshButton: document.querySelector("#refreshButton"),
  calendar: document.querySelector("#calendar"),
  scheduleFooter: document.querySelector("#scheduleFooter"),
  syncBanner: document.querySelector("#syncBanner"),
  todayButton: document.querySelector("#todayButton"),
  pilotLogin: document.querySelector("#pilotLogin"),
  pilotLoginForm: document.querySelector("#pilotLoginForm"),
  pilotToken: document.querySelector("#pilotToken"),
  authEmail: document.querySelector("#authEmail"),
  authPassword: document.querySelector("#authPassword"),
  passwordAccessButton: document.querySelector("#passwordAccessButton"),
  passwordLoginPanel: document.querySelector("#passwordLoginPanel"),
  resetPasswordButton: document.querySelector("#resetPasswordButton"),
  createAccountButton: document.querySelector("#createAccountButton"),
  googleLoginButton: document.querySelector("#googleLoginButton"),
  loginError: document.querySelector("#loginError"),
  logoutButton: document.querySelector("#logoutButton"),
  profileMenu: document.querySelector("#profileMenu"),
  profileButton: document.querySelector("#profileButton"),
  profilePhoto: document.querySelector("#profilePhoto"),
  profileInitial: document.querySelector("#profileInitial"),
  profilePanel: document.querySelector("#profilePanel"),
  profileName: document.querySelector("#profileName"),
  profileEmail: document.querySelector("#profileEmail"),
  profileLogoutButton: document.querySelector("#profileLogoutButton"),
  familyLogoutButton: document.querySelector("#familyLogoutButton"),
  familyAccessEmail: document.querySelector("#familyAccessEmail"),
  grantFamilyButton: document.querySelector("#grantFamilyButton"),
  familyAccessList: document.querySelector("#familyAccessList"),
  loadingOverlay: document.querySelector("#loadingOverlay"),
  loadingMessage: document.querySelector("#loadingMessage"),
  updateAppButton: document.querySelector("#updateAppButton"),
  familyCreatedModal: document.querySelector("#familyCreatedModal"),
  familyCreatedMessage: document.querySelector("#familyCreatedMessage"),
  copyFamilyCreatedMessage: document.querySelector("#copyFamilyCreatedMessage"),
  closeFamilyCreatedModal: document.querySelector("#closeFamilyCreatedModal"),
  nowCard: document.querySelector("#nowCard"),
  nowStatus: document.querySelector("#nowStatus"),
  nowDetail: document.querySelector("#nowDetail"),
  nowUpdated: document.querySelector("#nowUpdated"),
  nowFresh: document.querySelector("#nowFresh"),
  dutyEditor: document.querySelector("#dutyEditor"),
  dutyEditorList: document.querySelector("#dutyEditorList"),
  addDutyButton: document.querySelector("#addDutyButton"),
  dutyModal: document.querySelector("#dutyModal"),
  dutyForm: document.querySelector("#dutyForm"),
  dutyModalTitle: document.querySelector("#dutyModalTitle"),
  dutyField: {
    date: document.querySelector("#dutyDate"),
    type: document.querySelector("#dutyType"),
    from: document.querySelector("#dutyFrom"),
    to: document.querySelector("#dutyTo"),
    flight: document.querySelector("#dutyFlight"),
    start: document.querySelector("#dutyStart"),
    end: document.querySelector("#dutyEnd"),
    reportTime: document.querySelector("#dutyReport"),
    notes: document.querySelector("#dutyNotes"),
  },
  dutyFormError: document.querySelector("#dutyFormError"),
  deleteDutyButton: document.querySelector("#deleteDutyButton"),
  cancelDutyButton: document.querySelector("#cancelDutyButton"),
};

const STORAGE_KEY = "pilot-family-schedule-v1";
const PUBLISHED_ROSTER_KEY = "pilot-family-published-v1";
const LAST_SEEN_KEY = "pilot-family-last-seen-v1";
const PILOT_TOKEN_KEY = "pilot-roster-token";
const PILOT_SESSION_KEY = "pilot-roster-session";
const LOCAL_PILOT_TOKEN = "test-token";
const FIREBASE_CONFIG = window.APP_CONFIG?.FIREBASE || {};
const FUNCTIONS_REGION = window.APP_CONFIG?.FUNCTIONS_REGION || "us-central1";
const syncState = {
  mode: "idle",
  source: "",
  message: "",
};
const loadingState = {
  depth: 0,
  message: "Carregando...",
};
let hasAnchoredToday = false;
let todayVisibilityObserver = null;
let hasUnpublishedChanges = false;
let pendingServiceWorkerRegistration = null;
const firebaseState = {
  app: null,
  auth: null,
  db: null,
  functions: null,
  user: null,
  profile: null,
  pilotProfile: null,
  targetPilotId: "",
  familyAccess: [],
};
const monthNames = {
  jan: 1,
  janeiro: 1,
  feb: 2,
  fev: 2,
  fevereiro: 2,
  mar: 3,
  marco: 3,
  março: 3,
  apr: 4,
  abr: 4,
  abril: 4,
  may: 5,
  mai: 5,
  maio: 5,
  jun: 6,
  junho: 6,
  jul: 7,
  julho: 7,
  aug: 8,
  ago: 8,
  agosto: 8,
  sep: 9,
  set: 9,
  setembro: 9,
  oct: 10,
  out: 10,
  outubro: 10,
  nov: 11,
  novembro: 11,
  dec: 12,
  dez: 12,
  dezembro: 12,
};
const typeClass = {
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
const iflightNeoTagGroups = [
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
const iflightNeoTags = iflightNeoTagGroups.reduce((acc, group) => {
  group.codes.forEach((code) => {
    acc[code] = group.label;
  });
  return acc;
}, {});
const iflightNeoCodes = Object.keys(iflightNeoTags).sort((a, b) => b.length - a.length);
const iflightPreservedCodes = new Set(["ASB", "HSB", "HSBE", "DO"]);
const JOURNEY_SPLIT_GAP_MINUTES = 6 * 60;

function firebaseConfigReady() {
  return Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && window.firebase);
}

function firebaseEnabled() {
  return Boolean(firebaseState.app);
}

function initFirebase() {
  if (!firebaseConfigReady()) {
    configureLegacyAuthUi();
    return false;
  }
  firebaseState.app = window.firebase.apps.length
    ? window.firebase.app()
    : window.firebase.initializeApp(FIREBASE_CONFIG);
  firebaseState.auth = window.firebase.auth();
  return true;
}

async function ensureFirebaseServices() {
  if (firebaseState.db && firebaseState.functions) return true;
  await window.firebase.loadData();
  firebaseState.db = window.firebase.firestore();
  firebaseState.functions = window.firebase.app().functions(FUNCTIONS_REGION);
  enableFirestoreOffline();
  return true;
}

function enableFirestoreOffline() {
  // Cache offline-first do Firestore: mantem a ultima escala sincronizada disponivel
  // sem rede e reenvia escritas pendentes do piloto ao reconectar.
  try {
    firebaseState.db
      .enablePersistence({ synchronizeTabs: true })
      .catch((error) => {
        // failed-precondition (varias abas) ou unimplemented (navegador sem suporte) sao esperados.
        if (error?.code !== "failed-precondition" && error?.code !== "unimplemented") {
          console.error(error);
        }
      });
  } catch (error) {
    console.error(error);
  }
}

function configureLegacyAuthUi() {
  const emailLabel = els.authEmail?.closest("label");
  const passwordLabel = els.authPassword?.closest("label");
  if (emailLabel) emailLabel.hidden = true;
  if (passwordLabel?.firstChild) passwordLabel.firstChild.textContent = "Token do piloto";
  if (els.authPassword) {
    els.authPassword.placeholder = "Digite seu token";
    els.authPassword.autocomplete = "current-password";
  }
  if (els.createAccountButton) els.createAccountButton.hidden = true;
  if (els.googleLoginButton) els.googleLoginButton.hidden = true;
  if (els.passwordAccessButton) els.passwordAccessButton.hidden = true;
  if (els.resetPasswordButton) els.resetPasswordButton.hidden = true;
  if (els.passwordLoginPanel) els.passwordLoginPanel.hidden = false;
}

function currentAuthRole() {
  return isPilotPath() ? "pilot" : "family";
}

function currentUserName(user) {
  return user?.displayName || user?.email?.split("@")[0] || "Usuário";
}

function firebaseErrorMessage(error) {
  const code = error?.code || "";
  if (code.includes("auth/invalid-credential") || code.includes("auth/wrong-password")) return "Email ou senha invalidos.";
  if (code.includes("auth/user-not-found")) return "Usuario nao encontrado.";
  if (code.includes("auth/email-already-in-use")) return "Este email ja tem uma conta.";
  if (code.includes("auth/weak-password")) return "Use uma senha com pelo menos 6 caracteres.";
  if (code.includes("auth/invalid-email")) return "Email invalido.";
  if (code.includes("auth/operation-not-allowed")) return "Ative o provedor Google no Firebase Authentication.";
  if (code.includes("auth/account-exists-with-different-credential")) return "Este email ja usa outro método de login.";
  if (code.includes("permission-denied")) return "Voce nao tem permissao para acessar estes dados.";
  return error?.message || "Nao foi possivel concluir a acao.";
}

function setLoginMessage(message, tone = "error") {
  if (!els.loginError) return;
  els.loginError.textContent = message;
  els.loginError.className = `import-status visible ${tone}`;
}

function clearLoginMessage() {
  if (!els.loginError) return;
  els.loginError.textContent = "";
  els.loginError.className = "import-status error";
}

function normalizeText(value) {
  return String(value || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function typeToClass(type) {
  return typeClass[normalizeText(type)] || "flight";
}

function isBaseOnlyType(type) {
  return ["reserve", "standby", "off"].includes(typeToClass(type));
}

function dutyPlaceLabel(duty, separator = "-") {
  if (isBaseOnlyType(duty.type)) return duty.from || duty.to || duty.type;
  if (duty.from && duty.to) return `${duty.from}${separator}${duty.to}`;
  return duty.flight || duty.from || duty.to || duty.type;
}

function flightRadarUrl(flight) {
  const slug = normalizeText(flight).replace(/[^a-z0-9]/g, "");
  return slug ? `https://www.flightradar24.com/data/flights/${slug}` : "";
}

function flightLink(duty) {
  if (typeToClass(duty.type) !== "flight" || !duty.flight) return "";
  const url = flightRadarUrl(duty.flight);
  if (!url) return "";
  const label = escapeHtml(duty.flight.toUpperCase());
  return `<a class="flight-link" href="${url}" target="_blank" rel="noopener noreferrer" title="Abrir ${label} no FlightRadar24">${label}</a>`;
}

function flightRouteLabel(duty) {
  if (duty.from && duty.to) return `${escapeHtml(duty.from)} <span class="route-arrow">&rarr;</span> ${escapeHtml(duty.to)}`;
  return escapeHtml(dutyPlaceLabel(duty));
}

function isNextDayTime(start, end) {
  const startMinutes = minutesFromTime(start);
  const endMinutes = minutesFromTime(end);
  return startMinutes !== null && endMinutes !== null && endMinutes < startMinutes;
}

function elapsedMinutesBetween(start, end) {
  const startMinutes = minutesFromTime(start);
  const endMinutes = minutesFromTime(end);
  if (startMinutes === null || endMinutes === null) return null;
  return endMinutes >= startMinutes ? endMinutes - startMinutes : (24 * 60) - startMinutes + endMinutes;
}

function formatTimeWithDayShift(time, referenceTime) {
  if (!time) return "";
  return isNextDayTime(referenceTime, time) ? `${time} (+1)` : time;
}

function formatDutyTimeRange(duty) {
  if (!duty.start && !duty.end) return "";
  if (!duty.start) return formatTimeWithDayShift(duty.end, duty.start);
  if (!duty.end) return duty.start;
  return `${duty.start}-${formatTimeWithDayShift(duty.end, duty.start)}`;
}

function badgeLabel(duty) {
  if (typeToClass(duty.type) === "standby" && /\bHSBE(?:-\d+)?\b/i.test(`${duty.flight || ""} ${duty.notes || ""}`)) {
    return "Sobreaviso (extra)";
  }
  return duty.type;
}

function renderActivityBlock(duty, dutyClass, time) {
  const base = duty.from || duty.to || "";
  const timeLine = time ? `<div class="activity-duty-time">${escapeHtml(time)}</div>` : "";
  const baseLine = base ? `<div class="activity-duty-base">${escapeHtml(base)}</div>` : "";
  return `
    <div class="mini-duty ${dutyClass} activity-duty">
      ${baseLine}
      ${timeLine}
    </div>
  `;
}

function renderDutyLine(duty) {
  const dutyClass = typeToClass(duty.type);
  const time = formatDutyTimeRange(duty);
  if (dutyClass === "flight") {
    const flightNumber = flightLink(duty) || `<span class="flight-code">${escapeHtml(duty.flight || "Voo")}</span>`;
    const timeLine = time ? `<div class="flight-duty-time">${escapeHtml(time)}</div>` : "";
    return `
      <div class="mini-duty flight flight-duty">
        <div class="flight-duty-number">${flightNumber}</div>
        <div class="flight-duty-route">${flightRouteLabel(duty)}</div>
        ${timeLine}
      </div>
    `;
  }
  if (["reserve", "standby", "off", "training", "event"].includes(dutyClass)) {
    return renderActivityBlock(duty, dutyClass, time);
  }
  return `<div class="mini-duty ${dutyClass}">${escapeHtml(time)} ${escapeHtml(dutyPlaceLabel(duty))}</div>`;
}

function displayOrderKeyForDuty(duty, index, duties) {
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

  return anchorIndex >= 0 ? anchorIndex + 0.1 + (dutyStart / (24 * 60 * 100)) : index;
}

function orderDutiesForJourneyDisplay(dayDuties) {
  return dayDuties
    .map((duty, index) => ({ duty, order: displayOrderKeyForDuty(duty, index, dayDuties), index }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ duty }) => duty);
}

function splitDayDutiesIntoJourneyBlocks(dayDuties) {
  const blocks = [];
  let currentFlightBlock = null;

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

function shouldStartNewJourney(currentFlightBlock, duty) {
  if (!duty.reportTime) return false;
  const previousDuty = currentFlightBlock?.duties.at(-1);
  if (!previousDuty) return true;
  const previousEnd = previousDuty.dutyEnd || previousDuty.end;
  if (!previousEnd) return false;
  const nextStart = duty.reportTime || duty.start;
  const gap = elapsedMinutesBetween(previousEnd, nextStart);
  return gap === null || gap >= JOURNEY_SPLIT_GAP_MINUTES;
}

function formatJourneyDutyEnd(duties) {
  const dutyEndDuty = [...duties].reverse().find((duty) => duty.dutyEnd || duty.end);
  if (!dutyEndDuty) return "";
  const dutyEnd = dutyEndDuty.dutyEnd || dutyEndDuty.end;
  const reference = duties[0]?.start || dutyEndDuty.start || "";
  return formatTimeWithDayShift(dutyEnd, reference);
}

function renderJourneyBlock(block, index = 0, total = 1) {
  if (block.type !== "flight") return block.duties.map(renderDutyLine).join("");

  const heading = total > 1 ? `<div class="journey-heading">Jornada ${index + 1}</div>` : "";
  const reportDuty = block.duties.find((duty) => duty.reportTime);
  const report = reportDuty ? `<div class="mini-report journey-report">Apresentação: ${escapeHtml(reportDuty.reportTime)}</div>` : "";
  const dutyEnd = formatJourneyDutyEnd(block.duties);
  const dutyEndLine = dutyEnd ? `<div class="mini-report journey-end">Fim da jornada: ${escapeHtml(dutyEnd)}</div>` : "";
  return `
    <div class="journey-block">
      ${heading}
      ${report}
      ${block.duties.map(renderDutyLine).join("")}
      ${dutyEndLine}
    </div>
  `;
}

function inferReportTime(input) {
  if (input.reportTime || input.apresentacao || input.report) return input.reportTime || input.apresentacao || input.report;
  const typeClassName = typeToClass(input.type || input.tipo || "Voo");
  if (typeClassName === "off") return "";

  const notes = String(input.notes || input.observacoes || input.obs || "");
  const times = [...notes.matchAll(/\b(?:[01]?\d|2[0-3])(?::|h)[0-5]\d\b/g)]
    .map((match) => normalizeTime(match[0].replace("h", ":")))
    .filter(Boolean);
  if (!times.length) return "";

  const start = normalizeTime(input.start || input.inicio || "");
  if (typeClassName === "flight") return times[0] && times[0] !== start ? times[0] : "";
  if (["reserve", "standby"].includes(typeClassName)) return times[0] || "";
  return "";
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

function formatMonth(date) {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(date);
}

function formatDate(dateString, options = { day: "2-digit", month: "short", weekday: "short" }) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", options).format(new Date(year, month - 1, day));
}

function formatWeekdayName(date) {
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" })
    .format(date)
    .toLocaleLowerCase("pt-BR");
  return weekday.charAt(0).toLocaleUpperCase("pt-BR") + weekday.slice(1);
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function todayKey() {
  return dateKey(new Date());
}

function parseCSV(text) {
  const rows = [];
  let cell = "";
  let row = [];
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function isRealCalendarDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function parseDate(value) {
  const raw = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return isRealCalendarDate(raw) ? raw : "";
  const match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (!match) return "";
  const day = match[1].padStart(2, "0");
  const month = match[2].padStart(2, "0");
  const year = match[3].length === 2 ? `20${match[3]}` : match[3];
  const isoDate = `${year}-${month}-${day}`;
  return isRealCalendarDate(isoDate) ? isoDate : "";
}

function parseFlexibleDate(value, fallbackYear) {
  const raw = String(value || "").trim();
  const compactRosterDate = raw.match(/^(\d{1,2})-([A-Za-zçÇ]{3,9})-(\d{2,4})/);
  if (compactRosterDate) {
    const month = monthNames[normalizeText(compactRosterDate[2])];
    const year = compactRosterDate[3].length === 2 ? `20${compactRosterDate[3]}` : compactRosterDate[3];
    if (month) return `${year}-${String(month).padStart(2, "0")}-${compactRosterDate[1].padStart(2, "0")}`;
  }

  const rosterDate = raw.match(/\b(\d{1,2})[-\s]([A-Za-zçÇ]{3,9})[-\s](\d{2,4})\b/);
  if (rosterDate) {
    const month = monthNames[normalizeText(rosterDate[2])];
    const year = rosterDate[3].length === 2 ? `20${rosterDate[3]}` : rosterDate[3];
    if (month) return `${year}-${String(month).padStart(2, "0")}-${rosterDate[1].padStart(2, "0")}`;
  }

  const numeric = raw.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (numeric) {
    const day = numeric[1].padStart(2, "0");
    const month = numeric[2].padStart(2, "0");
    const year = numeric[3]
      ? (numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3])
      : String(fallbackYear);
    return `${year}-${month}-${day}`;
  }

  const named = normalizeText(raw).match(/\b(\d{1,2})\s*([a-zç]{3,9})\b/);
  if (named && monthNames[named[2]]) {
    return `${fallbackYear}-${String(monthNames[named[2]]).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
  }
  return "";
}

function normalizeTime(value) {
  const raw = String(value || "").trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})$/) || raw.match(/^(\d{2})(\d{2})$/);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return "";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function minutesFromTime(value) {
  const normalized = normalizeTime(value);
  if (!normalized) return null;
  const [hours, minutes] = normalized.split(":").map(Number);
  return (hours * 60) + minutes;
}

function findNextDutyEnd(timeMatches, departure, arrival) {
  const departureIndex = timeMatches.indexOf(departure);
  const arrivalIndex = timeMatches.indexOf(arrival, Math.max(departureIndex + 1, 0));
  const candidate = timeMatches[arrivalIndex + 1];
  if (!candidate) return "";

  const departureMinutes = minutesFromTime(departure);
  const arrivalMinutes = minutesFromTime(arrival);
  const candidateMinutes = minutesFromTime(candidate);
  if (departureMinutes === null || arrivalMinutes === null || candidateMinutes === null) return "";

  const overnight = arrivalMinutes < departureMinutes;
  if (overnight) return candidateMinutes >= arrivalMinutes ? candidate : "";
  return candidateMinutes >= arrivalMinutes ? candidate : "";
}

function findActivityEnd(timeMatches) {
  if (!timeMatches.length) return "";
  if (timeMatches.length >= 5) return timeMatches[timeMatches.length - 3];
  if (timeMatches.length >= 2) return timeMatches[1];
  return timeMatches[timeMatches.length - 1];
}

function compactRosterBody(line) {
  return String(line || "")
    .replace(/^\d{1,2}-[A-Za-zçÇ]{3,9}-\d{2,4}/, "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

function parseCompactFlightLine(line, date, timeMatches) {
  const body = compactRosterBody(line);
  const compactFlight = body.match(/^(?:(\d{1,2}:\d{2}))?([A-Z]{2}\d{3,5})(?:FDT|FO|CA|CAPT|SEN)(?:OP|DH|PS)?([A-Z]{3})(\d{1,2}:\d{2})([A-Z]{3})(\d{1,2}:\d{2})/);
  if (!compactFlight) return null;

  return normalizeDuty({
    date,
    reportTime: compactFlight[1] || "",
    start: compactFlight[4],
    end: compactFlight[6],
    dutyEnd: findNextDutyEnd(timeMatches, compactFlight[4], compactFlight[6]),
    type: "Voo",
    from: compactFlight[3],
    to: compactFlight[5],
    flight: compactFlight[2],
    notes: line,
  });
}

function compactActivityBase(line) {
  const body = compactRosterBody(line);
  const activity = body.match(/(?:ASB|HSBE?|DO)(?:-\d+)?(?:\/\d{6}\/[A-Z0-9-]+)?(?:-?P)?(?:FDT|FO|CA|CAPT|SEN)?(?:OP|DH|PS)?(?:(?:\d{1,2}:\d{2}))*([A-Z]{3})/);
  return activity ? activity[1] : "";
}

function compactActivityCode(line) {
  const body = compactRosterBody(line);
  const activity = body.match(/^(?:\d{1,2}:\d{2})?(ASB|HSBE?|DO)(?=-|\d|FDT|FO|CA|CAPT|SEN|[A-Z]{3}|$)/);
  return activity ? activity[1] : "";
}

function iflightNeoEventCode(line) {
  const body = compactRosterBody(line)
    .replace(/^(?:DOM|SEG|TER|QUA|QUI|SEX|SAB|SUN|MON|TUE|WED|THU|FRI|SAT)/, "")
    .replace(/^(?:(?:[01]?\d|2[0-3]):[0-5]\d)+/, "");
  for (const code of iflightNeoCodes) {
    if (iflightPreservedCodes.has(code)) continue;
    if (!body.startsWith(code)) continue;
    const rest = body.slice(code.length);
    if (!rest) return code;
    if (/^[-/]/.test(rest)) return code;
    if (/^(?:FDT|FO|CA|CAPT|SEN|OP|DH|PS)/.test(rest)) return code;
    if (/^(?:[01]?\d|2[0-3]):[0-5]\d/.test(rest)) return code;
    if (/^[A-Z]{3}(?=$|(?:[01]?\d|2[0-3]):[0-5]\d|FDT|FO|CA|CAPT|SEN|OP|DH|PS)/.test(rest)) return code;
  }
  return "";
}

function isIflightNeoCode(code) {
  return Boolean(iflightNeoTags[code]);
}

function inferType(line, hasRouteOrFlight, neoCode = "") {
  const compactCode = compactActivityCode(line);
  if (compactCode === "ASB") return "Reserva";
  if (compactCode === "HSB" || compactCode === "HSBE") return "Sobreaviso";
  if (compactCode === "DO") return "Folga";
  if (neoCode && iflightNeoTags[neoCode]) return iflightNeoTags[neoCode];

  const normalized = normalizeText(line);
  if (/(^|[^a-z])(folga|day off|off|do)(?=[^a-z]|\d|$)/.test(normalized)) return "Folga";
  if (/(^|[^a-z])(sobreaviso|standby|hsb|hsbe)(?=[^a-z]|\d|$)/.test(normalized)) return "Sobreaviso";
  if (/(^|[^a-z])(reserva|sb|asb)(?=[^a-z]|\d|$)/.test(normalized)) return "Reserva";
  if (/\b(treinamento|simulador|simulator|curso|ground school|reciclagem)\b/.test(normalized)) return "Treinamento";
  if (/\b(posicionamento|deadhead|dh|deslocamento)\b/.test(normalized)) return "Voo";
  return hasRouteOrFlight ? "Voo" : "Programação";
}

function inferStoredDutyType(input) {
  const rawType = input.type || input.tipo || "";
  const candidates = [
    input.notes || input.observacoes || input.obs || "",
    input.flight || input.voo || "",
    rawType,
  ].filter(Boolean);
  const neoCode = candidates.map(iflightNeoEventCode).find(Boolean);
  if (neoCode && iflightNeoTags[neoCode]) return iflightNeoTags[neoCode];
  return rawType || "Voo";
}

function extractScheduleYear(text) {
  const yearMatch = String(text).match(/\b(20\d{2})\b/);
  return yearMatch ? Number(yearMatch[1]) : state.visibleMonth.getFullYear();
}

function parsePlainScheduleText(text) {
  const fallbackYear = extractScheduleYear(text);
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 3);
  const duties = [];
  let activeDate = "";

  for (const line of lines) {
    const lineDate = parseFlexibleDate(line, fallbackYear);
    const date = lineDate || activeDate;
    if (!date) continue;
    if (lineDate) activeDate = date;

    const normalized = normalizeText(line);
    if (/^(data|date|pagina|page|emitido|impresso|trip|escala|roster report)\b/.test(normalized)) continue;
    if (/\/\d{6}\//.test(line) && !/\b(?:[01]?\d|2[0-3])(?::|h)[0-5]\d\b/.test(line)) continue;

    const timeMatches = [...line.matchAll(/(?:[01]?\d|2[0-3])(?::|h)[0-5]\d/g)]
      .map((match) => normalizeTime(match[0].replace("h", ":")))
      .filter(Boolean);
    const compactFlightDuty = parseCompactFlightLine(line, date, timeMatches);
    if (compactFlightDuty) {
      duties.push(compactFlightDuty);
      continue;
    }
    const neoCode = iflightNeoEventCode(line);

    const rosterFlight = line.toUpperCase().match(/\b([A-Z]{2}\s?\d{3,5})\s+(?:(?:FDT|FO|CA|CAPT|SEN)\s+)?(?:(?:OP|DH)\s+)?([A-Z]{3})\s+((?:[01]?\d|2[0-3]):[0-5]\d)\s+([A-Z]{3})\s+((?:[01]?\d|2[0-3]):[0-5]\d)\b/);
    if (rosterFlight) {
      const dutyEnd = findNextDutyEnd(timeMatches, rosterFlight[3], rosterFlight[5]);
      const reportTime = timeMatches[0] && timeMatches[0] !== rosterFlight[3] ? timeMatches[0] : "";
      duties.push(normalizeDuty({
        date,
        reportTime,
        start: rosterFlight[3],
        end: rosterFlight[5],
        dutyEnd,
        type: "Voo",
        from: rosterFlight[2],
        to: rosterFlight[4],
        flight: rosterFlight[1].replace(/\s+/, ""),
        notes: line,
      }));
      continue;
    }

    const airportMatches = [...line.toUpperCase().matchAll(/\b[A-Z]{3}\b/g)]
      .map((match) => match[0])
      .filter((code) => !["PDF", "UTC", "DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB", "JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ", "ASB", "HSB"].includes(code))
      .filter((code) => !isIflightNeoCode(code));
    if (!airportMatches.length) {
      const base = compactActivityBase(line);
      if (base) airportMatches.push(base);
    }
    const flightMatch = line.toUpperCase().match(/\b[A-Z]{2}\s?\d{3,5}\b/);
    const activityCode = compactActivityCode(line);
    const hasKeyword = /(^|[^A-Z])(voo|flight|folga|reserva|standby|treinamento|simulador|curso|posicionamento|deadhead|pernoite|DO|ASB|HSB|HSBE)(?=[^A-Z]|\d|$)/i.test(line) || Boolean(activityCode) || Boolean(neoCode);
    const hasRouteOrFlight = airportMatches.length >= 2 || Boolean(flightMatch);
    // Atividades sem horario (ex.: "DO GRU" = folga o dia todo, ou codigo Neo de folga/ferias)
    // ainda sao itens validos: mantemos desde que tenham base/aeroporto reconhecido.
    const keepTimelessActivity = (Boolean(activityCode) || Boolean(neoCode)) && airportMatches.length > 0;

    if (!lineDate && !hasKeyword && !hasRouteOrFlight) continue;
    if (!timeMatches.length && !hasRouteOrFlight && !neoCode && !keepTimelessActivity) continue;
    if (!hasKeyword && !hasRouteOrFlight && timeMatches.length < 2 && !keepTimelessActivity) continue;

    const type = inferType(line, hasRouteOrFlight, neoCode);
    const timedActivity = ["Reserva", "Sobreaviso", "Folga"].includes(type);
    const hasReport = ["Reserva", "Sobreaviso"].includes(type);
    const activityEnd = timedActivity ? findActivityEnd(timeMatches) : "";
    duties.push(normalizeDuty({
      date,
      reportTime: hasReport ? (timeMatches[0] || "") : "",
      start: timeMatches[0] || "",
      end: activityEnd || timeMatches[1] || "",
      dutyEnd: activityEnd,
      type,
      from: airportMatches[0] || "",
      to: airportMatches[1] || "",
      flight: flightMatch ? flightMatch[0].replace(/\s+/, "") : "",
      hotel: /\b(hotel|pernoite|layover)\b/i.test(line) ? line.replace(/^.*?\b(hotel|pernoite|layover)\b[:\s-]*/i, "").slice(0, 80) : "",
      notes: line,
    }));
  }

  const seen = new Set();
  return duties.filter((duty) => {
    if (!duty) return false;
    const key = [duty.date, duty.start, duty.end, duty.type, duty.from, duty.to, duty.flight].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function parseScheduleText(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed.map(normalizeDuty).filter(Boolean);
    if (Array.isArray(parsed.duties)) return parsed.duties.map(normalizeDuty).filter(Boolean);
  } catch {
    // CSV fallback below.
  }

  const rows = parseCSV(trimmed);
  if (!rows.length) return [];

  const first = rows[0].map(normalizeText);
  const hasHeader = first.some((header) => ["data", "date", "inicio", "start", "tipo", "type"].includes(header));
  const headers = hasHeader ? first : ["data", "inicio", "fim", "tipo", "origem", "destino", "voo", "hotel", "observacoes"];
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const csvDuties = dataRows.map((row) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = row[index] || "";
    });
    return normalizeDuty({
      date: record.data || record.date,
      start: record.inicio || record.start,
      reportTime: record.apresentacao || record.report || record.reporttime,
      end: record.fim || record.end,
      dutyEnd: record.fim_jornada || record.fimjornada || record.dutyend || record.debrief,
      type: record.tipo || record.type || "Voo",
      from: record.origem || record.from,
      to: record.destino || record.to,
      flight: record.voo || record.flight,
      hotel: record.hotel,
      notes: record.observacoes || record.notes || record.obs,
    });
  }).filter(Boolean);
  return csvDuties.length ? csvDuties : parsePlainScheduleText(trimmed);
}

function normalizeDuty(input) {
  const date = parseDate(input.date || input.data);
  if (!date) return null;
  const type = inferStoredDutyType(input);
  return {
    id: input.id || crypto.randomUUID(),
    date,
    reportTime: inferReportTime(input),
    start: input.start || input.inicio || "",
    end: input.end || input.fim || "",
    dutyEnd: input.dutyEnd || input.fimJornada || input.fim_jornada || input.debrief || "",
    type,
    from: String(input.from || input.origem || "").trim().toUpperCase(),
    to: String(input.to || input.destino || "").trim().toUpperCase(),
    flight: String(input.flight || input.voo || "").trim(),
    hotel: String(input.hotel || "").trim(),
    notes: String(input.notes || input.observacoes || input.obs || "").trim(),
  };
}

function sortDuties() {
  state.duties.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
}

function setSyncState(mode, message = "", source = "") {
  syncState.mode = mode;
  syncState.message = message;
  syncState.source = source;
}

function showLoading(message = "Carregando...") {
  loadingState.depth += 1;
  loadingState.message = message;
  if (els.loadingMessage) els.loadingMessage.textContent = message;
  if (els.loadingOverlay) els.loadingOverlay.hidden = false;
  document.body?.setAttribute?.("aria-busy", "true");
}

function hideLoading() {
  loadingState.depth = Math.max(0, loadingState.depth - 1);
  if (loadingState.depth === 0 && els.loadingOverlay) {
    els.loadingOverlay.hidden = true;
    document.body?.setAttribute?.("aria-busy", "false");
  }
}

async function withLoading(message, task) {
  showLoading(message);
  try {
    return await task();
  } finally {
    hideLoading();
  }
}

function dutyMonths(duties) {
  return new Set(duties.map((duty) => duty.date?.slice(0, 7)).filter(Boolean));
}

function replaceDutiesForMonths(nextDuties) {
  const months = dutyMonths(nextDuties);
  state.duties = state.duties
    .filter((duty) => !months.has(duty.date.slice(0, 7)))
    .concat(nextDuties);
  sortDuties();
}

function applyRosterPayload(payload, source = "", options = {}) {
  const { replaceAll = true, updateVisibleMonth = true } = options;
  state.meta = { ...state.meta, ...(payload.meta || {}) };
  const payloadDuties = Array.isArray(payload.duties) ? payload.duties.map(normalizeDuty).filter(Boolean) : [];
  if (replaceAll) {
    state.duties = payloadDuties;
    sortDuties();
  } else {
    replaceDutiesForMonths(payloadDuties);
  }
  if (updateVisibleMonth && payloadDuties[0]) {
    const [year, month] = payloadDuties[0].date.split("-").map(Number);
    state.visibleMonth = new Date(year, month - 1, 1);
  }
  if (source) syncState.source = source;
}

function savePublishedRosterCache(payload, month = monthKey(state.visibleMonth)) {
  try {
    localStorage.setItem(publishedRosterCacheKey(month), JSON.stringify(payload));
  } catch (error) {
    console.error(error);
  }
}

function loadPublishedRosterCache(month = monthKey(state.visibleMonth)) {
  const stored = localStorage.getItem(publishedRosterCacheKey(month));
  if (!stored) return false;
  try {
    const payload = JSON.parse(stored);
    applyRosterPayload(payload, "cache", { replaceAll: false, updateVisibleMonth: false });
    return true;
  } catch {
    localStorage.removeItem(publishedRosterCacheKey(month));
    return false;
  }
}

function publishedRosterCacheKey(month = monthKey(state.visibleMonth)) {
  return firebaseState.targetPilotId
    ? `${PUBLISHED_ROSTER_KEY}-${firebaseState.targetPilotId}-${month}`
    : `${PUBLISHED_ROSTER_KEY}-${month}`;
}

function saveLocal() {
  if (state.mode === "family") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta: state.meta, duties: state.duties }));
  } catch (error) {
    console.error(error);
  }
}

function loadLocal() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return;
  try {
    const parsed = JSON.parse(stored);
    state.meta = { ...state.meta, ...parsed.meta };
    state.duties = Array.isArray(parsed.duties) ? parsed.duties.map(normalizeDuty).filter(Boolean) : [];
    sortDuties();
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function encodeSharePayload() {
  const payload = {
    meta: {
      pilotName: state.meta.pilotName,
      updatedAt: new Date().toISOString(),
    },
    duties: state.duties,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeSharePayload(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function readShareFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const share = params.get("share");
  if (!share) return false;
  try {
    const payload = decodeSharePayload(share);
    state.meta = { ...state.meta, ...payload.meta };
    state.duties = Array.isArray(payload.duties) ? payload.duties.map(normalizeDuty).filter(Boolean) : [];
    state.mode = "family";
    state.isShare = true;
    if (state.duties[0]) {
      const [year, month] = state.duties[0].date.split("-").map(Number);
      state.visibleMonth = new Date(year, month - 1, 1);
    }
    sortDuties();
    return true;
  } catch {
    return false;
  }
}

function isPilotPath() {
  return window.location.pathname.replace(/\/+$/, "") === "/piloto";
}

function isLocalHost() {
  return window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
}

function hasPilotAccess() {
  if (firebaseEnabled()) return Boolean(firebaseState.user && firebaseState.profile?.role === "pilot");
  const saved = localStorage.getItem(PILOT_TOKEN_KEY) || "";
  const activeSession = sessionStorage.getItem(PILOT_SESSION_KEY) === "active";
  if (!activeSession) return false;
  if (isLocalHost()) return saved === LOCAL_PILOT_TOKEN;
  return Boolean(saved);
}

function setPilotLocked(locked) {
  document.body.classList.toggle("pilot-locked", locked);
  if (els.pilotLogin) els.pilotLogin.hidden = !locked;
  if (locked) setProfileMenuUser(null);
  if (locked) {
    clearLoginMessage();
    requestAnimationFrame(() => (els.authEmail || els.pilotToken)?.focus());
  }
}

function userInitial(user) {
  const name = currentUserName(user);
  return String(name || "?").trim().charAt(0).toUpperCase() || "?";
}

function closeProfilePanel() {
  if (els.profilePanel) els.profilePanel.hidden = true;
  if (els.profileButton) els.profileButton.setAttribute("aria-expanded", "false");
}

function toggleProfilePanel() {
  if (!els.profilePanel || !els.profileButton) return;
  const nextHidden = !els.profilePanel.hidden;
  els.profilePanel.hidden = nextHidden;
  els.profileButton.setAttribute("aria-expanded", nextHidden ? "false" : "true");
}

function setProfileMenuUser(user) {
  const active = Boolean(user);
  document.body.classList.toggle("logged-in", active);
  if (els.profileMenu) els.profileMenu.hidden = !active;
  if (!active) {
    closeProfilePanel();
    return;
  }

  const name = currentUserName(user);
  const email = user.email || "";
  if (els.profileName) els.profileName.textContent = name;
  if (els.profileEmail) els.profileEmail.textContent = email;
  if (els.profileInitial) els.profileInitial.textContent = userInitial(user);
  if (els.profilePhoto) {
    if (user.photoURL) {
      els.profilePhoto.src = user.photoURL;
      els.profilePhoto.hidden = false;
      if (els.profileInitial) els.profileInitial.hidden = true;
    } else {
      els.profilePhoto.removeAttribute("src");
      els.profilePhoto.hidden = true;
      if (els.profileInitial) els.profileInitial.hidden = false;
    }
  }
}

async function validatePilotToken(token) {
  if (firebaseEnabled()) return Boolean(firebaseState.user && firebaseState.profile?.role === "pilot");
  const normalized = String(token || "").trim();
  if (!normalized) return false;
  if (isLocalHost()) return normalized === LOCAL_PILOT_TOKEN;
  throw new Error("Firebase nao esta configurado neste ambiente.");
}

async function unlockPilot(token) {
  if (firebaseEnabled()) return Boolean(firebaseState.user);
  const normalized = String(token || "").trim();
  if (!normalized) {
    if (els.loginError) {
      els.loginError.textContent = "Informe o token do piloto.";
      els.loginError.classList.add("visible");
    }
    return false;
  }

  let valid = false;
  try {
    valid = await validatePilotToken(normalized);
  } catch (error) {
    if (els.loginError) {
      els.loginError.textContent = error.message || "Nao foi possivel validar o token agora.";
      els.loginError.classList.add("visible");
    }
    return false;
  }

  if (!valid) {
    if (els.loginError) {
      els.loginError.textContent = "Token invalido.";
      els.loginError.classList.add("visible");
    }
    return false;
  }

  localStorage.setItem(PILOT_TOKEN_KEY, normalized);
  sessionStorage.setItem(PILOT_SESSION_KEY, "active");
  setPilotLocked(false);
  setMode("admin");
  return true;
}

function logoutPilot() {
  if (firebaseEnabled()) {
    firebaseState.auth.signOut();
    return;
  }
  localStorage.removeItem(PILOT_TOKEN_KEY);
  sessionStorage.removeItem(PILOT_SESSION_KEY);
  if (els.pilotToken) els.pilotToken.value = "";
  setPilotLocked(true);
}

async function authenticateFirebase(createAccount = false) {
  const email = String(els.authEmail?.value || "").trim();
  const password = String(els.authPassword?.value || "");
  if (!email || !password) {
    setLoginMessage("Informe email e senha.");
    return false;
  }

  try {
    showLoading(createAccount ? "Criando acesso..." : "Entrando...");
    clearLoginMessage();
    if (createAccount) {
      const credential = await firebaseState.auth.createUserWithEmailAndPassword(email, password);
      await ensureFirebaseUserProfile(credential.user, currentAuthRole());
      if (currentAuthRole() === "family") showFamilyCreatedModal(credential.user.email || email);
    } else {
      await firebaseState.auth.signInWithEmailAndPassword(email, password);
    }
    if (els.authPassword) els.authPassword.value = "";
    return true;
  } catch (error) {
    setLoginMessage(firebaseErrorMessage(error));
    return false;
  } finally {
    hideLoading();
  }
}

async function resetFirebasePassword() {
  if (!firebaseEnabled()) {
    setLoginMessage("Firebase nao esta configurado neste ambiente.");
    return false;
  }
  const email = String(els.authEmail?.value || "").trim();
  if (!email) {
    setLoginMessage("Informe seu email para receber o link de recuperação.");
    return false;
  }

  try {
    showLoading("Enviando recuperação...");
    await firebaseState.auth.sendPasswordResetEmail(email);
    setLoginMessage("Se esse email tiver uma conta, enviaremos um link de redefinição de senha.", "ok");
    return true;
  } catch (error) {
    setLoginMessage(firebaseErrorMessage(error));
    return false;
  } finally {
    hideLoading();
  }
}

function familyCreatedText(email) {
  return `Avise seu piloto que você criou a conta. Seu email é ${email}.`;
}

function showFamilyCreatedModal(email) {
  if (!els.familyCreatedModal || !els.familyCreatedMessage) return;
  els.familyCreatedMessage.textContent = familyCreatedText(email);
  els.familyCreatedModal.hidden = false;
}

function closeFamilyCreatedModal() {
  if (els.familyCreatedModal) els.familyCreatedModal.hidden = true;
}

async function copyFamilyCreatedMessage() {
  const text = els.familyCreatedMessage?.textContent || "";
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    if (els.copyFamilyCreatedMessage) els.copyFamilyCreatedMessage.textContent = "Copiado";
  } catch {
    if (els.copyFamilyCreatedMessage) els.copyFamilyCreatedMessage.textContent = "Selecione e copie";
  }
}

function revealPasswordLogin() {
  if (els.passwordLoginPanel) els.passwordLoginPanel.hidden = false;
  if (els.passwordAccessButton) els.passwordAccessButton.hidden = true;
  requestAnimationFrame(() => els.authEmail?.focus());
}

async function authenticateWithGoogle() {
  if (!firebaseEnabled()) {
    setLoginMessage("Firebase nao esta configurado neste ambiente.");
    return false;
  }

  try {
    showLoading("Entrando com Google...");
    clearLoginMessage();
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const credential = await firebaseState.auth.signInWithPopup(provider);
      const profile = await ensureFirebaseUserProfile(credential.user, currentAuthRole());
      if (currentAuthRole() === "family" && profile.__created) showFamilyCreatedModal(credential.user.email || "");
    } catch (error) {
      if (error?.code === "auth/popup-blocked" || error?.code === "auth/popup-closed-by-user" || error?.code === "auth/cancelled-popup-request") {
        await firebaseState.auth.signInWithRedirect(provider);
        return true;
      }
      throw error;
    }
    return true;
  } catch (error) {
    setLoginMessage(firebaseErrorMessage(error));
    return false;
  } finally {
    hideLoading();
  }
}

async function ensureFirebaseUserProfile(user, fallbackRole) {
  await ensureFirebaseServices();
  const userRef = firebaseState.db.collection("users").doc(user.uid);
  const snapshot = await userRef.get();
  if (snapshot.exists) return { ...snapshot.data(), __created: false };

  const profile = {
    role: fallbackRole,
    name: currentUserName(user),
    email: user.email || "",
    pilotIds: [],
    createdAt: new Date().toISOString(),
  };
  await userRef.set(profile, { merge: true });

  if (profile.role === "pilot") {
    await firebaseState.db.collection("pilots").doc(user.uid).set({
      displayName: profile.name,
      createdAt: new Date().toISOString(),
    }, { merge: true });
  }

  return { ...profile, __created: true };
}

async function loadFirebaseSession(user) {
  firebaseState.user = user;
  firebaseState.profile = null;
  firebaseState.pilotProfile = null;
  firebaseState.targetPilotId = "";

  if (!user) {
    setProfileMenuUser(null);
    setPilotLocked(true);
    return;
  }
  setProfileMenuUser(user);
  await ensureFirebaseServices();

  const isPilotRoute = isPilotPath();
  const profile = await ensureFirebaseUserProfile(user, currentAuthRole());
  firebaseState.profile = profile;

  if (isPilotRoute && profile.role !== "pilot") {
    setLoginMessage("Esta conta nao tem perfil de piloto.");
    await firebaseState.auth.signOut();
    return;
  }

  firebaseState.targetPilotId = profile.role === "pilot"
    ? user.uid
    : (Array.isArray(profile.pilotIds) ? profile.pilotIds[0] : "");

  setPilotLocked(false);

  if (isPilotRoute && profile.role === "pilot") {
    setMode("admin", { renderNow: false });
    // Abrir sempre no mes atual, nao no ultimo mes publicado (activeRosterMonth).
    await loadFirebasePilotProfile(user.uid, { updateVisibleMonth: false });
    await loadFamilyAccessList();
    loadLocal();
    render();
    scrollToToday({ initial: true });
    return;
  }

  await claimPendingFamilyAccess();
  setMode("family", { renderNow: false });
  const hasCachedRoster = loadPublishedRosterCache();
  if (hasCachedRoster) {
    setSyncState("syncing", "Atualizando escala...", "cache");
    render();
    scrollToToday({ initial: true });
    loadPublishedRoster({ useActiveMonth: false, showLoading: false })
      .then(() => scrollToToday({ initial: true }))
      .catch((error) => console.error(error));
    return;
  }
  await loadPublishedRoster({ useActiveMonth: false });
  scrollToToday({ initial: true });
}

async function loadFirebasePilotProfile(pilotId, options = {}) {
  const { updateVisibleMonth = true } = options;
  if (!pilotId) return null;
  const snapshot = await firebaseState.db.collection("pilots").doc(pilotId).get();
  const profile = snapshot.exists ? snapshot.data() : {};
  firebaseState.pilotProfile = profile;
  state.meta.pilotName = profile.displayName || firebaseState.profile?.name || state.meta.pilotName;
  if (updateVisibleMonth && profile.activeRosterMonth) {
    const [year, month] = profile.activeRosterMonth.split("-").map(Number);
    state.visibleMonth = new Date(year, month - 1, 1);
  }
  return profile;
}

function setMode(mode, options = {}) {
  const { renderNow = true } = options;
  state.mode = mode;
  document.body.classList.toggle("family-mode", mode === "family");
  els.adminTab?.classList.toggle("active", mode === "admin");
  els.familyTab?.classList.toggle("active", mode === "family");
  if (els.adminTab) els.adminTab.hidden = firebaseEnabled() && firebaseState.profile?.role !== "pilot";
  els.portalLabel.textContent = mode === "family" ? `Portal da família de ${state.meta.pilotName || "piloto"}` : "Área do piloto";
  if (renderNow) render();
}

async function claimPendingFamilyAccess() {
  if (!firebaseEnabled() || !firebaseState.user || firebaseState.profile?.role !== "family") return;
  try {
    const callable = firebaseState.functions.httpsCallable("claimFamilyAccess");
    const result = await callable({});
    if (result.data?.claimed) {
      const snapshot = await firebaseState.db.collection("users").doc(firebaseState.user.uid).get();
      firebaseState.profile = snapshot.exists ? snapshot.data() : firebaseState.profile;
      firebaseState.targetPilotId = Array.isArray(firebaseState.profile?.pilotIds) ? firebaseState.profile.pilotIds[0] : "";
    }
  } catch (error) {
    console.error(error);
  }
}

async function loadFamilyAccessList() {
  if (!firebaseEnabled() || !firebaseState.user || firebaseState.profile?.role !== "pilot") return [];
  const pilotRef = firebaseState.db.collection("pilots").doc(firebaseState.user.uid);
  if (els.familyAccessList) {
    els.familyAccessList.innerHTML = `<div class="access-empty">Carregando familiares...</div>`;
  }
  let accessSnapshot;
  let inviteSnapshot;
  try {
    [accessSnapshot, inviteSnapshot] = await Promise.all([
      pilotRef.collection("familyAccess").get(),
      pilotRef.collection("familyInvites").get(),
    ]);
  } catch (error) {
    console.error(error);
    firebaseState.familyAccess = [];
    if (els.familyAccessList) {
      els.familyAccessList.innerHTML = `<div class="access-empty error">Nao foi possivel carregar a lista de familiares.</div>`;
    }
    return [];
  }
  const accessByEmail = new Map();
  accessSnapshot.forEach((doc) => {
    const data = doc.data();
    const email = String(data.email || "").toLowerCase();
    if (!email) return;
    accessByEmail.set(email, {
      id: doc.id,
      email,
      familyUid: doc.id,
      familyName: data.familyName || email,
      status: "active",
    });
  });
  inviteSnapshot.forEach((doc) => {
    const data = doc.data();
    const email = String(data.email || "").toLowerCase();
    if (!email || accessByEmail.has(email)) return;
    accessByEmail.set(email, {
      id: doc.id,
      email,
      familyUid: data.familyUid || "",
      familyName: data.familyName || email,
      status: data.status || "pending",
    });
  });
  firebaseState.familyAccess = [...accessByEmail.values()].sort((a, b) => a.email.localeCompare(b.email));
  renderFamilyAccessList();
  return firebaseState.familyAccess;
}

function renderFamilyAccessList() {
  if (!els.familyAccessList) return;
  if (state.mode !== "admin") return;
  if (!firebaseEnabled()) {
    els.familyAccessList.innerHTML = `<div class="access-empty">Configure Firebase para gerenciar familiares.</div>`;
    return;
  }
  if (!firebaseState.familyAccess.length) {
    els.familyAccessList.innerHTML = `<div class="access-empty">Nenhum familiar autorizado.</div>`;
    return;
  }
  els.familyAccessList.innerHTML = firebaseState.familyAccess.map((item) => {
    const status = item.status === "active" ? "Ativo" : "Pendente";
    return `
      <div class="access-row">
        <div class="access-person">
          <strong>${escapeHtml(item.email)}</strong>
          <span>${escapeHtml(status)}</span>
        </div>
        <button class="access-remove" type="button" data-family-uid="${escapeHtml(item.familyUid)}" data-email="${escapeHtml(item.email)}">Remover</button>
      </div>
    `;
  }).join("");
}

function syncMetaFromInputs() {
  state.meta.pilotName = els.pilotName?.value.trim() || "Piloto";
  state.meta.updatedAt = new Date().toISOString();
  saveLocal();
  render();
}

function distinctDutyDays(predicate) {
  return new Set(dutiesForMonth().filter(predicate).map((duty) => duty.date)).size;
}

function renderSummary() {
  els.offDays.textContent = String(distinctDutyDays((duty) => typeToClass(duty.type) === "off"));
  els.reserveDays.textContent = String(distinctDutyDays((duty) => typeToClass(duty.type) === "reserve"));
  els.standbyDays.textContent = String(distinctDutyDays((duty) => typeToClass(duty.type) === "standby"));
  els.inactiveDays.textContent = String(inactiveDatesForMonth().length);
  els.updatedAt.textContent = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(state.meta.updatedAt || Date.now()));
}

function rosterSeenKey() {
  return firebaseState.targetPilotId ? `${LAST_SEEN_KEY}-${firebaseState.targetPilotId}` : LAST_SEEN_KEY;
}

function isRosterFresh() {
  if (state.mode !== "family" || state.isShare || !state.meta.updatedAt) return false;
  try {
    const seen = localStorage.getItem(rosterSeenKey());
    return !seen || state.meta.updatedAt > seen;
  } catch {
    return false;
  }
}

function markRosterSeen() {
  if (state.mode !== "family" || state.isShare || !state.meta.updatedAt) return;
  try {
    localStorage.setItem(rosterSeenKey(), state.meta.updatedAt);
  } catch (error) {
    console.error(error);
  }
  if (els.nowFresh) els.nowFresh.hidden = true;
}

function scheduleRosterSeen() {
  if (typeof setTimeout !== "function") return;
  setTimeout(markRosterSeen, 6000);
}

function dutyRoutePlain(duty) {
  if (duty.from && duty.to) return `${duty.from} → ${duty.to}`;
  return dutyPlaceLabel(duty);
}

function isTimeWithinDuty(nowMinutes, start, end) {
  const startMinutes = minutesFromTime(start);
  if (startMinutes === null) return false;
  const endMinutes = minutesFromTime(end);
  if (endMinutes === null) return nowMinutes >= startMinutes;
  if (endMinutes >= startMinutes) return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  return nowMinutes >= startMinutes; // jornada que vira o dia
}

function currentPilotStatus(referenceDate = new Date()) {
  const todayK = dateKey(referenceDate);
  const nowMinutes = referenceDate.getHours() * 60 + referenceDate.getMinutes();
  const todays = dutiesForDate(todayK)
    .slice()
    .sort((a, b) => (minutesFromTime(a.start) ?? 0) - (minutesFromTime(b.start) ?? 0));
  const flights = todays.filter((duty) => typeToClass(duty.type) === "flight");

  const ongoing = flights.find((duty) => isTimeWithinDuty(nowMinutes, duty.start, duty.end));
  if (ongoing) {
    const landing = ongoing.end ? ` · pousa ${ongoing.end}` : "";
    return { title: `Voando ${ongoing.flight || ""}`.trim(), detail: `${dutyRoutePlain(ongoing)}${landing}`, cls: "flight" };
  }

  const nextFlight = flights.find((duty) => {
    const startMinutes = minutesFromTime(duty.start);
    return startMinutes !== null && startMinutes >= nowMinutes;
  });
  if (nextFlight) {
    return { title: `Próximo voo hoje às ${nextFlight.start}`, detail: dutyRoutePlain(nextFlight), cls: "flight" };
  }

  const primary = todays[0];
  if (primary) {
    const cls = typeToClass(primary.type);
    const labels = { off: "De folga hoje", standby: "Sobreaviso hoje", reserve: "Reserva hoje", training: "Treinamento hoje" };
    const title = labels[cls] || `${badgeLabel(primary)} hoje`;
    const timeRange = formatDutyTimeRange(primary);
    const detail = [primary.from, timeRange].filter(Boolean).join(" · ");
    return { title, detail, cls };
  }

  if (isInactiveDate(todayK)) {
    return { title: "Pernoite entre voos", detail: "Sem voo publicado para hoje", cls: "flight" };
  }

  const upcoming = state.duties
    .filter((duty) => duty.date > todayK)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (upcoming) {
    return {
      title: `Próximo: ${badgeLabel(upcoming)}`,
      detail: `${formatDate(upcoming.date)} · ${dutyRoutePlain(upcoming)}`,
      cls: typeToClass(upcoming.type),
    };
  }

  return { title: "Sem programação registrada", detail: "", cls: "off" };
}

function renderNowCard() {
  if (!els.nowCard) return;
  const show = state.duties.length > 0;
  els.nowCard.hidden = !show;
  if (!show) return;
  const status = currentPilotStatus();
  els.nowCard.dataset.kind = status.cls;
  if (els.nowStatus) els.nowStatus.textContent = status.title;
  if (els.nowDetail) {
    els.nowDetail.textContent = status.detail || "";
    els.nowDetail.hidden = !status.detail;
  }
  if (els.nowUpdated) {
    els.nowUpdated.textContent = state.meta.updatedAt
      ? `Atualizado ${new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(state.meta.updatedAt))}`
      : "";
  }
  if (els.nowFresh) els.nowFresh.hidden = !isRosterFresh();
}

function formatUpdatedAt() {
  const base = !state.duties.length
    ? (state.mode === "family" ? "Aguardando publicação" : "Nenhuma escala importada")
    : `Atualizado em ${new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(state.meta.updatedAt || Date.now()))}`;
  if (state.mode !== "family" || !syncState.message) return base;
  return `${base} • ${syncState.message}`;
}

function emptyStateMarkup(month = state.visibleMonth) {
  const isOfflineFamily = state.mode === "family" && !navigator.onLine;
  const selectedMonth = formatMonth(month);
  const message = isOfflineFamily
    ? "Sem internet e sem escala salva neste aparelho."
    : state.mode === "family"
      ? `Nenhuma escala publicada para ${selectedMonth}.`
      : `Nenhuma escala disponível para ${selectedMonth}.`;
  const detail = isOfflineFamily
    ? "Abra esta página online pelo menos uma vez para manter a última escala disponível offline."
    : state.mode === "family"
      ? "Assim que o piloto publicar uma escala, os dias aparecem aqui."
      : "Use o painel do piloto para importar uma escala mensal.";
  return `
    <div class="empty-state">
      <strong>${escapeHtml(message)}</strong>
      <span>${escapeHtml(detail)}</span>
    </div>
  `;
}

function updateConnectivityStatus() {
  if (state.mode !== "family") return;
  if (!navigator.onLine) {
    setSyncState("offline", "Offline. Exibindo a última escala salva neste aparelho.", syncState.source || "cache");
  } else if (syncState.source === "cache" || syncState.mode === "offline") {
    setSyncState("syncing", "Sincronizando escala...", syncState.source || "cache");
  } else if (syncState.source === "network") {
    setSyncState("ready", "Escala atualizada neste aparelho.", "network");
  } else {
    setSyncState("idle");
  }
  renderSyncBanner();
  if (els.scheduleFooter) els.scheduleFooter.textContent = formatUpdatedAt();
}

function renderSyncBanner() {
  if (!els.syncBanner) return;
  const visible = state.mode === "family"
    && Boolean(syncState.message)
    && ["syncing", "offline", "error"].includes(syncState.mode);
  els.syncBanner.hidden = !visible;
  els.syncBanner.className = `sync-banner ${syncState.mode || "idle"}`;
  els.syncBanner.textContent = visible ? syncState.message : "";
}

function dutiesForMonth() {
  const key = monthKey(state.visibleMonth);
  return state.duties.filter((duty) => duty.date.startsWith(key));
}

function datesForVisibleMonth() {
  const year = state.visibleMonth.getFullYear();
  const month = state.visibleMonth.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: lastDay }, (_, index) => {
    const date = new Date(year, month, index + 1);
    return { date, key: dateKey(date) };
  });
}

function dutiesForDate(key) {
  return state.duties.filter((duty) => duty.date === key);
}

function dutiesForMonthKey(key) {
  return state.duties.filter((duty) => duty.date.startsWith(key));
}

function isBetweenFlightDays(key, monthDuties) {
  const before = [...monthDuties].reverse().find((duty) => duty.date < key && typeToClass(duty.type) === "flight");
  const after = monthDuties.find((duty) => duty.date > key && typeToClass(duty.type) === "flight");
  return Boolean(before && after && typeToClass(before.type) === "flight" && typeToClass(after.type) === "flight");
}

function isInactiveDate(key) {
  return !dutiesForDate(key).length && isBetweenFlightDays(key, dutiesForMonthKey(key.slice(0, 7)));
}

function inactiveDatesForMonth() {
  const monthDuties = dutiesForMonth();
  return datesForVisibleMonth()
    .filter(({ key }) => !monthDuties.some((duty) => duty.date === key) && isBetweenFlightDays(key, monthDuties))
    .map(({ key }) => key);
}

function bedIcon() {
  return `
    <svg class="bed-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 11V5.5A1.5 1.5 0 0 1 4.5 4h2A2.5 2.5 0 0 1 9 6.5V11" />
      <path d="M3 18v-7h14.5A3.5 3.5 0 0 1 21 14.5V18" />
      <path d="M3 18v2" />
      <path d="M21 18v2" />
      <path d="M3 14h18" />
    </svg>
  `;
}

function calendarSegments(monthDates, monthDuties, currentToday) {
  const segments = [];
  let emptyRun = [];
  const flushEmpty = () => {
    if (!emptyRun.length) return;
    // Colapsa apenas corridas de 2+ dias vazios; dia vazio isolado vira cartao normal.
    if (emptyRun.length >= 2) {
      segments.push({ type: "empty-range", days: emptyRun.slice() });
    } else {
      emptyRun.forEach(({ date, key }) => segments.push({ type: "day", date, key, dayDuties: [], inactive: false, isToday: false }));
    }
    emptyRun = [];
  };
  monthDates.forEach(({ date, key }) => {
    const dayDuties = monthDuties.filter((duty) => duty.date === key);
    const inactive = !dayDuties.length && isBetweenFlightDays(key, monthDuties);
    const isToday = key === currentToday;
    if (!dayDuties.length && !inactive && !isToday) {
      emptyRun.push({ date, key });
      return;
    }
    flushEmpty();
    segments.push({ type: "day", date, key, dayDuties, inactive, isToday });
  });
  flushEmpty();
  return segments;
}

function renderDaySegment(segment, currentToday) {
  const { date, key, dayDuties, inactive } = segment;
  const primary = dayDuties[0];
  const badge = primary
    ? `<span class="badge ${typeToClass(primary.type)}">${escapeHtml(badgeLabel(primary))}</span>`
    : inactive
      ? `<span class="badge flight">Voo</span>`
      : "";
  const duties = dayDuties.length
    ? splitDayDutiesIntoJourneyBlocks(dayDuties).map((block, index, blocks) => renderJourneyBlock(block, index, blocks.length)).join("")
    : inactive
      ? `<div class="mini-duty flight inactive-duty">${bedIcon()}<span>Inativo</span></div>`
      : `<div class="no-data">Sem dados</div>`;
  const weekdayName = formatWeekdayName(date);
  return `
    <article class="day ${key === currentToday ? "today" : ""}" data-date="${key}">
      <div class="day-number">
        <span class="day-title"><span class="day-date">${date.getDate()}</span><span class="day-weekday">${escapeHtml(weekdayName)}</span></span>
        ${badge}
      </div>
      ${duties}
    </article>
  `;
}

function renderEmptyRangeSegment(segment) {
  const first = segment.days[0];
  const last = segment.days[segment.days.length - 1];
  const range = first.key === last.key
    ? `${first.date.getDate()}`
    : `${first.date.getDate()}–${last.date.getDate()}`;
  const monthName = formatMonth(first.date).split(" ")[0];
  return `
    <article class="day day-empty-range" data-empty-from="${first.key}" data-empty-to="${last.key}">
      <div class="empty-range">
        <span class="empty-range-dates">${escapeHtml(range)} de ${escapeHtml(monthName)}</span>
        <span class="empty-range-note">${segment.days.length} dias sem programação</span>
      </div>
    </article>
  `;
}

function renderCalendar() {
  els.monthTitle.textContent = formatMonth(state.visibleMonth);
  els.monthLabel.textContent = formatMonth(state.visibleMonth);
  els.calendar.innerHTML = "";

  const monthDuties = dutiesForMonth();
  if (!monthDuties.length) {
    els.calendar.innerHTML = emptyStateMarkup();
    updateTodayButtonVisibility();
    return;
  }

  const currentToday = todayKey();
  const monthDates = datesForVisibleMonth();
  const segments = calendarSegments(monthDates, monthDuties, currentToday);

  const html = segments
    .map((segment) => (segment.type === "empty-range" ? renderEmptyRangeSegment(segment) : renderDaySegment(segment, currentToday)))
    .join("");
  els.calendar.insertAdjacentHTML("beforeend", html);
  updateTodayButtonVisibility();
}

function render() {
  if (els.pilotName) els.pilotName.value = state.meta.pilotName || "";
  els.scheduleFooter.textContent = formatUpdatedAt();
  renderSummary();
  renderNowCard();
  renderSyncBanner();
  renderCalendar();
  if (state.mode === "admin") {
    renderFamilyAccessList();
    renderDutyEditorForVisibleMonth();
  }
}

function isCurrentMonthVisible() {
  return monthKey(state.visibleMonth) === todayKey().slice(0, 7);
}

function updateTodayButtonVisibility() {
  if (!els.todayButton) return;
  todayVisibilityObserver?.disconnect?.();
  todayVisibilityObserver = null;

  if (!isCurrentMonthVisible()) {
    els.todayButton.hidden = false;
    return;
  }

  const todayCard = document.querySelector(`.day[data-date="${todayKey()}"]`);
  if (!todayCard) {
    els.todayButton.hidden = true;
    return;
  }

  if (!("IntersectionObserver" in window)) {
    els.todayButton.hidden = false;
    return;
  }

  todayVisibilityObserver = new IntersectionObserver(([entry]) => {
    els.todayButton.hidden = Boolean(entry?.isIntersecting);
  }, { rootMargin: "-88px 0px -20% 0px", threshold: 0.15 });
  todayVisibilityObserver.observe(todayCard);
}

function scrollToToday({ smooth = false, initial = false } = {}) {
  if (initial && hasAnchoredToday) return false;
  if (!isCurrentMonthVisible()) return false;
  const todayCard = document.querySelector(`.day[data-date="${todayKey()}"]`);
  if (!todayCard) return false;
  if (initial) hasAnchoredToday = true;
  const performScroll = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    todayCard.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }));
  if (initial && document.readyState !== "complete") {
    window.addEventListener("load", performScroll, { once: true });
  } else {
    performScroll();
  }
  return true;
}

const DUTY_TYPE_OPTIONS = ["Voo", "Folga", "Reserva", "Sobreaviso", "Treinamento", "Férias", "Licença", "Programação"];

function renderDutyEditorForVisibleMonth() {
  if (!els.dutyEditorList) return;
  const monthDuties = dutiesForMonth();
  if (!monthDuties.length) {
    els.dutyEditorList.innerHTML = `<div class="duty-editor-empty">Nenhum item neste mês. Importe um PDF ou use "Adicionar item".</div>`;
    return;
  }
  els.dutyEditorList.innerHTML = monthDuties.map((duty) => {
    const cls = typeToClass(duty.type);
    const time = formatDutyTimeRange(duty);
    const info = [dutyRoutePlain(duty), time].filter(Boolean).join(" · ");
    const dayNum = Number(duty.date.slice(8, 10));
    return `
      <div class="duty-editor-row" data-duty-id="${escapeHtml(duty.id)}">
        <span class="duty-editor-day">${dayNum}</span>
        <span class="badge ${cls}">${escapeHtml(badgeLabel(duty))}</span>
        <span class="duty-editor-info">${escapeHtml(info || duty.type)}</span>
        <span class="duty-editor-actions">
          <button type="button" class="duty-edit" data-duty-id="${escapeHtml(duty.id)}">Editar</button>
          <button type="button" class="duty-delete" data-duty-id="${escapeHtml(duty.id)}">Excluir</button>
        </span>
      </div>`;
  }).join("");
}

function dutyTypeOptionsMarkup(selectedType) {
  const options = DUTY_TYPE_OPTIONS.includes(selectedType) || !selectedType
    ? DUTY_TYPE_OPTIONS
    : [selectedType, ...DUTY_TYPE_OPTIONS];
  return options
    .map((type) => `<option value="${escapeHtml(type)}"${type === selectedType ? " selected" : ""}>${escapeHtml(type)}</option>`)
    .join("");
}

function setDutyFormError(message) {
  if (!els.dutyFormError) return;
  els.dutyFormError.textContent = message;
  els.dutyFormError.className = "import-status visible error";
}

function clearDutyFormError() {
  if (!els.dutyFormError) return;
  els.dutyFormError.textContent = "";
  els.dutyFormError.className = "import-status";
}

function openDutyModal(duty = null) {
  if (!els.dutyModal) return;
  state.editingDutyId = duty?.id || null;
  if (els.dutyModalTitle) els.dutyModalTitle.textContent = duty ? "Editar item" : "Adicionar item";
  const field = els.dutyField;
  if (field.type) field.type.innerHTML = dutyTypeOptionsMarkup(duty?.type || "Voo");
  if (field.date) field.date.value = duty?.date || dateKey(state.visibleMonth);
  if (field.from) field.from.value = duty?.from || "";
  if (field.to) field.to.value = duty?.to || "";
  if (field.flight) field.flight.value = duty?.flight || "";
  if (field.start) field.start.value = duty?.start || "";
  if (field.end) field.end.value = duty?.end || "";
  if (field.reportTime) field.reportTime.value = duty?.reportTime || "";
  if (field.notes) field.notes.value = duty?.notes || "";
  if (els.deleteDutyButton) els.deleteDutyButton.hidden = !duty;
  clearDutyFormError();
  els.dutyModal.hidden = false;
  requestAnimationFrame(() => field.date?.focus());
}

function closeDutyModal() {
  if (els.dutyModal) els.dutyModal.hidden = true;
  state.editingDutyId = null;
}

function buildDutyFromForm() {
  const field = els.dutyField;
  const isoDate = parseDate(field.date?.value || "");
  if (!isoDate) return { error: "Informe uma data válida." };
  const start = String(field.start?.value || "").trim();
  const end = String(field.end?.value || "").trim();
  const report = String(field.reportTime?.value || "").trim();
  if (start && !normalizeTime(start)) return { error: "Horário de início inválido (use HH:MM)." };
  if (end && !normalizeTime(end)) return { error: "Horário de fim inválido (use HH:MM)." };
  if (report && !normalizeTime(report)) return { error: "Horário de apresentação inválido (use HH:MM)." };
  const duty = normalizeDuty({
    id: state.editingDutyId || undefined,
    date: isoDate,
    type: field.type?.value || "Voo",
    from: field.from?.value || "",
    to: field.to?.value || "",
    flight: field.flight?.value || "",
    start: normalizeTime(start),
    end: normalizeTime(end),
    reportTime: normalizeTime(report),
    notes: field.notes?.value || "",
  });
  if (!duty) return { error: "Não foi possível salvar este item." };
  return { duty };
}

function upsertDuty(duty) {
  const index = state.duties.findIndex((item) => item.id === duty.id);
  if (index >= 0) state.duties[index] = duty;
  else state.duties.push(duty);
  state.meta.updatedAt = new Date().toISOString();
  sortDuties();
  saveLocal();
  const [year, month] = duty.date.split("-").map(Number);
  state.visibleMonth = new Date(year, month - 1, 1);
  hasUnpublishedChanges = true;
  render();
}

function deleteDutyById(id) {
  const before = state.duties.length;
  state.duties = state.duties.filter((item) => item.id !== id);
  if (state.duties.length === before) return false;
  state.meta.updatedAt = new Date().toISOString();
  hasUnpublishedChanges = true;
  saveLocal();
  render();
  return true;
}

function submitDutyForm(event) {
  event.preventDefault();
  const result = buildDutyFromForm();
  if (result.error) {
    setDutyFormError(result.error);
    return;
  }
  const wasEditing = Boolean(state.editingDutyId);
  upsertDuty(result.duty);
  closeDutyModal();
  setImportStatus(wasEditing ? "Item atualizado. Publique para enviar à família." : "Item salvo. Publique para enviar à família.", "ok");
}

function setImportStatus(message, tone = "busy") {
  els.importStatus.textContent = message;
  els.importStatus.className = `import-status visible ${tone}`;
}

function setImportStatusHtml(markup, tone = "busy") {
  els.importStatus.innerHTML = markup;
  els.importStatus.className = `import-status visible ${tone}`;
}

function clearImportStatus() {
  els.importStatus.textContent = "";
  els.importStatus.className = "import-status";
}

function importedMonthLabel(imported) {
  const months = [...dutyMonths(imported)].sort();
  if (!months.length) return "";
  if (months.length === 1) {
    const [year, month] = months[0].split("-").map(Number);
    return formatMonth(new Date(year, month - 1, 1));
  }
  return `${months.length} meses`;
}

function importSummary(imported) {
  const counts = {
    flight: 0,
    off: 0,
    reserve: 0,
    standby: 0,
    training: 0,
    event: 0,
  };
  imported.forEach((duty) => {
    const dutyClass = typeToClass(duty.type);
    if (counts[dutyClass] !== undefined) counts[dutyClass] += 1;
  });

  const warnings = [];
  const unknown = imported.filter((duty) => typeToClass(duty.type) === "event" && normalizeText(duty.type) === "programacao");
  const incompleteFlights = imported.filter((duty) => typeToClass(duty.type) === "flight" && (!duty.from || !duty.to || !duty.start || !duty.end));
  const overnightFlights = imported.filter((duty) => typeToClass(duty.type) === "flight" && minutesFromTime(duty.end) !== null && minutesFromTime(duty.start) !== null && minutesFromTime(duty.end) < minutesFromTime(duty.start));
  const multiJourneyDays = [...new Set(imported
    .filter((duty) => typeToClass(duty.type) === "flight")
    .map((duty) => duty.date))]
    .filter((date) => splitDayDutiesIntoJourneyBlocks(imported.filter((duty) => duty.date === date)).filter((block) => block.type === "flight").length > 1);

  if (unknown.length) warnings.push(`${unknown.length} item(ns) ficaram como Programação.`);
  if (incompleteFlights.length) warnings.push(`${incompleteFlights.length} voo(s) precisam de origem, destino ou horário.`);
  if (overnightFlights.length) warnings.push(`${overnightFlights.length} voo(s) cruzam a meia-noite.`);
  if (multiJourneyDays.length) warnings.push(`${multiJourneyDays.length} dia(s) têm mais de uma jornada.`);

  return {
    month: importedMonthLabel(imported),
    total: imported.length,
    counts,
    warnings,
  };
}

function importSummaryMarkup(imported, source) {
  const summary = importSummary(imported);
  const countItems = [
    ["Voos", summary.counts.flight],
    ["Folgas", summary.counts.off],
    ["Reservas", summary.counts.reserve],
    ["Sobreavisos", summary.counts.standby],
    ["Treinos", summary.counts.training],
    ["Outros", summary.counts.event],
  ].filter(([, count]) => count > 0);
  const warnings = summary.warnings.length
    ? `<ul class="import-warnings">${summary.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("")}</ul>`
    : `<p class="import-ok">Nenhum aviso automático encontrado.</p>`;

  return `
    <div class="import-summary">
      <strong>${escapeHtml(summary.total)} item(ns) importado(s) de ${escapeHtml(source)}.</strong>
      <span>${escapeHtml(summary.month || "Mês não identificado")} · revise e publique as mudanças.</span>
      <div class="import-summary-grid">
        ${countItems.map(([label, count]) => `<span><b>${escapeHtml(count)}</b>${escapeHtml(label)}</span>`).join("")}
      </div>
      ${warnings}
    </div>
  `;
}

function importDuties(text, source = "texto") {
  const imported = parseScheduleText(text);
  if (!imported.length) {
    setImportStatus("Nao encontrei itens validos. O PDF precisa conter texto selecionavel com datas, horarios, aeroportos ou tipo de programação.", "error");
    return;
  }
  state.meta.updatedAt = new Date().toISOString();
  const [year, month] = imported[0].date.split("-").map(Number);
  state.visibleMonth = new Date(year, month - 1, 1);
  replaceDutiesForMonths(imported);
  hasUnpublishedChanges = true;
  saveLocal();
  render();
  setImportStatusHtml(importSummaryMarkup(imported, source), "ok");
}

function addDuty(duty) {
  state.duties.push(duty);
  state.meta.updatedAt = new Date().toISOString();
  hasUnpublishedChanges = true;
  sortDuties();
  saveLocal();
  render();
}

function shiftMonth(amount) {
  const shouldLoad = firebaseEnabled();
  state.visibleMonth = new Date(state.visibleMonth.getFullYear(), state.visibleMonth.getMonth() + amount, 1);
  const hasCache = firebaseEnabled() && loadPublishedRosterCache();
  if (state.mode === "family" && shouldLoad) {
    setSyncState("syncing", "Atualizando escala...", hasCache ? "cache" : "");
  } else if (shouldLoad) {
    showLoading("Carregando escala...");
  }
  render();
  if (shouldLoad) {
    loadPublishedRoster({ useActiveMonth: false, showLoading: false })
      .finally(() => {
        if (state.mode !== "family") hideLoading();
      });
  }
}

function goToToday() {
  const shouldLoad = firebaseEnabled();
  const today = new Date();
  state.visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const hasCache = firebaseEnabled() && loadPublishedRosterCache();
  if (state.mode === "family" && shouldLoad) {
    setSyncState("syncing", "Atualizando escala...", hasCache ? "cache" : "");
  } else if (shouldLoad) {
    showLoading("Carregando escala...");
  }
  render();
  if (shouldLoad) {
    loadPublishedRoster({ useActiveMonth: false, showLoading: false })
      .finally(() => {
        if (state.mode !== "family") hideLoading();
        scrollToToday({ smooth: true });
      });
  } else {
    scrollToToday({ smooth: true });
  }
}

async function refreshCurrentRoster() {
  if (!firebaseEnabled() || !firebaseState.user) return false;
  els.refreshButton?.classList.add("is-refreshing");
  try {
    return await loadPublishedRoster({ useActiveMonth: false, showLoading: false });
  } finally {
    els.refreshButton?.classList.remove("is-refreshing");
  }
}

function showUpdateAppButton(registration) {
  if (!els.updateAppButton) return;
  pendingServiceWorkerRegistration = registration;
  els.updateAppButton.hidden = false;
  els.updateAppButton.onclick = async () => {
    els.updateAppButton.disabled = true;
    els.updateAppButton.textContent = "Atualizando...";
    try {
      if (pendingServiceWorkerRegistration?.waiting) {
        pendingServiceWorkerRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
      } else {
        await pendingServiceWorkerRegistration?.update?.();
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  };
}

function canReloadForAppUpdate() {
  return state.mode === "family" || !hasUnpublishedChanges;
}

function activateWaitingServiceWorker(registration) {
  if (!registration?.waiting) return;
  pendingServiceWorkerRegistration = registration;
  if (canReloadForAppUpdate()) {
    registration.waiting.postMessage({ type: "SKIP_WAITING" });
  } else {
    showUpdateAppButton(registration);
  }
}

function setupPwaUpdateFlow(registration) {
  if (registration.waiting) activateWaitingServiceWorker(registration);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" && navigator.serviceWorker.controller) {
        activateWaitingServiceWorker(registration);
      }
    });
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (canReloadForAppUpdate()) window.location.reload();
    else showUpdateAppButton(registration);
  }, { once: true });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js").then((registration) => {
      setupPwaUpdateFlow(registration);
      registration.update().catch(() => {});
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") registration.update().catch(() => {});
      });
    }).catch(() => {
      // Ignore registration failures on unsupported local environments.
    });
  });
}

async function loadPublishedRoster(options = {}) {
  if (firebaseEnabled()) return loadFirebaseRoster(options);
  return false;
}

let rosterLoadSeq = 0;

async function loadFirebaseRoster(options = {}) {
  const { useActiveMonth = false, showLoading: shouldShowLoading = true } = options;
  if (!firebaseState.user) return false;
  if (shouldShowLoading) showLoading("Carregando escala...");
  const pilotId = firebaseState.targetPilotId;
  const loadId = ++rosterLoadSeq;
  const isStale = () => loadId !== rosterLoadSeq;
  if (!pilotId) {
    setSyncState("idle", "Nenhum piloto vinculado a esta conta.", "");
    state.duties = [];
    render();
    if (shouldShowLoading) hideLoading();
    return false;
  }

  try {
    if (state.mode === "family") {
      setSyncState("syncing", "Sincronizando escala...", syncState.source || "");
      renderSyncBanner();
      if (els.scheduleFooter) els.scheduleFooter.textContent = formatUpdatedAt();
    }
    await loadFirebasePilotProfile(pilotId, { updateVisibleMonth: useActiveMonth });
    const rosterMonth = monthKey(state.visibleMonth);
    const snapshot = await firebaseState.db
      .collection("pilots")
      .doc(pilotId)
      .collection("rosters")
      .doc(rosterMonth)
      .get();

    // Uma carga mais recente (usuario trocou de mes rapido) tornou esta obsoleta.
    if (isStale()) return false;

    if (!snapshot.exists) {
      state.duties = state.duties.filter((duty) => !duty.date.startsWith(rosterMonth));
      setSyncState("idle", "Nenhuma escala publicada para este mês.", "");
      render();
      return false;
    }

    const previousUpdatedAt = state.meta.updatedAt || "";
    applyRosterPayload(snapshot.data(), "network", { replaceAll: false, updateVisibleMonth: false });
    savePublishedRosterCache({
      meta: state.meta,
      duties: dutiesForMonth(),
    }, rosterMonth);
    if (state.mode === "family") {
      setSyncState(
        "ready",
        previousUpdatedAt && previousUpdatedAt === state.meta.updatedAt
          ? "Escala já estava atualizada neste aparelho."
          : "Nova escala sincronizada neste aparelho.",
        "network",
      );
    }
    render();
    if (state.mode === "family") scheduleRosterSeen();
    return true;
  } catch (error) {
    console.error(error);
    setSyncState(
      navigator.onLine ? "error" : "offline",
      navigator.onLine
        ? "Nao foi possivel atualizar agora. Exibindo a última escala salva neste aparelho."
        : "Offline. Exibindo a última escala salva neste aparelho.",
      syncState.source || "cache",
    );
    render();
    return false;
  } finally {
    if (shouldShowLoading) hideLoading();
  }
}

async function publishRoster() {
  if (firebaseEnabled()) return publishFirebaseRoster();
  throw new Error("Firebase nao esta configurado neste ambiente.");
}

async function publishFirebaseRoster() {
  if (!firebaseState.user || firebaseState.profile?.role !== "pilot") {
    throw new Error("Entre com uma conta de piloto para publicar.");
  }

  syncMetaFromInputs();
  const rosterMonth = monthKey(state.visibleMonth);
  const monthDuties = dutiesForMonth();
  if (!monthDuties.length) {
    throw new Error("Nao ha itens neste mês para publicar.");
  }
  state.meta.updatedAt = new Date().toISOString();
  const payload = {
    meta: {
      ...state.meta,
      pilotName: els.pilotName.value.trim() || firebaseState.profile.name || "Piloto",
      updatedAt: state.meta.updatedAt,
    },
    duties: monthDuties,
    publishedBy: firebaseState.user.uid,
    updatedAt: state.meta.updatedAt,
  };

  const pilotRef = firebaseState.db.collection("pilots").doc(firebaseState.user.uid);
  await pilotRef.set({
    displayName: payload.meta.pilotName,
    activeRosterMonth: rosterMonth,
    updatedAt: payload.meta.updatedAt,
  }, { merge: true });
  await pilotRef.collection("rosters").doc(rosterMonth).set(payload);

  firebaseState.targetPilotId = firebaseState.user.uid;
  savePublishedRosterCache({
    meta: payload.meta,
    duties: payload.duties,
  }, rosterMonth);
  saveLocal();
  hasUnpublishedChanges = false;
  render();
  return { ok: true, count: monthDuties.length, updatedAt: state.meta.updatedAt };
}

async function extractPdfText(file) {
  if (firebaseEnabled()) return extractPdfTextWithFirebase(file);
  throw new Error("Firebase nao esta configurado para extrair PDF.");
}

async function extractPdfTextWithFirebase(file) {
  if (!firebaseState.user) throw new Error("Entre para importar PDF.");
  const callable = firebaseState.functions.httpsCallable("extractRosterPdf");
  const buffer = await file.arrayBuffer();
  if (buffer.byteLength > 20 * 1024 * 1024) {
    throw new Error("PDF muito grande. Limite atual: 20 MB.");
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  const result = await callable({
    filename: file.name || "escala.pdf",
    pdfBase64: btoa(binary),
  });
  return result.data;
}

async function grantFamilyAccess() {
  if (!firebaseEnabled()) {
    throw new Error("Configure Firebase para liberar familiares.");
  }
  if (!firebaseState.user || firebaseState.profile?.role !== "pilot") {
    throw new Error("Entre com uma conta de piloto.");
  }
  const email = String(els.familyAccessEmail?.value || "").trim();
  if (!email) throw new Error("Informe o email do familiar.");
  const callable = firebaseState.functions.httpsCallable("grantFamilyAccess");
  const result = await callable({ email });
  if (els.familyAccessEmail) els.familyAccessEmail.value = "";
  await loadFamilyAccessList();
  return result.data || { ok: true };
}

async function revokeFamilyAccess({ email, familyUid }) {
  if (!firebaseEnabled()) {
    throw new Error("Configure Firebase para remover familiares.");
  }
  if (!firebaseState.user || firebaseState.profile?.role !== "pilot") {
    throw new Error("Entre com uma conta de piloto.");
  }
  const callable = firebaseState.functions.httpsCallable("revokeFamilyAccess");
  await callable({ email, familyUid });
  await loadFamilyAccessList();
  return true;
}

function bindEvents() {
  els.pilotLoginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (firebaseEnabled()) {
      await authenticateFirebase(false);
    } else {
      await unlockPilot(els.pilotToken?.value || els.authPassword?.value || "");
    }
  });
  els.createAccountButton?.addEventListener("click", () => {
    if (firebaseEnabled()) {
      authenticateFirebase(true);
    } else if (els.loginError) {
      els.loginError.textContent = "Firebase ainda nao foi configurado neste ambiente.";
      els.loginError.classList.add("visible");
    }
  });
  els.googleLoginButton?.addEventListener("click", authenticateWithGoogle);
  els.passwordAccessButton?.addEventListener("click", revealPasswordLogin);
  els.resetPasswordButton?.addEventListener("click", resetFirebasePassword);
  els.profileButton?.addEventListener("click", toggleProfilePanel);
  els.profileLogoutButton?.addEventListener("click", logoutPilot);
  document.addEventListener("click", (event) => {
    if (!els.profileMenu || els.profileMenu.hidden) return;
    if (!els.profileMenu.contains(event.target)) closeProfilePanel();
  });
  els.closeFamilyCreatedModal?.addEventListener("click", closeFamilyCreatedModal);
  els.copyFamilyCreatedMessage?.addEventListener("click", copyFamilyCreatedMessage);
  els.familyCreatedModal?.addEventListener("click", (event) => {
    if (event.target === els.familyCreatedModal) closeFamilyCreatedModal();
  });
  els.logoutButton?.addEventListener("click", logoutPilot);
  els.familyLogoutButton?.addEventListener("click", logoutPilot);
  els.pilotName?.addEventListener("change", () => {
    syncMetaFromInputs();
    hasUnpublishedChanges = true;
  });
  els.fileInput.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      clearImportStatus();
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      if (isPdf) {
        setImportStatus("Extraindo texto do PDF...", "busy");
        const payload = await withLoading("Lendo PDF...", () => extractPdfText(file));
        importDuties(payload.text, `PDF (${payload.pages} pagina(s))`);
      } else {
        const text = await withLoading("Lendo arquivo...", () => file.text());
        importDuties(text, file.name);
      }
    } catch (error) {
      setImportStatus(error.message || "Falha ao importar arquivo.", "error");
    } finally {
      event.target.value = "";
    }
  });
  els.publishButton?.addEventListener("click", async () => {
    try {
      setImportStatus("Publicando escala...", "busy");
      const payload = await withLoading("Publicando escala...", publishRoster);
      setImportStatus(`${payload.count || state.duties.length} item(ns) publicado(s).`, "ok");
    } catch (error) {
      setImportStatus(error.message || "Falha ao publicar escala.", "error");
    }
  });
  els.grantFamilyButton?.addEventListener("click", async () => {
    try {
      setImportStatus("Liberando acesso...", "busy");
      const result = await withLoading("Liberando acesso...", grantFamilyAccess);
      const message = result.status === "pending"
        ? "Email liberado. O acesso sera ativado quando o familiar criar conta com esse email."
        : "Acesso liberado para o familiar.";
      setImportStatus(message, "ok");
    } catch (error) {
      setImportStatus(firebaseErrorMessage(error), "error");
    }
  });
  els.familyAccessList?.addEventListener("click", async (event) => {
    const button = event.target.closest(".access-remove");
    if (!button) return;
    try {
      setImportStatus("Removendo acesso...", "busy");
      await withLoading("Removendo acesso...", () => revokeFamilyAccess({
        email: button.dataset.email || "",
        familyUid: button.dataset.familyUid || "",
      }));
      setImportStatus("Acesso removido.", "ok");
    } catch (error) {
      setImportStatus(firebaseErrorMessage(error), "error");
    }
  });
  els.addDutyButton?.addEventListener("click", () => openDutyModal(null));
  els.dutyForm?.addEventListener("submit", submitDutyForm);
  els.cancelDutyButton?.addEventListener("click", closeDutyModal);
  els.deleteDutyButton?.addEventListener("click", () => {
    if (state.editingDutyId) {
      deleteDutyById(state.editingDutyId);
      setImportStatus("Item excluído. Publique para atualizar a família.", "ok");
    }
    closeDutyModal();
  });
  els.dutyModal?.addEventListener("click", (event) => {
    if (event.target === els.dutyModal) closeDutyModal();
  });
  els.dutyEditorList?.addEventListener("click", (event) => {
    const editButton = event.target.closest(".duty-edit");
    const deleteButton = event.target.closest(".duty-delete");
    if (editButton) {
      const duty = state.duties.find((item) => item.id === editButton.dataset.dutyId);
      if (duty) openDutyModal(duty);
    } else if (deleteButton) {
      if (deleteDutyById(deleteButton.dataset.dutyId)) {
        setImportStatus("Item excluído. Publique para atualizar a família.", "ok");
      }
    }
  });
  els.prevMonth.addEventListener("click", () => shiftMonth(-1));
  els.nextMonth.addEventListener("click", () => shiftMonth(1));
  els.todayButton.addEventListener("click", goToToday);
  els.refreshButton?.addEventListener("click", refreshCurrentRoster);
  window.addEventListener("online", () => {
    updateConnectivityStatus();
    if (state.mode === "family") loadPublishedRoster({ showLoading: false });
  });
  window.addEventListener("offline", updateConnectivityStatus);
  window.addEventListener("beforeunload", (event) => {
    if (!hasUnpublishedChanges) return;
    event.preventDefault();
    event.returnValue = "";
  });
}

function init() {
  registerServiceWorker();
  initFirebase();
  const isPilotRoute = isPilotPath();
  const shared = readShareFromUrl();
  if (shared) document.body.classList.add("share-mode");
  bindEvents();

  if (firebaseEnabled() && !shared) {
    setPilotLocked(true);
    firebaseState.auth.onAuthStateChanged((user) => {
      withLoading("Carregando acesso...", () => loadFirebaseSession(user)).catch((error) => {
        console.error(error);
        setPilotLocked(true);
        setLoginMessage(firebaseErrorMessage(error));
      });
    });
    return;
  }

  if (isPilotRoute && !shared) {
    loadLocal();
    if (state.duties[0]) {
      const [year, month] = state.duties[0].date.split("-").map(Number);
      state.visibleMonth = new Date(year, month - 1, 1);
    }
    if (!hasPilotAccess()) {
      setMode("admin");
      setPilotLocked(true);
      return;
    }
    setPilotLocked(false);
    setMode("admin");
    scrollToToday({ initial: true });
    return;
  }
  setPilotLocked(false);
  setMode("family");
  if (!shared) {
    loadPublishedRosterCache();
    updateConnectivityStatus();
    loadPublishedRoster({ showLoading: false }).then(() => scrollToToday({ initial: true }));
  } else {
    scrollToToday({ initial: true });
  }
}

init();
