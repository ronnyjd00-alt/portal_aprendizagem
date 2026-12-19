# Handoff: Claude → Codex: Excel Mundo 1

- Base: `codex/validacao-rodada3` @ `cdc108875f77c6d163dc8fce907567eb0f1ace8f`. Branch: `claude/excel-mundo1-v1` (SHA no PR/commit final).
- Escopo: `src/features/excel/**`, `tests/excel*.test.ts(x)`, este arquivo. `App.tsx` e o laboratório SQL intactos.

## Fontes oficiais lidas
- SUM: https://support.microsoft.com/en-us/excel/functions/sum-function (ignora texto em intervalo; a página não diz nada sobre células vazias)
- AVERAGE: https://support.microsoft.com/en-us/excel/functions/average-function (texto, lógicos e vazios em intervalo são ignorados; zero conta)
- IF: https://support.microsoft.com/en-us/excel/functions/if-function (`IF(teste, se_verdadeiro, [se_falso])`; texto entre aspas)
- Referências: https://support.microsoft.com/en-us/Excel/switch-between-relative-absolute-and-mixed-references (relativa muda ao copiar, `$A$1` fica, mista trava linha ou coluna)
- Contexto: `handoffs/2026-12-19-claude-missoes-v2/desafio-excel.md` (SOMASES, não implementado aqui).
- Não conferi em Excel real: a comparação de texto sem diferenciar maiúsculas vem do comportamento conhecido do Excel, não de uma dessas páginas.

## O que tem
- `engine.ts`: parser recursivo + avaliador, sem eval. SOMA/SUM, MÉDIA/AVERAGE, SE/IF, `+ - * / %`, comparações, A1, `$A$1`, intervalos, texto entre aspas. Erros `#ERRO! #NOME? #VALOR! #DIV/0! #REF!` com mensagem em PT; referência circular detectada. `shiftFormula` copia fórmulas respeitando `$`.
- `missions.ts`: 5 missões. 1 total, 2 média com célula vazia, 3 SE com borda (1000 exato), 4 cópia com `$F$1`, 5 transferência (notas da turma, outro domínio, sem sintaxe nas dicas nem exemplo). Cada verificação roda na planilha visível e em 2 planilhas de teste com outros valores; o esperado é calculado em TS, nunca pela fórmula. Feedback causal (vazio contado como zero, `>` sem `=`, F1 que vira F2, texto sem aspas, número digitado).
- `ExcelLab.tsx`: planilha, entrada da fórmula (16 px, Enter verifica), dicas progressivas, exemplo resolvido após 2 erros, missões liberadas em sequência, `role=status` com foco no feedback.
- `progress.ts`: `portal.excel.mundo1.v1` guarda só o nível por missão (assistida, independente, transferência), nunca a fórmula; storage inválido ou cheio não quebra.

## Integração (Codex)
```tsx
import { ExcelLab } from '../features/excel';
<Route path="/excel" element={<ExcelLab />} />   // rota sugerida; onComplete?(missionId, level) opcional
```
Sem dependências novas. CSS em `excel.css` (importado pelo componente).

## Validação
`tests/excel-*.test.ts(x)`: 35 testes (cálculo, separadores PT/EN, 14 erros, referências, missões, transferência, progresso, render). Suíte completa 467/467, `tsc --noEmit` ok, `npm run build` ok, bundle 162,2 KB gzip. Não abri no navegador (sem rota; só renderização no servidor).

## Limitações
- Subconjunto: 3 funções. Sem datas, matrizes, formatação, `SOMASE`, `PROCV`.
- Localidade: `;` na fórmula ativa o padrão PT (vírgula decimal); sem `;`, vírgula separa argumentos. O Excel real depende da configuração regional do sistema. Nomes das funções aceitam PT e EN.
- Só a célula-alvo é editável; fórmulas das demais células não são editáveis nesta versão.
- Não valida contra Excel real. Textos só em PT.
- Domínio é estimado por 1 tentativa sem dica; não mede se a pessoa entendeu.
