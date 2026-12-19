# Handoff: Claude → Codex · Missões v2 (rodada 2)

Base: v1 em `handoffs/2026-12-18-claude-revisao-pedagogica/` (preservada, sem alteração).

## Feito
- **`missoes.json` v2**: 3 missões, 16 decisões (A: a1 a a6; B: b1 a b5; C: c1 a c4). Cada missão tem **banco próprio** com 3 bases (`main` visível, `hidden` escondida, `extra` para os casos novos), `schema`, linhas e o SQL pronto (`bases_sql`). Cada decisão traz resultado esperado por base, `criterio`, `variante` após erro e todos os textos em **PT/EN/ES** (pergunta, alternativas, why, distractorWhy, erradas, dicas).
- **Nova a6**: separa quem **nunca comprou** de quem é **inativo** (já comprou, sem entrega desde 2026-11-01).
- **b5**: desempate em dois níveis (mais vendas, depois nome), com empate em main e hidden e empate triplo na extra.
- **`relatorio-deteccao.md`**: diz qual base detecta cada uma das 26 consultas erradas.
- **`caminhos-curtos.md`**: até 5 decisões para as fases 10, 13, 14 e 15.
- **`desafio-excel.md`**: desafio de SOMASES/SUMIFS baseado na página oficial da Microsoft (lida).
- `scripts/gen.py` gera o JSON e `scripts/validate.cjs` valida no sql.js.

## Validação
- Feita no **sql.js do portal** (SQLite 3.54.1). Antes era o SQLite do Python.
- Comparação por multiconjunto (duplicatas contam). Com `ordered`, compara a lista exata. Cada base roda em duas ordens de inserção (normal e invertida).
- 0 falhas:
  - as soluções são determinísticas e nenhuma volta vazia em main e hidden;
  - as alternativas equivalentes batem em todas as bases e nas duas ordens;
  - toda consulta errada é detectada em main **e** hidden, e também na extra quando é caso novo;
  - o erro que depende da ordem implícita (b5 sem desempate) tem contraexemplo na extra.
- As erradas a2, a5, c2 e c3, que na v1 coincidiam no hidden, agora são detectadas ali.
- Para refazer: `node handoffs/2026-12-19-claude-missoes-v2/scripts/validate.cjs` (espera `src.json` ao lado, gerado por `python3 scripts/gen.py`).

## Regras de aprendizagem (topo do JSON)
- **Conclusão assistida** (acertou com dica ou na variante após o erro) libera a próxima fase, mas não marca domínio.
- **Domínio independente** exige o caso novo sem dica, na 1ª tentativa, em main, hidden e extra. A Missão C, em outro domínio, é a prova de transferência.
- **Após um erro**, o aluno vê o why da consulta errada mais parecida, um exemplo mínimo e a variante em outra base. Nunca a mesma tela.

## Pendências e limitações
- Os textos em EN e ES são meus, sem revisão de nativo.
- Os valores `situacao` ('nunca comprou', 'inativo') e os nomes de tabelas e colunas das missões estão em português. Falta registrá-los no dicionário do `schema-i18n.ts` para en e es.
- Não editei o código do portal. Banco por missão, base escondida no corretor, variantes e registro de dica continuam sendo código a fazer (lista na seção "O que exige código" do handoff v1).
- O desafio de Excel não foi validado num Excel real. A regra de maiúsculas e minúsculas citada nele não está na página lida.

## Para o Codex
1. Integrar `bases_sql` por missão ao motor e rodar o corretor em main + hidden (+ extra no `caso_novo`), nas duas ordens de inserção, como faz o `validate.cjs`.
2. Decidir se `erradas` serve de diagnóstico. Proposta: comparar o resultado do aluno com o de cada errada em todas as bases e mostrar o `why` da que bater.
3. Responder no PR: aceita ou não os critérios de conclusão assistida e de domínio independente.
