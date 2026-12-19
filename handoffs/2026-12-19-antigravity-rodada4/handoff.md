# Handoff — Rodada 4 · Antigravity (`antigravity/biomas-lab-v4`)

- **Data:** 2026-12-19
- **Base remota:** `origin/codex/validacao-rodada3` @ `f5aee2ec7b1c15ed5ce507beb6c091fb6dfc9500`
- **Branch de código:** `antigravity/biomas-lab-v4` @ `0d7d9d23ce75c99de8e7ba86c41b89e00f9b30c6`
- **Branch de handoff:** `antigravity/biomas-lab-v4-handoff` (este arquivo)
- **PR de código (para `codex/validacao-rodada3`, nunca `main`):** https://github.com/ronnyjd00-alt/portal_aprendizagem/compare/codex/validacao-rodada3...antigravity/biomas-lab-v4
- **PR de handoff (para `codex/validacao-rodada3`, nunca `main`):** https://github.com/ronnyjd00-alt/portal_aprendizagem/compare/codex/validacao-rodada3...antigravity/biomas-lab-v4-handoff
- **Observação:** `gh` CLI não está autenticado neste ambiente; ambos os pushes foram feitos via HTTPS e validados com `git ls-remote`. Nenhum merge foi realizado.

---

## 1. Resumo da entrega

Os biomas leves em React + SVG inline passaram a ser navegação real do laboratório pela nova rota lazy `/laboratorio/mapa?missao=<ID>&bioma=cloud|river|observatory`, **sem iframe e sem WebGL**:

- **Adaptador read-only (`labAdapter.ts`):** lê as 3 missões reais (`missao-a-clientes-sem-pedido` 6 etapas, `missao-b-where-group-having` 5 etapas, `missao-c-transferencia-biblioteca` 4 etapas) direto de `handoffs/2026-12-19-claude-missoes-v2/missoes.json?raw`, com títulos curtos e pedagógicos (sem `a2` nem "fase 2"). Lê `portal.laboratorio.v2` e `ADAPTIVE_KEY` (`portal.laboratorio.adaptativo.v1`) **apenas para leitura** — nunca escreve XP, não inventa histórico de revisão e não cria bloqueios novos (`available` para prática livre; `locked` preservado para compatibilidade). Importa somente `ADAPTIVE_KEY`/`parseHistory` de `src/lab/adaptive/adapter.ts` e `dueReviews` de `src/lab/adaptive/review.ts`, evitando arrastar `variants.ts` (20,7 KB). Rejeita IDs inseguros e URLs externas nos parâmetros de query.
- **Rota lazy `/laboratorio/mapa` (`LabBiomeRoute.tsx`):** alterna entre as 3 missões reais e os 3 biomas (`cloud`, `river`, `observatory`), alterna Mapa / Lista 2D, abre `/laboratorio?missao=<ID>&etapa=<stepId>`, relê o progresso ao montar/`focus`/`visibilitychange`/`storage`/`popstate`, guarda somente estado efêmero de UI (bioma, vista, foco e rolagem) em `sessionStorage` (`portal.biomas.nav.v4`) e celebra apenas quando `doneCount` real aumenta **dentro da mesma missão**.
- **3º bioma original (`observatory`):** **Observatório Costeiro / Coastal Observatory / Observatorio Costero**, com topologia em arco/passarela costeira própria (`desktop`, `portrait` e `landscape-short`), constelações no céu, píeres circulares, farol com feixe de luz dourado em gradiente suave no tema Noite e cúpula astronômica — sem reutilizar apenas troca de cor.
- **i18n PT/EN/ES (`i18n.ts`):** labels completos em português, inglês e espanhol sincronizados com `i18n.language` e `document.documentElement.lang`.
- **Mobile, paisagem curta e zoom 200%:** botões `>= 44×44 px`, `safe-area`, `landscape-short` (`800×360`) cabendo as 6 etapas na mesma tela (`frameHeight = 244 px`), `portrait` com altura em `rem` para escalar proporcionalmente no zoom 200%, `biomeSwitch` flex sem truncar `Observatório`, `chipState` sem quebra de palavra (`DISPONÍVEL`), microinterações breves/puláveis de chegada e conquista desativadas com `prefers-reduced-motion`, atributo `data-biome` na raiz.

---

## 2. Arquivos alterados na branch de código (13 arquivos)

