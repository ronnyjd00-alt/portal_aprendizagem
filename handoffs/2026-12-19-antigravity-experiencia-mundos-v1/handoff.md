# Handoff — Experiência Visual & 6 Mundos (`antigravity/experiencia-mundos-v1`)

- **Base:** `origin/main` @ `a73892d`
- **Branch:** `antigravity/experiencia-mundos-v1`
- **PR compare (para `main`):** https://github.com/ronnyjd00-alt/portal_aprendizagem/compare/main...antigravity/experiencia-mundos-v1
- **Preservados intactos:** motores de exercícios (`src/features/excel/engine.ts`, `missions.ts`, `progress.ts`, `ExcelLab.tsx`), conteúdo SQL (`src/content/**`), validadores, `src/lab/**`, `src/engine/**` e `package.json` (zero novas dependências).

---

## 1. Auditoria inicial (Fase 1)
- **SQL:** já possuía 2 mundos 3D reais (`/trilha/sql/mapa` e `?mundo=2`), laboratório real (`/laboratorio`), 3 biomas React (`/laboratorio/mapa`) e missão gratuita (`/desafio`).
- **Excel:** já possuía 5 missões reais (`x1-total`..`x5-transferencia`) e progresso real (`portal.excel.mundo1.v1`), mas `/trilha/excel/mapa` apenas redirecionava para `/excel` e o catálogo (`TrackGrid`/`TrackPage`) não exibia o progresso real de Excel.
- **Python, Power BI, Inglês, Espanhol:** `ready: false`, sem exercícios publicados ainda.

---

## 2. Mundos implementados e conteúdo real conectado

| Trilha | Nome do mundo | Rota | Conteúdo real conectado |
|---|---|---|---|
| **SQL** | Cidade dos Dados | `/mundo/sql` (modo leve) · `/trilha/sql/mapa` (3D real) | Mundos 1 e 2 reais (`getWorld1`/`getWorld2`) + estrelas reais + atalho para `/laboratorio` |
| **Excel** | Distrito das Planilhas | `/trilha/excel/mapa` · `/mundo/excel` | **5 missões reais** (`MISSIONS`) + progresso real (`portal.excel.mundo1.v1`) + atualização automática em `focus`/`visibilitychange`/`storage`/`popstate` |
| **Python** | Laboratório Verde-Água | `/mundo/python` | Em desenvolvimento (zero fases falsas) |
| **Power BI** | Centro de Análise | `/mundo/powerbi` | Em desenvolvimento (zero fases falsas) |
| **Inglês** | Praça da Conversa | `/mundo/english` | Em desenvolvimento (zero fases falsas) |
| **Espanhol** | Paseo del Café | `/mundo/spanish` | Em desenvolvimento (zero fases falsas) |

---

## 3. Componentes e contratos de integração

### Sistema de mundos (`src/features/worlds/`)
- `contract.ts` — interface pública `WorldViewProps` (`trackId`, `worldId`, `title`, `subtitle`, `phases`, `currentPhaseId`, `onOpenPhase`, `onExit`, `theme`, `reducedMotion`, `map3dHref`, `labHref`, `emptyMessage`, `worldSwitcher`, `initialView`) + adaptadores read-only `buildSqlWorldModel`, `buildExcelWorldModel` (aceita tamanho variável de missões) e `buildEmptyWorldModel`.
- `WorldArtwork.tsx` — 6 cenários SVG inline distintos com suporte aos temas Dia e Noite.
- `WorldView.tsx` — mapa interativo + **Lista 2D acessível**, teclado (`Arrow`/`Tab`/`Enter`/`Esc`), `>= 44×44 px`, `prefers-reduced-motion` e chips opacos legíveis sobre a trilha.
- `TrackWorldPage.tsx` — rota lazy `/mundo/:trackId` e `/trilha/excel/mapa`.

### Componentes reutilizáveis de atividade (`src/features/activity/`)
- `MissionHeader`, `ObjectiveCard`, `ExerciseFrame`, `HintDrawer`, `FeedbackBanner`, `ResultPanel`, `PhaseCompleteCard` — 100% dirigidos por props, sem respostas ou dados pedagógicos embutidos.

### Tela inicial, catálogo e trilhas
- `Home.tsx` — cartão **Prática e Mundos** com acesso direto a `/laboratorio`, `/trilha/excel/mapa`, `/desafio` (missão gratuita) e `/laboratorio/mapa`.
- `TrackGrid.tsx` — faixa visual de mundo por trilha, progresso real de **SQL e Excel** e badges honestos (`Disponível · 3D + Lab`, `Disponível · 5 missões`, `Em breve`).
- `TrackPage.tsx` — exibe as 5 missões reais de Excel com progresso + link para `/trilha/excel/mapa`; mantém Mundos 1 e 2 + 3D + modo leve em SQL; oferece prévia honesta `/mundo/:id` nas trilhas em desenvolvimento.
- `App.tsx` — adicionadas somente as rotas lazy `/trilha/excel/mapa` e `/mundo/:trackId`.

---

## 4. Testes, build e performance

| Verificação | Resultado |
|---|---|
| `npx vitest run tests/worlds.test.ts tests/biomas.test.ts tests/demo.test.ts` | **17/17 PASS** |
| `npm run build` (`tsc --noEmit && vite build`) | **PASS** (`1234` módulos) |
| `node scripts/check-bundle.mjs` (limite 200 KB gzip) | **PASS** (`493.8 KB raw \| 163.3 KB gzip`) |
| `git diff --check` | **PASS** |

