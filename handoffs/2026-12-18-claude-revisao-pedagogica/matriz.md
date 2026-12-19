# Matriz pedagógica da trilha SQL (fases 1 a 21), revisão 64da02c

Lido: `src/content/sql/w1/l01..l21.ts`, `src/engine/sqlCore.ts` (corretor), `src/components/LessonPlayer.tsx`, `Steps.tsx`, `docs/curriculo-sql.md`. Banco: `clientes` (10), `produtos` (12), `pedidos` (20).

Legenda de risco de acerto por pista: **A** alto, **M** médio, **B** baixo.
"Produz" = o que o aluno de fato entrega (escolhe, ordena blocos ou escreve SQL).

| # | Objetivo observável (o aluno consegue...) | Pré-requisitos | Produz | Risco por pista | Lacuna principal |
|---|---|---|---|---|---|
| 1 | Ler uma tabela inteira e escolher colunas com SELECT/FROM | nenhum | 3 SQL curtos, 1 montagem | A: o enunciado dita tabela e colunas em negrito | Nenhuma pergunta "qual tabela responde isso?" |
| 2 | Seguir uma chave estrangeira com WHERE id = n | 1 | 3 SQL com filtro por id | A: o id é dado no enunciado | Não pede descobrir o id (ex.: achar o id do Bruno primeiro) |
| 3 | Distinguir tipos e NULL com typeof() | 1 | 3 SQL com typeof | M | typeof é específico do SQLite; falta o equivalente (pg_typeof) no texto do exercício |
| 4 | Escolher colunas, criar colunas calculadas com AS e concatenar | 1 | 4 SQL | M: apelido e fórmula são ditados | `||` é SQLite/PostgreSQL; MySQL usa CONCAT. Não há caso sem fórmula dada |
| 5 | Filtrar com WHERE, AND/OR/NOT, IN, BETWEEN, LIKE | 4 | 3 SQL + montagem | M | Precedência AND/OR só em escolha; nenhum exercício em que esquecer parênteses passe no banco (dados não discriminam) |
| 6 | Tratar NULL com IS NULL e COALESCE; NOT IN com NULL | 5 | 4 SQL | M | Bom. Falta prever o resultado de `NOT IN` com NULL antes de executar |
| 7 | Ordenar, paginar, DISTINCT | 4 | 4 SQL ordenados | B | Sem empate no ORDER BY sem desempate (ordem instável não é cobrada) |
| 8 | Funções de texto, número, data e CASE | 4-6 | 5 SQL | M: CASE ditado faixa por faixa | strftime é SQLite; PostgreSQL usa to_char. Divisão inteira aparece só em texto |
| 9 | COUNT(*) × COUNT(col) × COUNT(DISTINCT), SUM/AVG/MIN/MAX | 6 | 5 SQL | M | Sem previsão numérica antes de executar |
| 10 | GROUP BY e HAVING simples | 9 | 4 SQL | M | Coluna fora do GROUP BY: SQLite aceita (coluna "nua"); o corretor não pega esse erro porque o resultado pode bater |
| 11 | Ordem lógica de execução e depuração WHERE × HAVING | 10 | 4 SQL (1 de correção) | B | Boa fase. Falta caso em que WHERE e HAVING dão resultados diferentes com os mesmos dados (dados atuais pouco discriminam) |
| 12 | Chefe: combinar tudo do Mundo 1 e definir "vende mal" | 1-11 | 7 SQL | M: cada relatório diz a cláusula | Caso aberto tem definição dada; ok para nível 1 |
| 13 | INNER JOIN com ON e apelidos | 2, 10 | 4 SQL | M: tabelas e chaves ditadas | Nenhum exercício escolhe sozinho qual chave liga as tabelas |
| 14 | LEFT JOIN + IS NULL ("quem não tem") | 13, 6 | 4 SQL | **A**: só existem 2 produtos sem pedido; `SELECT 'Croissant' UNION ALL SELECT 'Cookie de Chocolate'` passa no corretor (verificado) | **Todo cliente tem pedido**: o caso clássico "clientes sem pedido" não é praticável neste banco |
| 15 | Linhas multiplicadas, ON × WHERE, contagem certa | 14 | 4 SQL | M | Bom conteúdo; sem cliente sem pedido, o erro COUNT(*) × COUNT(p.id) só aparece no filtro por status |
| 16 | FULL, CROSS, SELF JOIN | 14 | 4 SQL | M | FULL/RIGHT exigem SQLite ≥ 3.39 e não existem no MySQL (citado). Gerente → funcionário só em texto |
| 17 | 3+ tabelas, N-N, COUNT DISTINCT | 13-15 | 4 SQL | M | Repete a contagem inflada da 15 (aceitável como revisão) |
| 18 | UNION/UNION ALL/INTERSECT/EXCEPT | 13 | 4 SQL | M | EXCEPT por (id, nome) correto; falta mostrar o risco de comparar por nome (duplicatas somem) |
| 19 | Subconsultas no WHERE/FROM, correlacionadas, IN × EXISTS | 9, 14 | 5 SQL | M | NOT IN com NULL bem coberto |
| 20 | CTE, várias CTEs, recursiva | 19 | 4 SQL | M | `date(dia,'+1 day')` é SQLite; PostgreSQL usa generate_series (citado em tip) |
| 21 | Chefe: "quem sumiu?" | 13-20 | 6 SQL | M | **A solução oficial do caso aberto usa INNER JOIN**: um cliente que nunca comprou ou que só cancelou não aparece como "sumido". Verificado inserindo um cliente sem pedido: o resultado não muda (5 linhas). Ou a definição diz "quem já comprou", ou a solução precisa de LEFT JOIN |

