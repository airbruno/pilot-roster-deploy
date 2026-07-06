# Review Geral — Escala do Piloto para Família

Data: 06/07/2026 · Escopo: `pilot-roster-deploy` (app em produção via Firebase Hosting)

> **Nota importante sobre a premissa do review:** o prompt descrevia a stack como
> React + TypeScript + Vite + Tailwind + IndexedDB. O projeto real é **JavaScript
> vanilla (sem framework), CSS próprio, localStorage** — e **já está migrado para
> Firebase** (Hosting + Auth + Firestore + Cloud Functions). A pasta
> `pilot-schedule-app/` é o protótipo antigo local; `pilot-roster-deploy/` é a versão atual.
> As seções 4 e 5 foram adaptadas a essa realidade.

---

## 1. Resumo executivo

O app está funcional e bem encaminhado: parser de roster iFlight Neo robusto, regras
de segurança do Firestore corretas, escape de HTML consistente (sem XSS encontrado),
boa visualização de jornadas no calendário. Os maiores riscos encontrados:

1. **`npm run sync:frontend` sobrescreve a versão nova com o protótipo antigo** — a
   direção da cópia (`pilot-schedule-app` → `frontend/`) ficou invertida em relação ao
   fluxo real de desenvolvimento. Rodar esse script hoje destrói meses de evolução.
2. **Índice de collection group ausente** em `firestore.indexes.json` — a function
   `claimFamilyAccess` faz `collectionGroup("familyInvites").where("email", "==", …)`,
   que exige índice com escopo COLLECTION_GROUP. Se ele não foi criado manualmente no
   console, o vínculo automático familiar→piloto falha silenciosamente. **Corrigido**
   (adicionado ao `firestore.indexes.json`; requer `firebase deploy --only firestore:indexes`).
3. **Mês visível default fixo em junho/2026** no código — confirmado em teste manual:
   família que abre link compartilhado vê 30 dias de "Sem dados" até clicar em "Hoje".
4. **~85% do JavaScript baixado é o SDK compat do Firebase** (155 KB gz / 523 KB raw),
   principal causa do LCP de 3,4 s no mobile. **Mitigado** para revisitas (cache no
   service worker), mas a solução definitiva é o SDK modular.

Foi criada uma suíte de regressão com **44 testes** (`npm test`), integrada ao
`predeploy`. Todos passam.

---

## 2. Bugs e falhas encontrados

