# Migração para o SDK modular do Firebase (branch `firebase-modular`)

**Status:** implementada e validada por *smoke test* no navegador. **Não deployada** — precisa
de validação dos fluxos reais (auth/publicação/PDF) antes de ir para produção. Ver checklist abaixo.

## O que mudou

Antes, os 2 HTML carregavam 4 scripts **compat** do gstatic (app/auth/firestore/functions).
Agora carregam **um único bundle same-origin** `frontend/firebase-bundle.js`, gerado com o
**SDK modular v9+** empacotado pelo esbuild (tree-shaking).

- `web-src/firebase-entry.js` — fonte: importa só o que o app usa do SDK modular e expõe uma
  **fachada em `window.firebase`** com exatamente a fatia da API compat que o `app.js` consome.
- `frontend/firebase-bundle.js` — artefato buildado (commitado, para o deploy não precisar do build).
- `app.js` **não foi alterado** — por isso os 57 testes continuam intactos.
- Service worker v27 precacheia o bundle (offline no primeiro load); removido o cache do gstatic.

## Por que a fachada (e não reescrever o app.js)

O `app.js` (2.200 linhas) mistura lógica pura (parser/calendário/render — coberta por testes que
rodam via `vm` sandbox) com o *glue* do Firebase. Reescrever para `import`s ESM quebraria o harness
de testes. A fachada isola a mudança na camada do SDK: superfície coberta (verificada):
`initializeApp/apps/app().functions()`, `auth()` + `GoogleAuthProvider` + email/Google/reset,
`firestore()` collection/doc/get/set + snapshot `.exists/.data()/.forEach`, `httpsCallable`,
e persistência offline via `persistentLocalCache` (multi-aba).

## Ganho de tamanho

| | compat (antes) | modular (agora) |
|---|---|---|
| Firebase JS transferido | ~155 KB gz (4 arquivos) | **~128 KB gz** (1 arquivo) |
| Requisições | 4 (cross-origin gstatic) | 1 (same-origin, precacheada) |

Redução de ~17% gz. **Menor que os 60–70% estimados no review** porque a camada de
**persistência offline** do Firestore (que queremos manter) é o maior pedaço e não é removível
por tree-shaking. O ganho extra real vem de: 1 request em vez de 4 e precache no SW (repeat
visits/offline servem do disco).

> Aviso de console conhecido (cosmético): o Firestore 10.14.1 emite
> `enableMultiTabIndexedDbPersistence() will be deprecated…` ao usar `persistentMultipleTabManager`.
> A persistência funciona; o aviso some em versões mais novas do SDK.

### Se o objetivo for FCP/LCP no primeiro paint
O maior lever seria **carregar o Firestore sob demanda** (a tela de login só precisa de `auth`).
Isso exige tornar `firebaseState.db/functions` assíncronos no `app.js` (mudança maior, não feita aqui).

## Como reconstruir o bundle

```bash
npm install                 # instala firebase + esbuild (devDeps) — ~150 MB em node_modules
npm run build:firebase      # gera frontend/firebase-bundle.js
```
`build:firebase` **não** está no `predeploy` de propósito (o bundle é commitado; o deploy não
precisa reinstalar dependências). Rode-o manualmente sempre que mexer em `web-src/firebase-entry.js`,
e bumpe a versão (`?v=` nos 2 HTML + `CACHE_NAME`/`?v=` no service worker, juntos).

## Checklist de validação ANTES de mergear/deployar

Rodar contra o Firebase real (ou o emulador `firebase emulators:start`):
- [ ] Login família por email/senha, Google, e "Esqueci minha senha".
- [ ] Login piloto (`/piloto/`) e bloqueio de conta não-piloto.
- [ ] Importar PDF (callable `extractRosterPdf`) e publicar escala (write em `rosters/{mes}`).
- [ ] Liberar/remover familiar (callables) e o familiar ver a escala.
- [ ] Offline: abrir online uma vez, cortar a rede, recarregar → escala aparece do cache.
- [ ] `npm run predeploy` verde (checks + 57 testes).

## Deploy (após validar)

```bash
git checkout main && git merge firebase-modular
npm run predeploy
firebase deploy --only hosting        # functions/rules/indexes não mudaram nesta branch
```