## Achados que valem para todas as fases (prioridade: transferência)

1. **Sem transferência medida.** Todo exercício usa o mesmo banco do Café e o enunciado nomeia tabela, colunas e muitas vezes a cláusula. Não existe nenhum passo "caso novo sem pista em outro domínio". A Missão C propõe um.
2. **Resposta decorada passa.** O corretor compara só o resultado no banco visível (`compareResults` em `sqlCore.ts`). Com 2 a 6 linhas esperadas, digitar os valores literais passa. Proposta: rodar também num **banco escondido** com o mesmo schema (ver `hidden` nas missões).
3. **Repetir o erro não é nova tentativa.** Um passo errado volta para o fim da fila com as mesmas alternativas na mesma ordem (`shuffle` com semente fixa `step.id`). Isso mede memória do clique, não domínio. Proposta: variante diferente na volta.
4. **Dica não reduz o crédito de domínio.** XP distingue 1ª tentativa, mas o progresso (estrelas) não registra se a última dica, que quase entrega a resposta, foi aberta.
5. **Feedback do corretor só em português.** `friendlyError` e as mensagens de linhas/colunas de `compareResults` não usam o idioma (en/es recebem texto em pt). O `diagnoseBuild` já é trilíngue.
6. **Previsão antes de executar** só existe como escolha; não há "quantas linhas vão voltar?" com resposta numérica.
7. **`docs/curriculo-sql.md` está desatualizado** (Mundo 1 com 8 fases, Mundo 2 descrito de outro jeito). O mapa aprovado é `curriculo/sql-mapa-de-aprendizado.md`.

## Fontes por conceito (verificadas nesta sessão)

- Ordem de processamento FROM → WHERE → GROUP BY/HAVING; colunas "nuas" aceitas no SQLite e recusadas pela maioria dos bancos; RIGHT/FULL JOIN no SQLite: https://www3.sqlite.org/lang_select.html (lida em 19/12/2026).
- WHERE filtra linhas antes dos grupos, HAVING filtra grupos depois: https://www.postgresql.org/docs/current/tutorial-agg.html (lida).
- LEFT OUTER JOIN preenche com NULL as colunas da direita sem par: https://www.postgresql.org/docs/current/tutorial-join.html (lida).
- Sequência de referência de mercado (lições 6 a 12: JOIN, OUTER JOIN, NULL, expressões, agregação 1 e 2, ordem de execução): https://www.sqlbolt.com/topics (lida).
- Alura, curso "SQL: funções de agregação" (agregação, GROUP BY, HAVING): https://www.alura.com.br/curso-online-sql-funcoes-agregacao (lida; a ementa pública só mostra 1 módulo, sem detalhe).

**Não verifiquei:** ementas completas da Alura (as páginas públicas não abrem o detalhe dos módulos); a versão exata do SQLite dentro do sql.js do app (o agente de conteúdo relatou 3.54.1; aqui validei em 3.53.1, que já tem RIGHT/FULL JOIN).