| # | Severidade | Achado | Status |
|---|-----------|--------|--------|
| 1 | **Alta** | `sync:frontend` copia o protótipo antigo por cima do frontend atual (drift confirmado por diff: o protótipo não tem login Google, perfil, modal etc.) | ⚠️ Aberto — recomendo inverter a direção ou remover o script e aposentar `pilot-schedule-app/` |
| 2 | **Alta*** | Falta índice COLLECTION_GROUP para `familyInvites.email`; `claimFamilyAccess` pode falhar silenciosamente (erro só em `console.error`) | ✅ Corrigido em `firestore.indexes.json` (deploy pendente). *Alta se o índice não existir no console |
| 3 | **Média** | Datas impossíveis aceitas (`31/02/2026` virava `2026-02-31`): item entrava no resumo do mês mas nunca aparecia no calendário — inconsistência silenciosa | ✅ Corrigido (`parseDate` valida calendário real) |
| 4 | **Média** | `saveLocal()` sem try/catch: localStorage cheio (QuotaExceeded) abortava a importação no meio | ✅ Corrigido |
| 5 | **Média** | SDKs do Firebase (gstatic) não eram cacheados pelo service worker: sem rede, o app caía no modo legado de token em vez do fluxo Firebase | ✅ Corrigido (cache stale-while-revalidate p/ gstatic) |
| 6 | **Média** | `state.visibleMonth` default fixo `new Date(2026, 5, 1)` (junho/2026) — visão via `?share=` e piloto sem escala abrem num mês errado para sempre | ⚠️ Aberto — trocar por `new Date()` (mês atual) |
| 7 | **Média** | Não há UI para criar/editar/excluir um item individual (`addDuty` existe mas nada o chama). Qualquer erro do parser obriga reimportar o PDF inteiro | ⚠️ Aberto — gap funcional |
| 8 | **Média** | `user-scalable=no` + `maximum-scale=1` bloqueiam zoom (WCAG 1.4.4); o `check:static` chega a **exigir** isso | ⚠️ Aberto — remover e ajustar o check |
| 9 | **Média-baixa** | Corrida ao trocar de mês rápido: `loadFirebaseRoster` lê `monthKey(state.visibleMonth)` **depois** de um `await`; cliques rápidos em ‹/› podem gravar cache/duties do mês errado | ⚠️ Aberto — capturar o mês no início e descartar respostas obsoletas |
| 10 | **Baixa** | Resumo conta **itens**, não **dias** (2 sobreavisos no mesmo dia = "Sobreavisos: 2") | ⚠️ Aberto — decidir semântica |
| 11 | **Baixa** | Horários inválidos (`25:00`, `12:75`) passavam por `normalizeTime` | ✅ Corrigido |
| 12 | **Baixa** | Folga sem horário explícito (linha `DO GRU` sem `00:00 23:59`) é descartada pelo parser | ⚠️ Aberto (descoberto pela suíte) |
| 13 | **Baixa** | Versionamento manual triplo (`?v=` nos 2 HTML + `CACHE_NAME` + literal no `check:static`) — fácil de esquecer um dos três | ⚠️ Aberto (nesta revisão: v43/v25 já bumpados por causa das mudanças no app.js/SW) |
| 14 | **Baixa** | Tela de login sem landmark `main` (Lighthouse a11y) | ⚠️ Aberto |
| 15 | **Baixa** | `extractRosterPdf`: base64 infla o PDF em ~33% (20 MB → ~27 MB), perto do limite de 32 MB do callable v2; considerar upload via Storage se PDFs grandes forem reais | ⚠️ Aberto |

Não encontrado: XSS (escape consistente, verificado por teste), problemas nas regras
do Firestore (família só lê pilotos com `familyAccess`; invites só o piloto lê;
`users` só altera o próprio `name`). A API key no `config.js` é pública por design no
Firebase (a segurança vem das rules) — ok.

---

## 3. Suíte de testes de regressão

Novo diretório `tests/` (roda em Node puro, sem dependências, mesma técnica de
sandbox `vm` dos checks existentes):

| Arquivo | Cobre |
|---|---|
| `tests/harness.mjs` | Carrega `frontend/app.js` num sandbox com DOM/localStorage falsos, relógio congelável e injeção de falha de quota |
| `tests/validation.test.mjs` | Datas inválidas/impossíveis, horários fora do relógio, normalização de duty, mapeamento de tipos, escape de HTML |
| `tests/parser.test.mjs` | PDF malformado/binário, JSON, CSV, linha compacta iFlight, códigos Neo (DR/VC/SICK/WEB/HSBE/ASB), duplicatas, voo overnight, cabeçalhos ignorados |
| `tests/import-flows.test.mjs` | Importar → reimportar (não duplica) → reimportar corrigido (substitui só o mês) → multi-mês, persistência local, avisos de importação |
| `tests/storage.test.mjs` | localStorage corrompido, quota cheia, roundtrip do payload de share com acentos, chave de cache por piloto+mês |
| `tests/calendar.test.mjs` | 31 dias renderizados, destaque de "hoje", status do dia (voando/folga/sobreaviso/reserva), dia inativo entre voos, resumo × calendário, estado vazio, injeção de HTML |

Como rodar:

```bash
npm test              # 44 testes
npm run predeploy     # checks antigos + testes (agora incluído)
```

---

## 4. UX/UI — sugestões priorizadas

**Pontos fortes:** visual limpo e legível no mobile; jornadas com apresentação/fim e
"(+1)" para virada de dia; dia atual destacado; FAB "Hoje"; feedback de importação
com resumo e avisos; estados offline com mensagem explicativa.

