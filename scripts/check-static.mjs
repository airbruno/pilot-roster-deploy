import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frontendRoot = path.join(repoRoot, "frontend");

const requiredFiles = [
  "index.html",
  "piloto/index.html",
  "app.js",
  "styles.css",
  "manifest.webmanifest",
  "service-worker.js",
  "icons/app-icon.svg",
  "icons/app-icon-maskable.svg",
  "config.js",
  "bootstrap.js",
  "firebase-v47/core.js",
  "firebase-v47/chunks/chunk.js",
  "firebase-v47/chunks/firebase-data-entry.js",
];

for (const file of requiredFiles) {
  await access(path.join(frontendRoot, file));
}

const appCheck = spawnSync("node", ["--check", path.join(frontendRoot, "app.js")], {
  encoding: "utf8",
});
if (appCheck.status !== 0) {
  process.stderr.write(appCheck.stderr || appCheck.stdout);
  process.exit(appCheck.status || 1);
}

const serviceWorkerCheck = spawnSync("node", ["--check", path.join(frontendRoot, "service-worker.js")], {
  encoding: "utf8",
});
if (serviceWorkerCheck.status !== 0) {
  process.stderr.write(serviceWorkerCheck.stderr || serviceWorkerCheck.stdout);
  process.exit(serviceWorkerCheck.status || 1);
}

const rootHtml = await readFile(path.join(frontendRoot, "index.html"), "utf8");
const pilotHtml = await readFile(path.join(frontendRoot, "piloto/index.html"), "utf8");
const css = await readFile(path.join(frontendRoot, "styles.css"), "utf8");
const serviceWorker = await readFile(path.join(frontendRoot, "service-worker.js"), "utf8");

// Versionamento derivado do service worker: uma unica fonte de verdade.
// O SW define CACHE_NAME e ?v=NN nos assets; os HTML devem referenciar o mesmo ?v=NN.
const cacheNameMatch = serviceWorker.match(/CACHE_NAME\s*=\s*"([^"]+)"/);
const assetVersionMatch = serviceWorker.match(/app\.js\?v=(\d+)/);
const cacheName = cacheNameMatch ? cacheNameMatch[1] : "";
const assetVersion = assetVersionMatch ? assetVersionMatch[1] : "";

