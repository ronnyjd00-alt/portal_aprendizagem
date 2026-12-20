# Validação do caminho de aprendizagem real (QA Jornada V4)

Sessão curta de QA automatizado em **Chrome headless (emulação)** — não houve teste com aluno humano nem em aparelho físico. Nenhum código de produção foi alterado.

## Revisões testadas
- **`origin/main` (Excel V4 integrado):** `cea325f` (`Merge pull request #17 from ronnyjd00-alt/claude/excel-interativo-v4`)
- **`antigravity/retomada-e-pratica-v4`:** `2b6ae903af80b2246d728a3d056553ec3a96aa06` (não estava na `origin/main`; integrado exclusivamente em worktree local descartável sem conflitos para este teste)
- **Modo de publicação reproduzido:** build com `npx vite build --base=/portal_aprendizagem/` (`HashRouter` em `/portal_aprendizagem/#/`)

## Como reproduzir
```bash
# Em um worktree com cea325f + 2b6ae90 integrados localmente:
npx vite build --base=/portal_aprendizagem/
node handoffs/antigravity/validacao-jornada-v4/qa-jornada-v4.mjs \
  --dist ./dist \
  --out ./capturas-qa
```
O script usa **Node.js 22+ (`fetch`/`WebSocket` nativos)** e Google Chrome instalado (ou `CHROME_PATH`). Não injeta `localStorage`, não pula onboarding por URL e usa seletores acessíveis (`role`, `aria-label`, texto visível).

---

## Achados por gravidade

### Bloqueia conclusão
- Nenhum encontrado nos fluxos validados.

### Causa perda de progresso
- Nenhum encontrado. `portal.excel.mundo1.v1` preservou `{"x1-total":"assistida"}` e `portal.journey.choice.v1` preservou `{"version":1,"trackId":"excel","worldId":"xl-w1","phaseId":"x1-total",...}` ao voltar e recarregar. A contagem `1/19` não duplicou. `/desafio` não gravou domínio nem estrelas.

### Gera confusão
1. **URL permanece em `?missao=x1-total` após avançar para a missão 2 (`Média dos dias abertos`)** *(observado)*
   - **Passos mínimos:** abrir `#/excel?missao=x1-total` → concluir `x1-total` → clicar em `Próxima missão →`.
   - **Esperado:** URL refletir a missão atual (`?missao=x2-media`) ou limpar `missao`, para que um `F5` mantenha a pessoa na missão 2.
   - **Observado:** o título muda para `Média dos dias abertos`, mas `location.href` continua `/portal_aprendizagem/#/excel?missao=x1-total`.
   - **Evidência:** saída do `qa-jornada-v4.mjs` (`excelNextMission.heading = "Média dos dias abertos"`, `excelNextMission.url = ".../#/excel?missao=x1-total"`).
   - **Responsável sugerido:** Claude / Codex (`ExcelLab.tsx` / rota `/excel`).

2. **Meta do dia (`0 / 100`) e `0 XP` na Home não refletem a missão de Excel concluída** *(observado)*
   - **Passos mínimos:** concluir `x1-total` (com apoio) → clicar em `← Portal` → recarregar `#/inicio`.
   - **Esperado:** ou somar XP/meta na Home, ou indicar claramente que a prática de Excel ainda não pontua no anel de XP.
   - **Observado:** Home mostra corretamente `Excel 1/19` e `Média dos dias abertos` como próxima fase, mas o contador do topo segue `0 XP` e o anel segue `0 / 100` (`trilha-do-saber:progress:v1` com `xpTotal: 0`).
   - **Evidência:** `homeAfterX1` e `storageAfterReload` no relatório do script.
   - **Responsável sugerido:** Codex / Claude (reconciliação de progresso/XP).

3. **Onboarding salva `interests: ["excel"]`, mas a Home inicial ainda pergunta `Por onde quer começar?` com 4 trilhas no mesmo peso** *(observado)*
   - **Passos mínimos:** perfil novo → concluir onboarding escolhendo `Excel` e `Mudar de carreira` → dispensar `Salve seu progresso` (`Agora não`).
   - **Esperado:** destacar imediatamente a trilha escolhida (`Excel`) como próximo passo principal (se essa for a intenção do fluxo pós-onboarding).
   - **Observado:** `#/inicio` exibe `Por onde quer começar?` com `SQL`, `Excel`, `Python` e `Idiomas` com o mesmo destaque visual (`plan: ["excel"]` no `portal.profile.v1`).
   - **Evidência:** `homeInitial` e `storageAfterReload` no relatório do script.
   - **Responsável sugerido:** Antigravity / Codex.

