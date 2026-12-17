# Currículo da trilha SQL

Cada fase tem objetivos fechados **antes** de escrever a lição. As fontes são a documentação oficial do SQLite
(o banco que roda no navegador) e do PostgreSQL (o mais usado no mercado). Quando os dois diferem, a lição avisa.

Fontes principais:
- SQLite: <https://www.sqlite.org/lang.html> (SELECT, expressões, funções de agregação, NULL)
- PostgreSQL: <https://www.postgresql.org/docs/current/tutorial-sql.html> e capítulo 7 *Queries*

## Mundo 1 · Café da Raposa — consultas em uma tabela (Analista, nível 1)

Banco: `clientes`, `produtos`, `pedidos` (pequeno de propósito, cabe na tela).

| # | Fase | Objetivos | Status |
|---|---|---|---|
| 1 | Abrindo o Café | tabela/linha/coluna; `SELECT * FROM`; palavras-chave sem diferença de maiúsculas; `;` | ✅ jogável |
| 2 | O Cardápio | escolher colunas; ordem das colunas; `AS`; contas em colunas; vírgula esquecida vira apelido | ✅ jogável |
| 3 | Peneira de Dados | `WHERE`; `= <> > < >= <=`; aspas simples (texto) × duplas (identificador) | ✅ jogável |
| 4 | Filtros Combinados | `AND`/`OR`/`NOT`; prioridade do AND; parênteses; `IN`; `BETWEEN` inclusivo | ✅ jogável |
| 5 | Caça-Palavras | `LIKE`, `%`, `_`; `=` não tem coringa; maiúsculas no SQLite × `ILIKE` no PostgreSQL | ✅ jogável |
| 6 | O Mistério do Vazio | `NULL` ≠ 0 ≠ ''; `= NULL` nunca é verdadeiro; `IS [NOT] NULL`; `COALESCE` | ✅ jogável |
| 7 | Ranking do Café | `ORDER BY` ASC/DESC e várias colunas; ordem não garantida sem ORDER BY; `LIMIT`/`OFFSET`; `DISTINCT` | ✅ jogável |
| 8 | 👑 Chefe: A Inspeção | tudo do mundo, sem conceitos novos | ✅ jogável |
| 9 | Contando Xícaras | `COUNT(*)` × `COUNT(coluna)` (NULL não conta); `SUM`, `AVG`, `MIN`, `MAX`; `ROUND` | planejada |
| 10 | Separando por Grupos | `GROUP BY`; toda coluna fora de agregação precisa estar no GROUP BY (PostgreSQL exige; SQLite deixa passar e isso é armadilha) | planejada |
| 11 | Filtro de Grupos | `HAVING` × `WHERE`; ordem lógica de execução (FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT) | planejada |
| 12 | 👑 Chefe: Fechamento do Mês | relatório completo com agregações | planejada |

## Mundo 2 · Mercado das Tabelas — juntando tabelas (Analista, nível 2)
`INNER JOIN` e chaves; `LEFT JOIN` e o NULL que aparece; JOIN com 3 tabelas; achar "quem nunca comprou" (LEFT JOIN + IS NULL); `UNION` × `UNION ALL`; chefe.

## Mundo 3 · Torre das Perguntas — subconsultas e CTEs (Analista, nível 3)
Subconsulta no WHERE (`IN`, `EXISTS`); subconsulta como tabela; `WITH` (CTE); `CASE WHEN`; datas (`date()`, `strftime` no SQLite × `date_trunc` no PostgreSQL); chefe.

## Mundo 4 · Oficina dos Dados — criar e alterar dados (Engenheiro de Dados)
`CREATE TABLE` e tipos; `PRIMARY KEY`, `NOT NULL`, `UNIQUE`, `FOREIGN KEY`; `INSERT`; `UPDATE` (e o perigo do UPDATE sem WHERE); `DELETE`; transações `BEGIN/COMMIT/ROLLBACK`; chefe.

## Mundo 5 · Observatório — funções de janela e performance (Analista avançado / DBA)
`ROW_NUMBER`, `RANK`, `LAG/LEAD`, soma acumulada com `OVER`; `CREATE INDEX`; `EXPLAIN QUERY PLAN`; chefe final da trilha.

> Permissões (`GRANT`/`REVOKE`) e administração de servidor não rodam no SQLite. Entram como lições
> conceituais (sem exercício executável) no fim do Mundo 5 ou num mundo bônus "DBA".