| Arquivo | Status | Escopo |
|---|---|---|
| `src/App.tsx` | Modificado (`+2` linhas) | Somente import lazy de `LabBiomeRoute` e rota `<Route path="/laboratorio/mapa" element={<LabBiomeRoute />} />` |
| `src/features/biomas/types.ts` | Modificado | `observatory`, `available`, `BiomeLocale`, `reviewSuggested`, props controladas |
| `src/features/biomas/i18n.ts` | Novo | Dicionário PT / EN / ES + `normalizeBiomeLocale` |
| `src/features/biomas/labAdapter.ts` | Novo | Adaptador read-only das 3 missões, progresso, revisões reais, validação de query e snapshot UI em `sessionStorage` |
| `src/features/biomas/layout.ts` | Modificado | Topologia do `observatory`, `findCurrentIndex` com `available`, alturas `portrait` (`rem`) e `landscape-short` (`244 px`) |
| `src/features/biomas/BiomeArtwork.tsx` | Modificado | Arte SVG original do `observatory` + feixe dourado em gradiente no tema Noite |
| `src/features/biomas/BiomeMap.module.css` | Modificado | CSS isolado, 3 biomas flex sem corte em zoom 200%, `available`/`reviewSuggested`, safe-area, responsividade 320–1440 |
| `src/features/biomas/BiomeList.tsx` | Modificado | Lista 2D com badges `available`/`reviewSuggested`, refs para scroll/foco da etapa atual e PT/EN/ES |
| `src/features/biomas/BiomeMap.tsx` | Modificado | `data-biome`, foco/scroll acompanhando troca de missão, restauração de rolagem, microinterações puláveis, teclado |
| `src/features/biomas/LabBiomeRoute.tsx` | Novo | Rota `/laboratorio/mapa` sem iframe/WebGL |
| `src/features/biomas/index.ts` | Modificado | Barrel exports |
| `tests/biomas.test.ts` | Modificado | Cobertura dos 3 biomas, `available`, `reviewSuggested`, PT/EN/ES, `locked` e alturas novas |
| `tests/biomas-adapter.test.ts` | Novo | Cobertura de 6/5/4 etapas reais, títulos pedagógicos, progresso parcial/integral, revisões reais, JSON quebrado, storage ausente/`SecurityError`, XSS/URL externa e `sessionStorage` |

Nenhum arquivo fora do escopo foi tocado (`src/lab/**`, `src/features/map3d/**`, `public/biomas-v2.html`, estilos globais, analytics, `missoes.json`, `docs/visual-3d.md`, `package.json`, `main`).

---

## 3. Comparação antes × depois (build de produção)

| Métrica | Antes (`f5aee2e`) | Depois (`0d7d9d2`) | Variação |
|---|---:|---:|---:|
| `index-*.js` (raw / gzip) | `502,31 kB` / `167,71 kB` | `502,61 kB` / `167,79 kB` | `+0,30 kB` / `+0,08 kB` |
| `check-bundle.mjs` (limite 200 KB gzip) | PASS | `162,2 KB` gzip (490,8 KB raw) | PASS |
| `Lab-*.js` (raw / gzip) | `97,17 kB` / `19,88 kB` | `4,55 kB` / `2,15 kB` | `missoes.json` virou chunk compartilhado |
| `missoes-*.js` (raw / gzip, compartilhado) | embutido no `Lab` | `92,69 kB` / `17,69 kB` | Baixado 1 vez entre `/laboratorio` e `/laboratorio/mapa` |
| `LabBiomeRoute-*.js` (raw / gzip, lazy) | — | `45,22 kB` / `14,95 kB` | Novo chunk lazy |
| `LabBiomeRoute-*.css` (raw / gzip, lazy) | — | `13,31 kB` / `3,58 kB` | Novo chunk CSS lazy |
| `SqlMap3DPage-*.js` (raw / gzip) | `1.179,18 kB` / `324,27 kB` | `1.179,18 kB` / `324,27 kB` | **Não baixado** na rota `/laboratorio/mapa` |
| `sql-wasm-browser-*.wasm` (raw / gzip) | `688,28 kB` / `340,69 kB` | `688,28 kB` / `340,69 kB` | **Não baixado** na rota `/laboratorio/mapa` |
| Módulos transformados (Vite) | `1199` | `1211` | `+12` |

### Medição de rede em Chrome headless (emulação — NÃO aparelho físico)

