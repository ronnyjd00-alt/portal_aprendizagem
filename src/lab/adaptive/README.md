# Aprendizagem adaptativa do Laboratório SQL (`src/lab/adaptive`)

Módulo TypeScript puro (sem React, sem DOM, sem `localStorage`). Recebe o histórico de tentativas e a data atual e devolve a próxima decisão das três missões de `handoffs/2026-12-19-claude-missoes-v2/missoes.json`, usando os IDs reais (`a1`…`a6`, `b1`…`b5`, `c1`…`c4`).

## Três níveis de evidência
| Nível | Quando | Efeito |
|---|---|---|
| `assistida` | acertou com dica, numa variante após erro, na 2ª tentativa ou sem passar em todas as bases exigidas | preserva o acesso (libera pré-requisitos), não conta como domínio |
| `independente` | 1ª tentativa daquela decisão, sem dica, em todas as bases exigidas (`main`+`hidden` na prática, `main`+`hidden`+`extra` no caso novo) | domínio; pode pular a prática dos mesmos conceitos; agenda revisão |
| `transferencia` | `independente` numa decisão de domínio novo (`c2`, `c3`, biblioteca) | prova de transferência |

**Contra domínio falso:** tentativas idênticas (mesma decisão, mesma impressão digital da resposta, mesmo resultado) em até 10 minutos são descartadas como reload/duplo clique; só a 1ª tentativa de uma decisão pode valer como independente; o progresso antigo do laboratório (`De primeira`/`Com apoio`) entra só como `assistida`.

**Sem loop:** depois de um erro vem uma variante em outra base (`hidden`, depois `extra`). Com 2 erros seguidos, a decisão é adiada e a próxima é liberada com apoio (`missionStatus().postponed`).

**Revisão 1/3/7 dias:** só para casos novos resolvidos de forma independente. Acerto sem dica, em todas as bases, na data ou depois, avança a etapa. Erro volta para 1 dia. A data é sempre injetada (`recommend(history, now)`).

## Como o Codex conecta, sem substituir o progresso atual
```ts
import { ADAPTIVE_KEY, answerFingerprint, fromLabProgress, parseHistory, recommend, type Attempt } from './adaptive';

// 1. Ler: histórico novo + progresso antigo (só leitura; nunca reescrever portal.laboratorio.v2 nem PROGRESS_KEY).
const legacy = JSON.parse(localStorage.getItem('portal.laboratorio.v2') || '{}');
const history: Attempt[] = [...fromLabProgress(legacy, new Date(0).toISOString()), ...parseHistory(localStorage.getItem(ADAPTIVE_KEY))];

// 2. Recomendar: botão "Próximo recomendado" ao lado da lista atual de missões (a lista continua clicável).
const next = recommend(history, new Date());           // { kind, missionId, decisionId, base, reason }
// set({ missao: next.missionId, etapa: next.decisionId }) e, se next.base !== 'main', mostrar a variante.

// 3. Registrar cada verificação, no mesmo lugar em que o Lab chama complete():
function log(decisionId: string, correct: boolean, hintsUsed: number, code: string, variant = false) {
  const a: Attempt = { decisionId, at: new Date().toISOString(), correct, hintsUsed, variant,
    // O worker atual só responde ok quando passa em main, hidden e extra (para no 1º erro):
    basesPassed: correct ? ['main', 'hidden', 'extra'] : [], answer: answerFingerprint(code) };
  try { localStorage.setItem(ADAPTIVE_KEY, JSON.stringify([...parseHistory(localStorage.getItem(ADAPTIVE_KEY)), a])); } catch { /* sessão */ }
}
```
Para escolhas (`options`), `answer` = texto da alternativa e `basesPassed: []`.

## Variantes inéditas (`variants.ts`)
Duas de JOIN (`v-join-oficina`, `v-join-musica`) e duas de WHERE/HAVING (`v-wh-delivery`, `v-wh-academia`). Cada uma tem dados próprios em 3 bases, exemplo mínimo, 4 contraexemplos com explicação causal em PT/EN/ES e fontes oficiais. Os testes (`tests/lab-adaptive.test.ts`) rodam no sql.js e conferem:
- solução não vazia e igual com as linhas inseridas ao contrário;
- equivalentes iguais em todas as bases;
- todo contraexemplo diferente em `main` e `hidden`, nas duas ordens;
- comparação por multiconjunto (duplicatas contam) ou ordem exata;
- empate no 1º critério de ordem em `main` e `hidden`.

`variantFor(decisaoId, vistas)` escolhe uma variante que ainda não apareceu.

Fontes (SQLite oficial): https://www.sqlite.org/lang_select.html (JOIN, WHERE, GROUP BY, HAVING, ORDER BY), https://www.sqlite.org/lang_expr.html (IN/NOT IN, NULL), https://www.sqlite.org/lang_aggfunc.html (COUNT, AVG, DISTINCT, NULL nas agregações), https://www.sqlite.org/lang_corefunc.html (ROUND), https://www.sqlite.org/lang_datefunc.html (datas em texto ISO).

## Desafio para vídeo vertical sem rosto (≈15 s, 9:16)
**"Quem treinou 3 dias?"** (variante `v-wh-academia`, base `main`)
1. (0-3 s) Tela: a tabela `checkins` com o Tom e três check-ins no mesmo dia 10.
2. (3-7 s) Texto: "COUNT(*) diz que o Tom treinou 3 dias. Verdade?" A consulta com `COUNT(*)` roda e o Tom aparece.
3. (7-12 s) Troca para `COUNT(DISTINCT dia)`: o Tom some; ficam Ravi e Bel.
4. (12-15 s) Texto final: "Contar linhas ≠ contar dias. Teste no Laboratório."
Só captura de tela e texto, sem rosto e sem voz obrigatória.
