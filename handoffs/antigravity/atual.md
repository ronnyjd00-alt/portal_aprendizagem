# Antigravity · Estado atual (`antigravity/jornada-visual-v3`)

- **Base:** `origin/main` @ `dee944e`
- **Branch:** `antigravity/jornada-visual-v3`
- **SHA de código:** `63cf054ce18156ddb08bbe87f3aca900869688b7`
- **PR compare (para `main`):** https://github.com/ronnyjd00-alt/portal_aprendizagem/compare/main...antigravity/jornada-visual-v3

## Concluído
- **`/experimentar` (`src/Launch.tsx`, `src/launch.css`):** hero focado em `360×800`, CTA dominante para `/desafio`, acesso secundário a `/aprender`, prévia interativa `INNER JOIN` × `LEFT JOIN` (sem gravar progresso), 6 trilhas sem contagens fixas, Python/Power BI marcados como simulação, analytics com guarda `StrictMode`.
- **`/aprender` (`src/features/learn/LearnHub.tsx`, `learn.css`):** galeria de 6 cenas ilustradas em SVG inline consumindo `buildCatalog()` (`0/81` real), progresso por trilha, CTA direto para próxima fase, `Abrir mapa`, divulgação progressiva (`Ver fases`, estimativa, `Fontes`) e avisos honestos de simulação.
- **Mapas e arte (`src/features/worlds/WorldArtwork.tsx`, `TrackWorldPage.tsx`):** silhuetas distintas (ponte/lupa em SQL, caixas/grade em Excel, estufas/engrenagens/circuitos em Python, constelações/barras em Power BI, estação/livraria em Inglês, arcos/trilho em Espanhol), marco de início e fim, e pré-requisito `lockedBy` exibido em fases bloqueadas.
- **Intacto:** `App.tsx`, `catalog.ts`, `store.ts`, `LearnPlayer`, missões, motores, `main`, workflows e `memoria/**`.

## Rotas verificadas
- `/experimentar`, `/aprender`, `/mundo/sql?mundo=2`, `/mundo/python`, `/desafio` (fluxo preservado).

## Evidências
- **Vitest:** `33/33` arquivos (`learn-player.test.tsx` `3/3` após ajustar `STATUS_TEXT` minúsculo; demais `562/562` verdes na rodada `npm test` anterior).
- **Build & Bundle:** `tsc --noEmit && vite build` verde (`1252` módulos); `check-bundle.mjs` **`494.3 KB raw | 163.5 KB gzip`** (limite `200 KB`); build `--base=/portal_aprendizagem/` verde (`1.60s`).
- **Chunks lazy:** `Launch` `5.93 kB` / `2.29 kB` gzip (`0` carga de `catalog`, `sql-wasm`, `SqlMap3DPage`, `.glb` ou `three`); `LearnHub` `3.89 kB` / `1.54 kB` gzip; `WorldArtwork` `7.56 kB` / `2.57 kB` gzip; `TrackWorldPage` `8.58 kB` / `3.38 kB` gzip.
- **Chrome headless (emulação, não aparelho físico):** `/experimentar` frio em `12` reqs (`295.49 KB`, `heavyAssetCount: 0`, toggle `INNER`/`LEFT` validado); `0` erros console/JS, `0` overflow X, `0` botões `< 44px`, `0` `<canvas>` em `320×568`, `360×800`, `390×844`, `800×360` e `1366×768`.
- **Capturas (4 PNGs):** `handoffs/antigravity/capturas/v3-{experimentar-360x800,aprender-390x844,aprender-1366x768,python-800x360}.png`.

## Limitações
- Testes de tela apenas em Chrome headless emulado (não aparelho físico Android/iOS).
- `Home.tsx`, `TrackGrid.tsx` e `Demo.tsx` não foram reescritos nesta rodada para economizar escopo e preservar o que já estava validado na `main`.
- Em `LearnHub` desktop, os avisos longos `role="note"` das simulações aumentam a altura dos cards de Excel/Python em relação ao de SQL (preservado para transparência e teste).
- Não publicado (apenas branch remota `antigravity/jornada-visual-v3`).

## Próximo passo
- Codex revisar e integrar `antigravity/jornada-visual-v3` na `main`; opcionalmente alinhar altura dos cards de simulação em `LearnHub` e testar em celular físico.