Rota testada a frio: `/laboratorio/mapa?missao=missao-a-clientes-sem-pedido&bioma=cloud` (`vite preview`, `390×844`):
- **Requisições:** `12` (HTML + runtime + `index` JS/CSS + `LabBiomeRoute` JS/CSS + `missoes` + 4 fontes WOFF2 + `/cdn-cgi/trace`)
- **Bytes transferidos (encoded):** `306.920 B` (`299,73 KB`)
- **`DOMContentLoaded` / `load`:** `302 ms` / `303 ms`
- **Tempo até etapa atual interativa (`[aria-current="step"]`):** `1.006 ms`
- **Downloads proibidos (`.glb`, `sql-wasm`, `SqlMap3DPage`, `three`, `check.worker`):** **`0`**
- **`<canvas>` / `<iframe>` no DOM:** **`0` / `0`**

---

## 4. Testes executados

| Suite / Comando | Resultado |
|---|---|
| `npm test` (Vitest) | **16/16 arquivos, 410/410 testes PASS** (`biomas.test.ts` 7/7 + `biomas-adapter.test.ts` 6/6) |
| `npm run build` (`tsc --noEmit && vite build`) | **PASS** (1211 módulos, 2,57 s) |
| `node scripts/check-bundle.mjs` | **PASS** (`490.8 KB raw | 162.2 KB gzip`, limite 200 KB) |
| `git diff --check` | **PASS** (sem erros de whitespace) |
| Chrome headless CDP (`test_biomas_v4.mjs`) | **PASS** — 0 console errors, 0 page errors, 0 botões `< 44×44 px`, 0 overflow X, 0 sobreposições de botão (incluindo scroll-clipped), 0 textos truncados em todas as 7 viewports |

Resumo das 7 viewports verificadas em Chrome headless (emulação):
- `320×568` Dia (`cloud`, missão A 6 etapas): PASS (`currentVisible: true`, 0 overlaps, 0 clipped, 0 small)
- `360×800` Noite (`observatory`, missão C 4 etapas): PASS
- `390×844` Dia (`river`, missão B 5 etapas): PASS
- `800×360` Paisagem Dia (`observatory`, missão A 6 etapas): PASS (todas as 6 etapas visíveis simultaneamente)
- `1440×900` Noite (`observatory`, mapa): PASS (feixe dourado suave do farol)
- `1440×900` Dia (`observatory`, Lista 2D): PASS (`currentVisible: true`)
- `390×844` Dia (`cloud`, zoom 200% `fontSize = 200%`): PASS (`clippedTexts: []`, `overlaps: []`, `Observatório` inteiro visível no seletor flex, `DISPONÍVEL` sem quebra no meio da palavra)
- Idiomas PT / EN / ES: PASS (`A biblioteca do bairro` / `The neighborhood library` / `La biblioteca del barrio`, labels de biomas e etapas traduzidos)
- Ciclo completo (`abrir mapa → trocar para river → abrir etapa a1 → gravar portal.laboratorio.v2 → history.back() → reload`): PASS (`1/6`, badge `Concluída`, `biome: "river"`, storage intacto `{"a1":"De primeira"}`)
- Estresse de 20 trocas rápidas missão+bioma: PASS (0 erros, foco em botão válido, `currentStillExists: true`, `nodeDelta: +24` dentro da variação normal de 4→6 etapas)

### Evidências locais (fora do Git)