### Rápidas (menos de 1h cada)
1. **Mês inicial = mês atual** (bug #6) — é a fricção nº 1 da família.
2. **Subir "Atualizado em …" + estado de sync para o cabeçalho** da visão família —
   hoje está no rodapé, depois de 31 cartões; "mudou algo?" é a pergunta principal da família.
3. **Permitir zoom** (remover `user-scalable=no`) e ajustar o `check:static`.
4. **Diferenciar as cores de Sobreaviso e Reserva** — hoje são dois laranjas quase iguais.
5. Ocultar o botão "Sair" no modo `?share=` (não há sessão para sair).

### Médias (meio dia – 1 dia)
6. **Cartão "Agora"** no topo da visão família: status neste momento ("Voando LA3000
   CGH→BSB, pousa 07:50") + próximo compromisso. Os dados já existem no estado.
7. **Indicador "escala atualizada desde sua última visita"** — comparar `meta.updatedAt`
   com o último visto salvo em localStorage; badge no topo.
8. Colapsar sequências de dias "Sem dados" num único bloco.
9. `<button type="submit">` explícito + `aria-busy` nos botões de ação durante loading.

### Maiores (retrabalho)
10. **Edição manual de itens** (criar/editar/excluir duty) — resolve o bug #7 e reduz
    dependência da perfeição do parser.
11. **Notificação push (FCM) quando o piloto publica** — encaixa no objetivo do produto
    (família saber que mudou sem abrir o app).

---

## 5. Performance

Medições (Lighthouse mobile headless, cold load, tela de login):

| Métrica | Valor |
|---|---|
| Performance score | **0.88** |
| FCP | 2,6 s |
| LCP | 3,4 s |
| TBT | 0 ms |
| CLS | 0 |

Composição do payload JS (gzip em trânsito):

| Recurso | gz | raw |
|---|---|---|
| firebase-firestore-compat | 102 KB | 344 KB |
| firebase-auth-compat | 40 KB | 139 KB |
| firebase-app-compat | 10 KB | 32 KB |
| firebase-functions-compat | 3 KB | 8 KB |
| **app.js + styles.css (próprios)** | **24 KB** | **97 KB** |

→ ~85% do JS é SDK compat do Firebase; é ele que segura o LCP (os 4 scripts são
síncronos e vêm da rede a cada visita nova).

**Aplicado nesta revisão:** cache dos SDKs gstatic no service worker
(stale-while-revalidate). Cold load não muda (Lighthouse limpa storage), mas
**revisitas e uso offline passam a servir os 523 KB do disco** — que é o caso real da
família checando o app todo dia.

**Recomendado (maior impacto → menor):**
1. Migrar do SDK *compat* para o **SDK modular v9+ com bundler** (corte estimado de
   60–70% do JS do Firebase; Firestore modular ainda é o maior pedaço).
2. Carregar `firestore`/`functions` sob demanda (a tela de login só precisa de `auth`).
3. `defer` nos scripts + skeleton do calendário para melhorar FCP percebido.
4. Ícones PNG 192/512 no manifest (alguns launchers Android não aceitam só SVG).

---

## 6. Stack e "migração para Firebase"

**Você já migrou.** O app atual não usa IndexedDB em lugar nenhum (o local é
localStorage) e já roda Auth + Firestore + Functions + Hosting. Avaliação honesta do
que existe:

- **Valeu a pena?** Sim para este produto: multiusuário (piloto ↔ família), sync entre
  aparelhos e auth pronta são exatamente o que Firebase dá de graça. Manter backend
  próprio (o `backend/server.py` legado) só para extrair PDF não se justifica.
- **Custo:** Spark cobre Hosting/Auth/Firestore neste volume (1 piloto + família ≈
  dezenas de leituras/dia). Functions exige Blaze, mas o uso real (~poucas invocações
  de PDF/mês) fica em centavos. Risco de custo ≈ zero no padrão de uso atual.
- **Vendor lock-in:** moderado e aceitável. O modelo de dados é simples (3 coleções);
  o parser e a renderização são JS puro portável. Um export JSON mensal do Firestore
  (função agendada ou `firebase firestore:export`) elimina o risco prático.
- **Offline-first:** é o ponto fraco atual — ver seção 7.
- **React/Vite/Tailwind:** não recomendo adotar agora. 2.100 linhas de JS vanilla
  estão no limite do gerenciável, mas a reescrita não paga o custo enquanto o produto
  é um calendário read-mostly. Se a edição manual de duties (item 10 da UX) crescer,
  aí sim considere Vite + framework leve (Preact/Svelte) junto com a migração ao SDK modular.

**Plano incremental (do que falta), em ordem:**
1. `firebase deploy --only firestore:indexes` (índice novo) + deploy do SW v25.
2. Ativar persistência offline do Firestore (1 linha no compat: `firebase.firestore().enablePersistence({synchronizeTabs:true})`).
3. Aposentar `pilot-schedule-app/` e `backend/` (ou marcar como legado) e remover `sync:frontend`.
4. Migrar compat → SDK modular com bundler (pode ser esbuild/Vite só como bundler, sem framework).
5. Avaliar extração de PDF no cliente com pdf.js (elimina a Function do caminho crítico do piloto, PDF nunca sai do aparelho — bônus de privacidade; a Function vira fallback).

---

## 7. Plano PWA offline

Estado atual: app shell precacheado (v25), navegação network-first com fallback,
escala da família cacheada em localStorage **por mês visitado**, SDKs gstatic agora
cacheados. Funciona offline para "ver a última escala do mês corrente". Lacunas:
meses não visitados não existem offline; Firestore sem persistência; atualização do
SW é manual-frágil (tripla versão).

**Fase 1 — consolidar o que existe (rápido):**
- Deploy do SW v25 (cache gstatic) — feito no código.
- Ativar `enablePersistence()` do Firestore: substitui o cache caseiro de localStorage
  como fonte offline, com sync automático ao reconectar; o cache caseiro vira fallback.
- Pré-carregar mês atual + próximo no login da família (2 leituras) para o offline
  cobrir a virada de mês.

**Fase 2 — sincronização e atualização:**
- Trocar o versionamento manual (`?v=`, `CACHE_NAME`) por hash de conteúdo gerado por
  script de build (ou Workbox `precacheAndRoute`), mantendo o fluxo "Atualizar app" existente.
- Piloto offline: importação/edição já fica em localStorage; adicionar fila de
  "publicação pendente" que reenvia no evento `online` (com aviso visual "publicação
  pendente de rede"). Com persistência do Firestore ativa, o próprio SDK enfileira o
  `set()` — basta manter o aviso de estado.
- Tratar `auth` offline: com SDK persistido, `onAuthStateChanged` resolve do cache;
  testar o caminho de primeira visita offline (mostrar mensagem clara em vez de spinner).

**Fase 3 — notificação de mudança:**
- FCM na publicação (Function `onDocumentWritten` em `rosters/{month}` → push para a
  família) + badge "nova escala" no app. Fecha o ciclo "família sabe que mudou sem abrir o app".

---

## Alterações feitas nesta revisão

- `frontend/app.js`: validação de data real em `parseDate`, faixa de relógio em
  `normalizeTime`, try/catch em `saveLocal`.
- `frontend/service-worker.js`: cache stale-while-revalidate para `www.gstatic.com`;
  `CACHE_NAME` → v25.
- `frontend/index.html`, `frontend/piloto/index.html`: assets `?v=43`.
- `firestore.indexes.json`: fieldOverride COLLECTION_GROUP para `familyInvites.email`.
- `scripts/check-static.mjs`: literal do cache atualizado para v25.
- `package.json`: script `test` + testes no `predeploy`.
- `tests/` (novo): harness + 5 arquivos, 44 testes.

Validação final: `npm run predeploy` verde (4 checks legados + 44 testes).

---

## Implementação completa + deploy (06/07/2026)

Segunda rodada: implementados todos os itens de bug/UX/UX-maior e Firebase offline,
com testes, e **deploy em produção** (`pilot-roster-8e474`).

### Correções de bug aplicadas
- **#6** `visibleMonth` agora inicia no mês atual (`new Date(...)`); o link `?share=` também
  abre no mês da escala compartilhada.
- **#9** race de troca rápida de mês resolvida com token de sequência (`rosterLoadSeq`):
  respostas obsoletas do Firestore são descartadas antes de aplicar ao estado.
- **#10** o resumo (Folgas/Reservas/Sobreavisos) conta **dias distintos**, não itens.
- **#12** folga do dia inteiro sem horário (`DO GRU`) deixou de ser descartada pelo parser.
- **#13** versionamento consolidado: `check:static` deriva a versão do `service-worker.js`
  e valida que os HTML referenciam o mesmo `?v=NN` — some a manutenção tripla manual.
- **#14** landmark `main` na tela de login (`role="main"`) → Lighthouse a11y 90 → **100**.

### UX
- **Cartão "Agora"** no topo: status atual do piloto (voando/folga/sobreaviso/reserva/próximo
  compromisso) + "Atualizado em …" no topo (não mais só no rodapé).
- **Badge "Escala atualizada"** comparando `updatedAt` com o último visto (por piloto), some
  6 s após visto; nunca aparece no modo `?share=`.
- **Cores distintas** Sobreaviso (âmbar) × Reserva (teal, nova var `--teal`).
- **Colapso** de corridas de 2+ dias sem programação ("15–31 de julho · 17 dias sem programação").
- **Modo share** esconde "Sair"/perfil; `aria-busy` no body durante loading; zoom liberado.

### Edição manual de escala (#7)
- Novo painel "Ajustar manualmente" (modo piloto) lista os itens do mês com Editar/Excluir.
- Modal com validação (data obrigatória, horários `HH:MM`), criando/editando/excluindo duties
  no estado local; publicação continua pelo botão "Publicar mudanças".

### Firebase offline
- `enableFirestoreOffline()` ativa `enablePersistence({ synchronizeTabs: true })` — última
  escala disponível sem rede e reenvio automático de escritas pendentes ao reconectar.
- Service worker (v26) já cacheia os SDKs gstatic (rodada anterior).

### Limpeza
- Removido o script perigoso `sync:frontend` e o arquivo; protótipo `pilot-schedule-app`
  marcado como aposentado no `scripts/README.md`.
- Índice COLLECTION_GROUP de `familyInvites.email` deployado.

### Testes
- Suíte expandida para **57 testes** (`npm test`), incluindo `tests/editor.test.mjs` (editor
  manual) e novos casos de colapso, cartão Agora, resumo por dias, freshness e mês default.

### Métricas (Lighthouse)
| | Antes (localhost estático) | Depois (produção real) |
|---|---|---|
| Acessibilidade | 90 | **100** |
| Best practices | 100 | **100** |
| Performance | 88 | 74* |
| CLS / TBT | 0 / 0 | 0 / 0 |

\* medido contra a URL de produção (rede real + conexão Firebase + SDK compat), não
comparável ao 88 de localhost servindo estático sem Firebase. O gargalo continua sendo o
SDK **compat** do Firebase (~155 KB gz); a migração para o SDK modular segue como próximo
passo de maior impacto (deferida por ser reescrita de alto risco que exigiria bundler).

### Deploy
```
firebase deploy --only hosting,firestore:rules,firestore:indexes  → OK
```
- Hosting URL: https://pilot-roster-8e474.web.app
- `functions/index.js` não foi alterado → deploy de functions não foi necessário.

### Ainda deferido (rationale)
- **SDK modular do Firebase**: reescrita de alto risco (troca dos `<script>` compat por
  bundler); adiada para não arriscar o app em produção nesta rodada.
- **Push FCM na publicação**: exige credenciais FCM, permissão de push e função de mensageria;
  não validável/deployável com segurança aqui.
- **Upload de PDF via Storage** (#15) e semântica adicional de resumo: baixa prioridade.
