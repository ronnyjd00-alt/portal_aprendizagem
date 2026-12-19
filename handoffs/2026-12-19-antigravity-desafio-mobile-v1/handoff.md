# Handoff — `/desafio` Mobile & Visual (`antigravity/desafio-mobile-v1`)

- **Base:** `origin/codex/validacao-rodada3` @ `cdc108875f77c6d163dc8fce907567eb0f1ace8f`
- **Branch:** `antigravity/desafio-mobile-v1`
- **Escopo alterado:** `src/Demo.tsx`, `src/demo.css`, `src/features/demo/{scenes.ts,RelationDiagram.tsx,ResultTable.tsx}`, `tests/demo.test.ts` e este handoff. Nenhum outro arquivo, rota, dependência, laboratório adaptativo, catálogo ou mapa foi alterado.

## Resumo das melhorias
- **Relação visual `clientes ↔ pedidos` e `leitores ↔ emprestimos`:** cards lado a lado mostrando `a.id = b.cliente_id` / `a.id = b.leitor_id`, destacando quem não tem correspondência (`Bia` / `Ivo`) com badge tracejado (`Sem pedido` / `Sem empréstimo`).
- **Destaque ao trocar `INNER` × `LEFT`:** sob `INNER JOIN`, quem não tem par esmaece e recebe `Fora do resultado` + nota `Sumiu da tabela`; sob `LEFT JOIN`, fica em verde-água com `Mantido · NULL`. A tabela de resultado marca linhas `NULL` e `repete` (`Ana`, `Rui`).
- **Rubi leve:** utiliza `/mascot/rubi/avatar-512.webp` existente (`36 KB`, `loading="lazy"`), sem carregar mapa 3D.
- **Transição para Biblioteca:** stepper `1 · Café` → `2 · Biblioteca`, pill `Nova missão · Biblioteca`, borda azulada distinta e entrada suave respeitando `prefers-reduced-motion`.
- **SQL real, textos PT, feedback e analytics mantidos:** execução via `loadSql()`, eventos `demo_answer` (`{ phase, ok, first }`) e `demo_continue` (`{ assisted }`), link `/trilha/sql/mapa`, SQL retrátil (`<details>`).

## Testes e métricas
- `npx vitest run tests/demo.test.ts`: **4/4 PASS**.
- `npx tsc --noEmit`: **PASS**.
- `npm run build` (`vite build`): **PASS** (`Demo` chunk **`9.19 kB` raw / `3.49 kB` gzip**, CSS **`11.15 kB` raw / `2.94 kB` gzip**, bundle inicial `490.8 KB raw / 162.2 KB gzip`).
- **Chrome headless (emulação, não aparelho físico):**
  - `14` requisições, `313.78 KB` transferidos, **`0`** downloads de `.glb`, `SqlMap3DPage` ou `three`; Rubi `avatar-512.webp` `200` (`37 KB`).
  - `0` erros de console/JS, `0` overflow horizontal e `0` botões `< 44×44 px` em `320×568`, `390×844` e `1440×900`.
  - Fluxo completo validado: erro no 1º intento (`INNER JOIN` → `Bia` excluída + dica na outra opção) → recuperação (`LEFT JOIN` → `4` linhas, `NULL`, `repete`) → `Nova missão · Biblioteca` → acerto de primeira (`INNER JOIN` → `3` linhas + CTA `/trilha/sql/mapa`).

## Capturas verticais para anúncios (fora do Git)
Pasta: `C:\Users\Roni\Documents\Codex\2026-12-18\chat-tudo\outputs\antigravity\desafio-mobile-v1\`
- `ad-vertical-1-cafe-left-join-390x844.png` (Café com `LEFT JOIN` mantendo `Bia · NULL`)
- `ad-vertical-2-biblioteca-390x844.png` (Nova missão Biblioteca resolvida + CTA trilha)
- `check-320x568-wrong.png`, `check-1440x900-desktop.png`, `relatorio.json`

## Limitações e integração
- Validação em Chrome headless emulado (não aparelho físico iOS/Android).
- Após a inspeção em `320×568`, o espaçamento entre `✕` e `Fora do resultado` foi refinado em `src/demo.css` (`opacity: 0.74`, `gap: 5px`, `pill 0.67rem`) e revalidado via `tsc --noEmit` + `vitest` (sem re-captura do PNG).
- **Integração para o Codex:** merge direto da branch `antigravity/desafio-mobile-v1` sobre `codex/validacao-rodada3` — não exige mudança de rota, props ou variáveis de ambiente.