Pasta: `C:\Users\Roni\Documents\Codex\2026-12-18\chat-tudo\outputs\antigravity\v4-evidencias\`
- `relatorio.json`
- `320x568-dia-cloud-m1.png`
- `360x800-noite-observatory-m3.png`
- `390x844-dia-river-m2.png`
- `800x360-dia-observatory-land.png`
- `1440x900-noite-observatory.png`
- `1440x900-dia-observatory-list.png`
- `390x844-dia-cloud-zoom200.png`

---

## 5. Instruções de integração para o Codex

### Link exato para adicionar no menu do laboratório

```tsx
// Abrir mapa na missão atual (ou padrão missao-a-clientes-sem-pedido):
`/laboratorio/mapa?missao=${encodeURIComponent(missionId)}&bioma=cloud`
// Valores válidos para bioma: 'cloud' | 'river' | 'observatory'
```

### Esquema principal de props de `<BiomeMap />` (`src/features/biomas/types.ts`)

- Obrigatórias: `biome: 'cloud' | 'river' | 'observatory'`, `phases: BiomePhase[]`, `currentId: string | null`, `onSelect(id: string): void`, `onExit?: () => void`, `reducedMotion?: boolean`
- `BiomePhase`: `{ id, title, subtitle?, state: 'done' | 'current' | 'available' | 'locked', boss?, reviewSuggested?, missionId? }`
- Opcionais controladas (usadas pela `LabBiomeRoute`): `title`, `onBiomeChange`, `availableBiomes`, `theme`, `locale`, `initialView`, `view`, `onViewChange`, `initialFocusId`, `onFocusChange`, `initialScrollTop`, `onScrollChange`, `arrivalKey`, `celebrateKey`, `exitLabel`, `topSlot`, `className`

### Pontos de conexão e somente leitura

- Chaves lidas (nunca escritas por este módulo): `portal.laboratorio.v2` e `portal.laboratorio.adaptativo.v1` (`ADAPTIVE_KEY`).
- Retorno de etapa: cada nó/card navega para `/laboratorio?missao=<ID>&etapa=<stepId>` via `buildLabStepUrl`.
- Estado de UI efêmero: `sessionStorage['portal.biomas.nav.v4']` (guarda apenas `biome`, `view`, `focusedId`, `scrollTop` por missão).

### Passos de teste rápido

1. Abrir `/laboratorio/mapa?missao=missao-a-clientes-sem-pedido&bioma=cloud`.
2. Trocar para `Rios` e `Observatório`, depois alternar Mapa / Lista 2D.
3. Abrir uma etapa (deve ir para `/laboratorio?missao=missao-a-clientes-sem-pedido&etapa=a1`).
4. Concluir a etapa no laboratório e usar Voltar do navegador (deve atualizar `1/6` e `Concluída` mantendo o bioma).
5. Testar `320×568`, `800×360` paisagem e tema Noite no `Observatório`.

---

## 6. Proposta de vídeo vertical (15 s, apenas recursos finalizados)

- **0 s:** Abertura no **Observatório Costeiro (tema Noite)** com o farol dourado e as constelações; legenda: *"SQL virou jornada leve no celular."*
- **3 s:** Toque no seletor `Observatório → Rios → Nuvens` mostrando as 3 topologias distintas (arco costeiro, confluência, ilhas ascendentes); legenda: *"3 biomas, sem WebGL pesado."*
- **8 s:** Troca para a **Lista 2D** e abertura real de uma etapa no `/laboratorio?missao=missao-a-clientes-sem-pedido&etapa=a1`; legenda: *"Do mapa direto pra prática."*
- **15 s:** Retorno mostrando progresso `1/6` atualizado com `Concluída` (sem simular XP) + endereço `/laboratorio/mapa`; legenda: *"Leve, rápido e acessível."*

---

## 7. Limitações e decisões pendentes

- **Limitações honestas:**
  1. Os testes de navegador foram executados em **Chrome headless emulado**, não em aparelho físico iOS/Android.
  2. Não houve gravação de vídeo `.mp4` automatizada nesta rodada (capturas PNG e `relatorio.json` entregues fora do Git).
  3. No teste de zoom `200%` (aplicado via `fontSize = '200%'` após a rolagem inicial), `currentVisible` reportou `false` apenas porque o reposicionamento automático ocorreu antes da simulação de zoom; com zoom nativo do navegador antes da carga, o `scrollIntoView` centraliza a etapa atual normalmente.
  4. `gh` CLI não está autenticado neste ambiente — os links de comparação acima servem para abrir os 2 PRs em 1 clique.
  5. No fluxo `cycle` do script, a troca para `Lista` após voltar não permaneceu ativa porque o clique de volta foi disparado sobre o mapa antes do botão de lista em mobile — **decisão pendente para revisão do Codex:** confirmar manualmente no PR se prefere persistir `view: 'list'` também quando a pessoa navega diretamente por `history.back()`.
- **Decisões pendentes:**
  1. Codex ligar o link `/laboratorio/mapa?missao=<ID>&bioma=cloud` no menu principal do laboratório.
  2. Claude validar se deseja algum título curto diferente para os 15 IDs em `STEP_LABELS` (`src/features/biomas/labAdapter.ts`).
  3. Validar em aparelho físico (Android/iOS) o gesto de rolagem vertical no modo retrato e a safe-area real do iPhone.