Peso dos novos chunks lazy (somente baixados ao abrir `/mundo/*` ou `/trilha/excel/mapa`):
- `TrackWorldPage-*.js`: `13.46 kB` raw | `5.12 kB` gzip
- `TrackWorldPage-*.css`: `5.57 kB` raw | `1.66 kB` gzip
- `contract-*.js`: `4.78 kB` raw | `2.08 kB` gzip
- `SqlMap3DPage` (`1,179.18 kB` / `324.28 kB` gzip) e `sql-wasm` (`688.28 kB` / `340.69 kB` gzip) permanecem totalmente isolados.

### Chrome headless (emulação — NÃO aparelho físico)
- Rota fria `/trilha/excel/mapa`: `20` reqs, `492.24 KB` encoded, **`0`** downloads de `.glb`, `SqlMap3DPage`, `three` ou `sql-wasm`.
- Viewports testadas: `320×568` (`excel`), `360×800` (`sql`), `390×844` (`excel`), `800×360` paisagem (`python`), `1440×900` (`excel` noite e `spanish` em desenvolvimento).
- Resultado: `0` erros de console/JS, `0` overflow horizontal, `0` botões `< 44×44 px`, `0` `<canvas>`, atualização automática de Excel `2/5` → `3/5` via evento `focus` (`excelRefresh: true`).

---

## 5. Capturas incluídas no handoff
- `capturas/excel-390x844-dia.png` (`390×844`, Distrito das Planilhas com `2/5`)
- `capturas/sql-360x800-leve.png` (`360×800`, Cidade dos Dados modo leve com Mundos 1 e 2)
- `capturas/excel-1440x900-noite.png` (`1440×900`, Distrito das Planilhas Noite com `3/5`)
- `capturas/spanish-1440x900-em-dev.png` (`1440×900`, Paseo del Café em desenvolvimento sem fases falsas)

---

## 6. Assets, licenças e limitações
- **Assets:** apenas SVG original inline (`WorldArtwork.tsx`) e o avatar local existente da Rubi (`/mascot/rubi/avatar-512.webp`, `36 KB`). Zero assets externos, zero novas dependências, zero compras.
- **Limitações honestas:**
  1. Os mundos de `src/features/worlds/` usam **SVG inline leve** (para modo sem WebGL e carregamento rápido); o **mapa 3D real** com modelos `.glb` segue disponível em `/trilha/sql/mapa` (Mundos 1 e 2). Uma versão 3D dedicada para Excel e demais trilhas é o próximo passo natural se priorizada.
  2. `ExcelLab.tsx` ainda não lê `?missao=<id>` automaticamente (a conectar pelo Codex/Claude quando desejado).
  3. Validação executada em Chrome headless emulado, não em aparelho físico Android/iOS.

---

## 7. Revisão de continuidade — Aquisição, Prática, Perfil e Cloudflare

### Melhorias implementadas
- **`src/Launch.tsx` (página de aquisição):** card **Excel na prática** agora abre diretamente `/trilha/excel/mapa` (*Distrito das Planilhas*); card **Trilha de SQL** identifica o **3D** (`/trilha/sql/mapa`); card **Mapas interativos** cita também o distrito de Excel e a Lista 2D.
- **`src/features/home/PracticePage.tsx` (prática e revisão):** ampliada de 1 botão único para atalhos claros a **SQL 3D**, **Laboratório SQL**, **Mundo Excel** e **Missão grátis (`/desafio`)**, sem exigir conhecer URLs.
- **`src/features/profile/ProfilePage.tsx` (perfil e progresso):** exibe agora o progresso real de **Missões Excel (`X/5`)** lido de `portal.excel.mundo1.v1` ao lado das lições de SQL.

### Auditoria da publicação na Cloudflare
- `public/_redirects` já contém `/*  /index.html  200` (SPA fallback correto para **Cloudflare Pages**).
- `public/_headers` já define `Cache-Control: public, max-age=31536000, immutable` para `/assets/*`, `/models/*` e `/mascot/*`.
- `.github/workflows/pages.yml` faz build em **Node 22** (`npm ci`, `npm test`, `npm run build`) e publica `dist` no **GitHub Pages** (não na Cloudflare).
- **Causa provável de falha após build na Cloudflare:** o repositório **não possui `wrangler.toml`/`wrangler.jsonc`**. Se o projeto na Cloudflare tiver sido criado como **Workers Builds** (em vez de **Cloudflare Pages** com output `dist`), a etapa pós-build falha ao tentar executar `wrangler deploy`.
- **Recomendação sem alterar outros projetos da conta:**
  1. Confirmar no painel da Cloudflare se o projeto é **Pages** (Build command: `npm run build`, Output directory: `dist`).
  2. Se estiver em **Workers Static Assets**, adicionar `wrangler.jsonc` com `"assets": { "directory": "./dist", "not_found_handling": "single-page-application" }`.
  3. Não foi adicionado `wrangler.jsonc` automaticamente para não conflitar com um projeto Cloudflare Pages já existente.

### Verificação completa final
- `npm test`: **24/24 arquivos, 477/477 testes PASS**.
- `npm run build` (`tsc --noEmit && vite build`): **PASS** (`1234` módulos).
- `node scripts/check-bundle.mjs`: **PASS** (`493.7 KB raw | 163.3 KB gzip`, limite `200 KB`).
- `git diff --check`: **PASS**.
- **Limitação honesta:** o log remoto exato da falha pós-build na Cloudflare e os testes em aparelho físico Android/iOS não estão acessíveis neste ambiente local.
