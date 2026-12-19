# Antigravity · Estado atual (`antigravity/retomada-e-pratica-v4`)

- **Base:** `origin/main` @ `920775e`
- **Branch:** `antigravity/retomada-e-pratica-v4`
- **SHA de código:** `cd4430e4f288f70c22dd653303915210362620ff`
- **PR compare (para `main`):** https://github.com/ronnyjd00-alt/portal_aprendizagem/compare/main...antigravity/retomada-e-pratica-v4

## Concluído
- **Retomada (`src/features/journey/recommend.ts`, `tests/journey.test.ts`):** camada pura com marcador mínimo `portal.journey.choice.v1` (só `trackId`/`worldId`/`phaseId`/`ts`, nunca respostas/SQL/nomes). Prioriza escolha recente válida, avança à próxima fase da mesma trilha após conclusão, oferece revisão ao finalizar trilha, trata JSON quebrado/storage ausente/URL externa e diferencia `assisted` ("Praticar com mais autonomia") de dominada ("Revisar algo já dominado").
- **`/desafio` (`src/Demo.tsx`):** guarda anti-duplicação (`inFlightRef` + `answeredRef`), síntese final ("O que você praticou", sem confundir `NULL` com zero), importação **lazy** de `buildCatalog()` apenas ao concluir a 2ª missão para apontar à fase real de SQL liberada + link secundário para `/aprender`.
- **Mapas (`src/features/worlds/TrackWorldPage.tsx`):** adaptador mínimo chamando `saveLastChoice()` ao abrir fase real (2 linhas).
- **`/inicio` (`src/features/home/Home.tsx`, `home.css`):** simplificada após feedback do Roni — hero compacto e calmo (sem balão concorrendo), **1 cartão principal dominante** (`Continuar →` + link discreto `Ver mapa` no retorno; 4 objetivos + link `Ou jogue a missão grátis →` no primeiro acesso), **1 única grade limpa** de `Suas trilhas` (sem chips/seções duplicadas) e **1 linha discreta** de atalhos (`Laboratório SQL`, `Mapa SQL 3D`, `Missão grátis`). Atualiza ao voltar/foco sem polling.
- **`/praticar` (`src/features/home/PracticePage.tsx`):** até 3 cartões de revisão reais (`p.review`) diferenciando apoio × domínio ou retomada segura sem bloquear progresso.
- **Intacto:** `App.tsx`, `src/features/learn/**`, `src/features/excel/**`, `src/content/**`, `src/engine/**`, `src/lab/**`, `map3d`, `package.json`, CI e `memoria/**`.

## Rotas verificadas
- `/desafio`, `/inicio` (primeiro acesso + retorno Excel com fixture), `/praticar`, `/mundo/:trackId` (registro de escolha).

## Evidências
- **Vitest:** `34/34` arquivos, **`571/571` testes PASS** (incluindo `tests/journey.test.ts` `6/6`).
- **Build & Bundle:** `tsc --noEmit && vite build` verde (`1253` módulos); `check-bundle.mjs` **`494.3 KB raw | 163.5 KB gzip`** (limite `200 KB`).
- **Chunks:** `recommend` `4.87 kB` / `1.85 kB` gzip; `Demo` `10.65 kB` / `4.16 kB` gzip; `Home` `8.10 kB` / `3.02 kB` gzip; `PracticePage` `3.07 kB` / `1.28 kB` gzip.
- **Chrome headless (emulação, não aparelho físico):**
  - `/desafio` frio: `14` reqs, `315.76 KB`, **`0`** cargas pesadas (`catalog`, `sql-wasm`, `SqlMap3DPage`, `.glb`, `three`).
  - Fluxo A (`/desafio` erro → acerto → biblioteca → conclusão): `hasSummary: true`, `ctaHref: "/trilha/sql/mapa?mundo=1&fase=sql-w1-p01"`, `hasCatalogLink: true`.
  - Fluxo B (`/inicio` novo, fixture): `hasGoalHeading: true`, `4` cards de objetivo, `overflowX: 0`.
  - Fluxo C (`/inicio` retorno Excel, fixture `x1-total`): `prioritizesExcel: true`, próxima fase `Média dos dias abertos`, `6` chips rápidos, `overflowX: 0`.
  - `320×568`, `360×800`, `390×844`, `800×360`, `1366×768`: `0` overflow X, `0` erros console/JS.
- **Capturas (4 PNGs):** `handoffs/antigravity/capturas/v4-{desafio-conclusao-390x844,home-objetivo-360x800,home-retomada-excel-390x844,home-retomada-1366x768}.png`.

## Limitações
- Testes em Chrome headless emulado (não aparelho físico Android/iOS).
- Retorno de `/inicio` com Excel e perfil novo validados com fixtures locais de `localStorage` (sem alterar progresso real).
- Não publicado (apenas branch remota `antigravity/retomada-e-pratica-v4`). Possível conflito mínimo só se Claude editar `TrackWorldPage.tsx` (2 linhas adicionadas).

## Próximo passo
- Codex revisar e integrar `antigravity/retomada-e-pratica-v4` na `main`.
