# Handoff: Claude → Codex: Excel Mundo 2

Base: `origin/main` @ `a73892df0ccc417af0eb056eac122d322796b11c`. Branch: `claude/excel-mundo2`. Escopo: `src/features/excel/**`, `tests/excel*`, este arquivo. `App.tsx`, mapas e laboratório SQL intactos.

## O que mudou
- **Motor** (`engine.ts`): CONT.SE/COUNTIF, SOMASE/SUMIF, SOMASES/SUMIFS, PROCV/VLOOKUP, SEERRO/IFERROR e o operador `&`. Critérios com `> >= < <= <> =`, número ou texto, coringas `? *`, sem diferenciar maiúsculas. Novo erro `#N/D`. Mundo 1 não mudou.
- **7 missões** (`missions2.ts`), cenário: lanchonete e biblioteca. 1 contar café, 2 contar com `>=100`, 3 SOMASE, 4 SOMASES (2 condições), 5 PROCV exato com tabela travada, 6 SEERRO para código inexistente, 7 desafio final em outro cenário (multa da biblioteca) sem sintaxe nas dicas.
- **Validação**: cada fórmula roda na planilha visível e em 2 ou 3 planilhas de teste; o esperado é calculado em TS. Número digitado que coincide com o resultado visível é reprovado nos outros dados. Equivalentes passam (PT/EN, `$`, `SOMASES` no lugar de `SOMASE`, `IFERROR(VLOOKUP…)`, `C2*SEERRO(...)` ou `SEERRO(...*C2)`).
- **Feedback causal**: coringa que pega "Café gelado", `>` no lugar de `>=`, ordem do SOMASE × SOMASES, tabela do PROCV sem `$`, 4º argumento omitido (busca aproximada), coluna errada, `#N/D` sem SEERRO.
- **Navegação** (`ExcelLab.tsx`): abas Mundo 1 e Mundo 2 com contagem `n/total`; Mundo 2 abre depois da missão 3 do Mundo 1 (`WORLD2_REQUIRES`, fácil de trocar); missões em sequência com 🔒 e motivo; links da Microsoft em cada missão.
- **Progresso preservado**: mesma chave `portal.excel.mundo1.v1`; as 5 missões antigas e seus níveis ficam como estão; Mundo 2 usa ids `w2-*`.

## Fontes oficiais lidas
- COUNTIF: https://support.microsoft.com/en-us/office/countif-function-e0de10c6-f885-4e71-abb4-1f464816df34
- SUMIF: https://support.microsoft.com/en-us/excel/functions/sumif-function
- SUMIFS: https://support.microsoft.com/en-us/excel/sumifs-function
- VLOOKUP: https://support.microsoft.com/en-us/excel/functions/vlookup-function
- IFERROR: https://support.microsoft.com/en-us/excel/functions/iferror-function

## Validação
`tests/excel-mundo2.test.tsx` (21 testes: funções, equivalentes, erros comuns, transferência, progresso, navegação). `npx tsc --noEmit` ok; build ok; bundle 163,1 KB gzip. Em Chromium emulado, em 320 e 1366 px, sobre o build: Mundo 2 bloqueado → abre com as 3 primeiras missões salvas → `=4` reprovado → `=CONT.SE(B2:B9;"Café")` aprovado; progresso antigo mantido, sem rolagem horizontal.

## Limitações e para integrar
- `src/shared/progressSummary.ts` (fora do escopo) conta só as 5 missões do Mundo 1. Para somar o Mundo 2, inclua os ids `w2-1-contar … w2-7-final` na lista.
- PROCV aproximado supõe a primeira coluna em ordem; SOMASE/SOMASES assumem intervalos do mesmo tamanho. Sem CONT.SES, datas, PROCX ou matrizes.
- Não validado num Excel real. Só PT na interface. Dependência do separador: com `;` vale o padrão PT.
- Domínio é estimado por 1 tentativa sem dica; não mede se a pessoa entendeu.
