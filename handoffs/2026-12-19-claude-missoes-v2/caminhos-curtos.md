# Caminhos curtos (até 5 decisões) para as fases 10, 13, 14 e 15

Ideia: quem já sabe não precisa passar pelas ~15 etapas da fase. O caminho curto tem até 5 decisões significativas, sempre na sequência **prever → montar → depurar → executar → caso novo**. Acertar o caso novo sozinho (sem dica, 1ª tentativa, em todas as bases) marca domínio e pula a fase. Errar qualquer uma manda para a fase completa, no passo que ensina aquele ponto (conclusão assistida).

Bases: o banco do Café da fase, mais as bases das missões (`missoes.json`). **Atenção:** no banco atual do Café todo cliente tem pedido, então "quem não tem pedido" volta vazio (conferido no sql.js: com um cliente a mais sem pedido, a consulta passa a trazer esse cliente). Por isso as fases 14 e 15 usam a base da Missão A no caso novo.

## Fase 10: Contando por grupo
1. **Prever** (Café): quantas linhas tem `SELECT cidade, COUNT(*) FROM clientes WHERE idade >= 30 GROUP BY cidade`? Resposta: 4 (conferido). Distrator: 5 cidades, mas sem nenhum cliente de 30+ uma delas não vira grupo.
2. **Montar**: missão B, b2 (WHERE + GROUP BY + HAVING com distratores `WHERE SUM(...)` e `HAVING status`).
3. **Depurar**: missão B, b3 (coluna fora do GROUP BY: aceita no SQLite, recusada no PostgreSQL).
4. **Executar**: missão B, b4 (grupo de duas colunas, COUNT(valor) × COUNT(*)).
5. **Caso novo**: missão B, b5 (ranking com empate e desempate em dois níveis), conferido em main, hidden e extra.

## Fase 13: INNER JOIN
1. **Prever**: missão A, a1 (quantas linhas o INNER devolve: 8; o pedido órfão não entra).
2. **Montar** (Café): nome do cliente e data dos pedidos cancelados. Blocos: `SELECT c.nome, p.data` / `FROM pedidos p` / `JOIN clientes c ON c.id = p.cliente_id` / `WHERE p.status = 'cancelado'`. Distratores: `ON c.id = p.produto_id` (chave errada), `ON c.nome = p.cliente_id`. Resultado: Diego 2026-11-05, Gabi 2026-11-21 (conferido).
3. **Depurar**: coluna ambígua (`SELECT id, nome FROM pedidos p JOIN clientes c ...`): o banco não sabe de qual tabela é o `id`. Qualifique com `c.` ou `p.`.
4. **Executar** (Café): a fase 13 já tem bons exercícios (`s2`, `s3`); usar um deles com o banco escondido.
5. **Caso novo**: missão C, c1 seguida de uma junção leitores × emprestimos (nome do leitor e livro em novembro), sem dica, em main, hidden e extra.

## Fase 14: Quem ficou de fora (LEFT JOIN + IS NULL)
1. **Prever**: missão A, a1 (LEFT devolve 10, INNER 8: a diferença são os clientes sem par).
2. **Montar**: missão A, a2 (com distratores `= NULL` e `p.valor IS NULL`).
3. **Depurar**: missão C, c4 (filtro do lado direito no WHERE zera o resultado).
4. **Executar**: missão A, a5 (quem nunca comprou, incluindo quem só cancelou).
5. **Caso novo**: missão C, c2 (outro domínio, período no ON, bordas de data), em main, hidden e extra.

## Fase 15: Armadilhas do JOIN
1. **Prever**: quantos pedidos a Ana(1) da missão A "ganha" ao juntar? (3 linhas, por isso SUM e COUNT inflam se você juntar duas tabelas de muitos).
2. **Montar**: missão A, a3 corrigida (COUNT(p.id) com LEFT JOIN).
3. **Depurar**: missão A, a4 errada 1 (filtro de status no WHERE apaga quem tem 0).
4. **Executar**: missão A, a4 (condição no ON, COUNT(p.id), agrupar por id).
5. **Caso novo**: missão A, a6 (separar "nunca comprou" de "inativo" com MAX(data) no HAVING), em main, hidden e extra.

Critério de cada decisão: o mesmo de `missoes.json` (campo `criterio`, em PT/EN/ES).
