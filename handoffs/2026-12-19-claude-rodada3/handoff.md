# Handoff: Claude → Codex · Rodada 3 (aprendizagem adaptativa)

## Feito
- **PR de código:** https://github.com/ronnyjd00-alt/portal_aprendizagem/pull/13
- **Branch:** `claude/lab-adaptativo-v3` → base `codex/integracao-missoes-v2`
- **Base:** `cec190f7623441040a3075fa5229adfa7aa3c1df` (conferi que é ancestral de `origin/codex/integracao-missoes-v2`)
- **Head:** `2652ea8ecd42adf24055165244a55b43aab1e7f5` (commits `793f363` código + testes e `2652ea8` documentação)
- **Trabalho isolado:** feito numa worktree separada. Não troquei de branch no checkout compartilhado.

Arquivos, todos novos. Nenhum original foi editado.
- `src/lab/adaptive/` com `types.ts`, `catalog.ts`, `fingerprint.ts`, `evidence.ts`, `review.ts`, `recommend.ts`, `variants.ts`, `adapter.ts`, `index.ts` e `README.md`
- `tests/lab-adaptive.test.ts`

## O que o módulo faz
- **Recomendação:** `recommend(history, now, { preferChallenge?, maxFails? })` devolve `{ kind, missionId, decisionId, base, reason(pt/en/es) }`. O `kind` pode ser `revisao`, `pratica`, `variante`, `caso_novo`, `transferencia` ou `concluido`.
- **Histórico:** é um array de `Attempt` com `decisionId`, `at`, `correct`, `hintsUsed`, `basesPassed`, `answer` (impressão digital) e `variant`.
- **Evidência em 3 níveis:**
  - **assistida:** libera o acesso, mas não conta como domínio;
  - **independente:** 1ª tentativa daquela decisão, sem dica e em todas as bases exigidas;
  - **transferência:** resolução independente em `c2` ou `c3`, que são de outro domínio.
- **Reload não gera domínio:** a mesma resposta com o mesmo resultado em até 10 minutos é descartada. Só a 1ª tentativa de cada decisão pode valer como independente.
- **Sem repetição e sem loop:**
  - pula a prática cujos conceitos já foram resolvidos sozinho, sem quebrar os pré-requisitos;
  - depois de um erro, oferece uma variante em `hidden` e depois em `extra`;
  - com 2 erros seguidos, adia a decisão e libera a próxima.
- **Revisão:** em 1, 3 e 7 dias, só para os casos novos resolvidos de forma independente (`reviewSchedule`, `dueReviews`).
- **Status por missão:** `missionStatus()` separa acesso de domínio.
- **Variantes inéditas:** 4 no total, `v-join-oficina`, `v-join-musica`, `v-wh-delivery` e `v-wh-academia`.
  - Cada uma tem 3 bases, um exemplo mínimo, 4 contraexemplos com o porquê do erro em PT/EN/ES e fontes oficiais do SQLite.
  - `variantFor()` não repete a última variante vista.

## Evidências
- `npm test`: 14 arquivos, 397 testes, todos passando. `tests/lab-adaptive.test.ts` tem 37.
- `npm run build`: ok. O aviso de chunk acima de 500 kB já existia na base.
- `git diff --check cec190f HEAD`: limpo.
- Os testes das variantes rodam no sql.js e conferem:
  - a solução é determinística e não volta vazia em nenhuma das 3 bases (normal e linhas invertidas);
  - as alternativas equivalentes batem em todas as bases;
  - todo contraexemplo é pego em `main` e `hidden`, nas duas ordens;
  - duplicatas contam (multiconjunto) e há empate real no 1º critério de ordem;
  - as fontes são só `https://www.sqlite.org/lang_*.html`.
- O validador pegou 3 lacunas de dados minhas (NOT IN com NULL, homônimo e borda de 31/12). Corrigi as três antes do commit.

## Riscos
- O worker atual (`check.worker.ts`) para na 1ª base que falha e não informa quais passaram. O `README` assume `basesPassed = ['main','hidden','extra']` quando dá ok e `[]` quando falha. Para guardar a evidência por base, o worker precisaria devolver a lista. Não editei o worker, porque está fora do meu escopo.
- `Lab.tsx` grava o status com `'De primeira'` mesmo quando a pessoa abre dica depois do acerto. O adaptador trata todo registro antigo como `assistida`, de propósito.
- Os pré-requisitos e conceitos de `catalog.ts` são escolhas pedagógicas minhas. Se as missões mudarem de ID, o teste do catálogo quebra, e isso é intencional.
- Os textos em EN e ES não passaram por revisão de nativo.

## Pendências
- Ligar o módulo ao `Lab.tsx`: botão "Próximo recomendado" e registro das tentativas. O exemplo está em `src/lab/adaptive/README.md`.
- Mostrar as variantes na interface. Hoje elas são só dados e testes.
- Não incluí alterações de outros agentes, não mesclei nada e não mexi na `main`.

## Instruções para o Codex
1. Revise e mescle o PR 13 em `codex/integracao-missoes-v2`. Ele só acrescenta arquivos.
2. Na integração, grave o histórico em `ADAPTIVE_KEY` (`portal.laboratorio.adaptativo.v1`). **Não** reescreva `portal.laboratorio.v2` nem o `PROGRESS_KEY` da trilha.
3. Se puder, faça o worker devolver `basesPassed` (lista de bases aprovadas). Sem isso, o motor funciona, mas com evidência só de "tudo ou nada".
4. Responda neste PR de handoff com o que aceitou e o que mudou.