const checks = [
  [rootHtml.includes('id="pilotLogin"'), "index.html precisa conter a tela de login"],
  [pilotHtml.includes('id="pilotLogin"'), "piloto/index.html precisa conter a tela de login"],
  [!rootHtml.includes("user-scalable=no"), "index.html nao deve bloquear zoom (acessibilidade)"],
  [!pilotHtml.includes("user-scalable=no"), "piloto/index.html nao deve bloquear zoom (acessibilidade)"],
  [rootHtml.includes("viewport-fit=cover"), "index.html precisa respeitar safe area do PWA"],
  [pilotHtml.includes("viewport-fit=cover"), "piloto/index.html precisa respeitar safe area do PWA"],
  [Boolean(cacheName), "service-worker.js precisa definir CACHE_NAME"],
  [Boolean(assetVersion), "service-worker.js precisa versionar os assets com ?v=NN"],
  [serviceWorker.includes(`/app.js?v=${assetVersion}`), "service-worker.js precisa versionar app.js"],
  [rootHtml.includes(`bootstrap.js?v=${assetVersion}`), "index.html precisa referenciar o bootstrap na versao do service worker"],
  [pilotHtml.includes(`bootstrap.js?v=${assetVersion}`), "piloto/index.html precisa referenciar o bootstrap na versao do service worker"],
  [rootHtml.includes(`styles.css?v=${assetVersion}`), "index.html precisa referenciar o styles.css na versao do service worker"],
  [pilotHtml.includes(`styles.css?v=${assetVersion}`), "piloto/index.html precisa referenciar o styles.css na versao do service worker"],
  [rootHtml.includes('id="googleLoginButton"'), "index.html precisa conter login com Google"],
  [pilotHtml.includes('id="googleLoginButton"'), "piloto/index.html precisa conter login com Google"],
  [rootHtml.includes('id="passwordAccessButton"'), "index.html precisa conter acesso sem Google"],
  [pilotHtml.includes('id="passwordAccessButton"'), "piloto/index.html precisa conter acesso sem Google"],
  [rootHtml.includes('id="resetPasswordButton"'), "index.html precisa conter recuperacao de senha"],
  [pilotHtml.includes('id="resetPasswordButton"'), "piloto/index.html precisa conter recuperacao de senha"],
  [rootHtml.includes('id="profileMenu"'), "index.html precisa conter menu de perfil"],
  [pilotHtml.includes('id="profileMenu"'), "piloto/index.html precisa conter menu de perfil"],
  [rootHtml.includes('id="familyCreatedModal"'), "index.html precisa conter modal de conta familiar criada"],
  [pilotHtml.includes('id="familyCreatedModal"'), "piloto/index.html precisa conter modal de conta familiar criada"],
  [!rootHtml.includes('id="upcomingDays"'), "index.html nao deve conter visão de próximos dias"],
  [!pilotHtml.includes('id="upcomingDays"'), "piloto/index.html nao deve conter visão de próximos dias"],
  [rootHtml.includes('src="config.js"'), "index.html precisa carregar config.js"],
  [pilotHtml.includes('src="../config.js"'), "piloto/index.html precisa carregar ../config.js"],
  [rootHtml.includes('rel="manifest"'), "index.html precisa carregar o manifest"],
  [pilotHtml.includes('rel="manifest"'), "piloto/index.html precisa carregar o manifest"],
  [rootHtml.includes('href="/piloto/"'), "index.html precisa apontar para /piloto/"],
  [pilotHtml.includes('href="/"'), "piloto/index.html precisa apontar para o portal da família"],
  [pilotHtml.includes('/bootstrap.js'), "piloto/index.html precisa carregar o bootstrap compartilhado"],
  [css.includes(".today-fab"), "styles.css precisa conter o botao Hoje"],
  [css.includes(".google-login"), "styles.css precisa conter estilo do login Google"],
  [css.includes(".password-login-panel"), "styles.css precisa conter painel de acesso sem Google"],
  [css.includes(".profile-menu"), "styles.css precisa conter menu de perfil"],
  [css.includes(".modal-overlay"), "styles.css precisa conter modal"],
  [css.includes(".login-screen"), "styles.css precisa conter estilos do login"],
  [css.includes("grid-template-columns: 42px minmax(0, 1fr) 42px"), "seletor de mes precisa manter tres colunas no mobile"],
  [rootHtml.includes('id="nowCard"'), "index.html precisa conter o cartao Agora"],
  [pilotHtml.includes('id="nowCard"'), "piloto/index.html precisa conter o cartao Agora"],
  [rootHtml.includes('id="dutyModal"'), "index.html precisa conter o editor manual de itens"],
  [pilotHtml.includes('id="dutyModal"'), "piloto/index.html precisa conter o editor manual de itens"],
  [serviceWorker.includes("/firebase-v47/core.js"), "service-worker.js precisa precachear o nucleo Firebase"],
  [!serviceWorker.includes('  "/firebase-v47/chunks/firebase-data-entry.js"'), "modulo de dados Firebase deve ser carregado somente apos login"],
  [!rootHtml.includes("gstatic.com/firebasejs"), "index.html nao deve mais carregar o SDK compat do gstatic"],
  [!pilotHtml.includes("gstatic.com/firebasejs"), "piloto/index.html nao deve mais carregar o SDK compat do gstatic"],
  [rootHtml.includes('id="refreshButton"'), "index.html precisa conter atualizacao manual"],
  [pilotHtml.includes('id="refreshButton"'), "piloto/index.html precisa conter atualizacao manual"],
  [rootHtml.includes('id="syncBanner"'), "index.html precisa conter estado de sincronizacao"],
  [pilotHtml.includes('id="syncBanner"'), "piloto/index.html precisa conter estado de sincronizacao"],
  [rootHtml.includes('/icons/app-icon-180.png'), "index.html precisa conter apple-touch-icon PNG"],
  [serviceWorker.includes("self.skipWaiting()"), "service-worker.js precisa ativar atualizacoes automaticamente"],
];

const failures = checks.filter(([ok]) => !ok).map(([, message]) => message);
if (failures.length) {
  console.error("Falhas no check estatico:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log("Check estatico aprovado.");