4. **Hipótese pedagógica (não é bug comprovado): conceito de intervalo contínuo e célula de destino em `x1-total`** *(hipótese pedagógica)*
   - **Ponto observado:** na abertura de `x1-total`, o primeiro gesto mostra `SOMA`/`MÉDIA` e pede para tocar na primeira e na última venda (`B2` e `B6`) e calcular em `B7`. Um iniciante absoluto precisa inferir que dois toques selecionam todo o intervalo no meio e que `B7` é a célula de resultado.
   - **Nota:** não houve teste com aluno humano; o fluxo automatizado concluiu a missão normalmente.
   - **Responsável sugerido:** Claude (microtexto/guia inicial de `x1-total`).

### Detalhe visual
5. **Grade de Excel quase toda abaixo da dobra em `800×360` (paisagem)** *(observado)*
   - **Passos mínimos:** abrir `#/excel` em viewport `800×360`.
   - **Esperado:** pelo menos parte utilizável da planilha visível sem rolagem.
   - **Observado:** `h1Bottom = 90px`, `opsTop = 287px`, **`tableTop = 343px`**, `tableBottom = 685px` (`innerHeight = 360px`). Apenas **17 px** do cabeçalho da tabela aparecem acima da dobra. `overflowX = 0`, sem erros de console.
   - **Evidência:** [falha-excel-800x360-grade-dobra.png](./falha-excel-800x360-grade-dobra.png) (confirma o limite relatado pelo Claude em `handoffs/claude/atual.md`).
   - **Responsável sugerido:** Claude / Codex.

---

## Percursos que passaram (0 erros de console/JS)
- **Perfil 1 (`390×844`, limpo, sem injeção):** `/portal_aprendizagem/` → `#/bem-vindo` (onboarding real até `#/inicio`) → cartão `Excel` → `#/mundo/excel` → `Fase 1: Total da semana (Atual)` (`#/excel?missao=x1-total`) → seleção incompleta sem digitar (`=SOMA(B2:B4)` → feedback `"A fórmula calcula, mas responde outra pergunta. Em B7 deu 365 e o esperado era 655."`, sem liberar avanço) → `Limpar seleção` → correção sem digitar (`=SOMA(B2:B6)` → `"Certo nos seus dados e em outros valores."`, `B7, 655` conferindo com `120+95+150+80+210 = 655`) → `Próxima missão →` (`Média dos dias abertos`) → `← Portal` (`#/inicio`) → reload (mantém recomendação de Excel `Média dos dias abertos` e `1/19` sem duplicar).
- **Catálogo e Mapa:** `#/aprender` → `Abrir mapa de Excel` → `#/mundo/excel` exibe `★ Total da semana CONCLUÍDA · REVISÃO` e `2 Média dos dias abertos ATUAL`.
- **Perfil 2 (`390×844`, limpo, `/desafio`):** Café errado (`INNER JOIN`, `ok: false, first: true`) → Café certo (`LEFT JOIN`, `ok: true, first: false`) → `Testar em outro cenário →` → Biblioteca certa (`INNER JOIN`, `ok: true, first: true`) → CTA `Continuar: O que é um banco de dados →` (`#/trilha/sql/mapa?mundo=1&fase=sql-w1-p01`, `demo_continue` com `assisted: false`) → zero domínio/estrelas gravados (`xpTotal: 0`, `stars: {}`) → `history.back()` retorna a `#/desafio`.
- **Desktop (`1366×768`) teclado:** 16 `Tab` consecutivos percorrem `← Portal`, `Página gratuita`, menu `trocar`, `Enunciado completo`, `SOMA`, `MÉDIA` e células (`A1`, `B1`, `A2`, `B2`...) com `aria-label` completo.

## Não verificado
- Aparelho físico Android/iOS, leitor de tela real e teclado virtual real.
- Fluxo completo de todas as missões `x2` a `w3-7` além da transição `x1-total → x2-media`.
- Recarregamento (`F5`) diretamente após clicar em `Próxima missão →` (apenas o desalinhamento de URL foi observado).
