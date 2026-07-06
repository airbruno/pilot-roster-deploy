# Automacoes do projeto

Comandos principais:

```bash
npm run check:static
npm run check:parser
npm run check:journeys
npm run check:functions
npm test
npm run check:visual
npm run predeploy
```

- `check:static`: valida arquivos obrigatorios, sintaxe do JS e pontos criticos do HTML/CSS. O versionamento (`CACHE_NAME` + `?v=NN`) e derivado do `service-worker.js`: basta atualizar o SW e os `?v=` dos HTML na mesma versao.
- `check:parser`: valida siglas e tipos relevantes do parser da escala.
- `check:journeys`: valida agrupamento de multiplas jornadas no mesmo dia.
- `check:functions`: valida sintaxe das Cloud Functions Firebase.
- `test`: suite de regressao (`tests/*.test.mjs`) com validacao, parser, importacao, storage, calendario e editor manual.
- `check:visual`: sobe um servidor estatico temporario e gera screenshot mobile em `artifacts/family-mobile.png`.
- `predeploy`: executa os checks determinísticos + `npm test` antes de publicar.

> O prototipo antigo em `outputs/pilot-schedule-app` foi aposentado. A pasta de deploy
> `frontend/` e agora a unica fonte de verdade; o antigo `sync:frontend` foi removido para
> evitar sobrescrever o frontend atual com a versao legada.

Se o app local ja estiver aberto, o teste visual pode reutilizar a URL existente:

```bash
VISUAL_URL=http://localhost:4173/ npm run check:visual
```

Observacao: em ambientes sandbox, abrir porta local ou iniciar Chrome pelo script pode ser bloqueado. No terminal normal do Mac, o comando deve rodar sem essa restricao.
