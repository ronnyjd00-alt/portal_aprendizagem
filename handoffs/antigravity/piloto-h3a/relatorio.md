# Piloto visual isolado · H3A + C2A / C2A+C5B

Branch: `antigravity/piloto-h3a` (baseada na ponta da jornada V4 `origin/antigravity/retomada-e-pratica-v4` @ `2b6ae90`, pois V4 ainda não estava na `main`).
Sem merge, sem publicação e sem push. Nenhuma alteração em `src/App.tsx`, `Home.tsx`, `vite.config.ts`, `index.html`, player, Excel, mapas ou arquivos originais.

## Referências utilizadas (somente leitura, em `C:\Users\Roni\Downloads`)
- `home-rodada2.html` (**H3A**)
- `selecao-curso.html` (**C2A** e **C5B**)
- `HANDOFF-trilha-do-saber.md`

Não copiamos a barra de comparação nem o seletor de perfis para o produto. Fixtures existem **somente** na prévia isolada (`preview.tsx`) e aparecem identificadas com selo `"Prévia isolada · ... (fixture)"`.

## Lacunas de dados reais do portal (documentadas)
1. `trilha-do-saber:progress:v1` registra XP, dias com meta batida, ofensiva, estrelas e revisões, mas **não registra minutos ativos estudados**.
2. `buildCatalog()` não traz duração estimada real por aula.
3. O perfil salvo pode conter interesses selecionados (`done === 0`); em `computeStartedProgress()` eles **não** entram no cálculo de avanço das trilhas iniciadas.

## O que foi construído (`src/features/piloto-h3a/`)
- **`data.ts`:** `formatLocalHeader`, `computeStartedProgress` (só `done > 0`), `mapCatalogToStartedItems` (reaproveita `buildCatalog()` sem inventar minutos/duração), `calcGoalState` (`10/15/20` min + regra da Rubi + *"A meta cria hábito de estudo, não mede domínio."*), `COURSE_OPTIONS` (nota de ambiente **única** por curso, sem duplicar o texto de Excel) e `PREVIEW_FIXTURES` isoladas.
- **`H3aArt.tsx`:** SVGs próprios sem WebGL — personagem humano (`h3a-fiel`), Rubi raposa (`h3a-rubi` e `C2A`), ícones de período, chama, anel da meta e 4 miniaturas de universos (`Café`, `Loja`, `Centro de pedidos`, `Estação`).
- **`H3aHome.tsx`:** composição fiel ao H3A (cabeçalho com horário local e avatar, card de evolução com barras das trilhas iniciadas + arco da meta + chip de ofensiva, ação dominante única, fala da Rubi, cena temática, revisão rápida opcional com dispensar/restaurar, Minhas trilhas e nav inferior). Duas variantes isoladas com a **mesma composição**:
  - `h3a-fiel`: botão vinho `#B3264A` (escuro `#C9335A`) + personagem humano.
  - `h3a-rubi`: botão laranja `#B84915` (escuro `#C85017`) + Rubi raposa.
- **`CourseSelectPilot.tsx`:** mesma lógica para as duas variantes, sem curso pré-selecionado, amostras interativas reais (`Excel`, `SQL`, `Python`, `Inglês`), alerta `role="alert"`, limpar, trocar foco e nota de ambiente exibida **uma única vez**:
  - `c2a`: galeria ilustrada 2×2 + painel de detalhe e confirmação no fluxo normal.
  - `c2a-c5b`: galeria ilustrada 2×2 (**C2A**) + barra inferior sticky compacta (**C5B**) com espaçador para não encobrir a amostra ao rolar no celular.
- **Prévia isolada:** `piloto-h3a-preview.html` + `vite.piloto.config.ts` (build próprio em `dist-piloto-h3a/`, zero impacto no bundle principal).

## Como testar localmente
```bash
npx vite build --config vite.piloto.config.ts
# ou dev server:
npx vite --config vite.piloto.config.ts
# Abra:
# /piloto-h3a-preview.html?screen=home&variant=h3a-fiel&theme=light&fixture=retorno&clock=15:20
# /piloto-h3a-preview.html?screen=home&variant=h3a-rubi&theme=dark&fixture=metaCumprida&clock=20:45
# /piloto-h3a-preview.html?screen=home&variant=h3a-rubi&theme=light&fixture=semProgresso&clock=08:10
# /piloto-h3a-preview.html?screen=select&variant=c2a&theme=light
# /piloto-h3a-preview.html?screen=select&variant=c2a-c5b&theme=light
```

## Testes executados e métricas
- **Vitest:** `tests/piloto-h3a.test.ts` — **6/6 PASS** (avanço só em trilhas iniciadas, `0%` sem progresso, metas `10/15/20`, `0 min`, meta cumprida, fala da Rubi, nota única de Excel e **contraste WCAG AA >= 4.5:1** nas duas variantes claro/escuro).
- **TypeScript:** `npx tsc --noEmit` — **0 erros**.
- **Build isolado:** `npx vite build --config vite.piloto.config.ts` — OK (`dist-piloto-h3a/assets/piloto-h3a-preview-*.css` 2.30 kB gzip, `*.js` 78.82 kB gzip, **zero WebGL**).
- **Chrome headless (`prefers-reduced-motion: reduce`, 0 overflow X):**
  - `h3a-fiel-390x844-claro.png`: `Continuar Excel` em `y=427..477` (100% visível na 1ª dobra).
  - `h3a-rubi-390x844-claro.png` / `escuro.png`: `Continuar Excel` em `y=427..477` (mesma composição).
  - `h3a-fiel-1366x768-claro.png` / `h3a-rubi-1366x768-escuro.png`: desktop 2 colunas, CTA visível.
  - `c2a-excel-390x844-claro.png`: `envNoteCount: 1`, total `3.600`.
  - `c2a-c5b-excel-390x844-claro.png`: `envNoteCount: 1`, total `3.600`, CTA em `y=780..830` (visível).
- **Correção aplicada após inspeção visual:** especificidade de `.ph-root .ph-primary`, `.ph-link`, `.ph-av`, `.ph-nav` e `.ph-seg3` corrigida para garantir texto branco real sobre vinho/laranja (na 1ª captura herdava a cor escura do `.ph-root button`).

## Capturas comparáveis (`handoffs/antigravity/piloto-h3a/capturas/`)
- `h3a-fiel-390x844-claro.png` / `h3a-rubi-390x844-claro.png` / `h3a-rubi-390x844-escuro.png`
- `h3a-fiel-1366x768-claro.png` / `h3a-rubi-1366x768-escuro.png`
- `h3a-rubi-sem-progresso-390x844.png`
- `c2a-excel-390x844-claro.png` / `c2a-c5b-excel-390x844-claro.png` / `c2a-c5b-excel-1366x768-escuro.png`

## Pendências / não verificado
- Aparelho físico Android/iOS e leitor de tela real.
- Decisão de Roni entre `h3a-fiel` × `h3a-rubi` e `c2a` × `c2a-c5b` antes de ligar em `/inicio` ou no onboarding.
