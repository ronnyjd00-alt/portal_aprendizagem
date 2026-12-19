# Relatório de detecção das consultas erradas (missões v2)

Motor: sql.js do portal (SQLite 3.54.1) (o mesmo sql.js do portal, `node_modules/sql.js`). Cada base foi testada em duas ordens de inserção.

"detecta" = o resultado difere do oficial nas duas ordens. Comparação por multiconjunto (com duplicatas) ou por ordem exata quando a decisão é ordered.

| Decisão | Consulta errada (início) | main | hidden | extra |
|---|---|---|---|---|
| a2 | `SELECT id, nome FROM clientes WHERE id NOT IN (SELECT cliente_id FROM pedidos)…` | detecta | detecta | NÃO detecta |
| a2 | `SELECT c.id, c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.valor IS…` | detecta | detecta | detecta |
| a2 | `SELECT c.id, c.nome FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id WHERE p.id IS N…` | detecta | detecta | detecta |
| a3 | `SELECT c.id, c.nome, COUNT(*) AS pedidos FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = …` | detecta | detecta | detecta |
| a4 | `SELECT c.id, c.nome, COUNT(p.id) AS entregues FROM clientes c LEFT JOIN pedidos p ON p.cliente_…` | detecta | detecta | detecta |
| a4 | `SELECT c.id, c.nome, COUNT(*) AS entregues FROM clientes c LEFT JOIN pedidos p ON p.cliente_id …` | detecta | detecta | detecta |
| a4 | `SELECT c.nome, COUNT(p.id) AS entregues FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c…` | detecta | detecta | detecta |
| a5 | `SELECT c.id, c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.status <…` | detecta | detecta | detecta |
| a5 | `SELECT c.id, c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.id IS NU…` | detecta | detecta | detecta |
| a5 | `SELECT nome, cidade FROM clientes EXCEPT SELECT c.nome, c.cidade FROM clientes c JOIN pedidos p…` | detecta | detecta | detecta |
| a6 | `SELECT c.id, c.nome, CASE WHEN MAX(p.data) IS NULL THEN 'nunca comprou' ELSE 'inativo' END AS s…` | detecta | detecta | detecta |
| a6 | `SELECT c.id, c.nome, CASE WHEN MAX(p.data) IS NULL THEN 'nunca comprou' ELSE 'inativo' END AS s…` | detecta | detecta | detecta |
| a6 | `SELECT c.id, c.nome, 'inativo' AS situacao FROM clientes c JOIN pedidos p ON p.cliente_id = c.i…` | detecta | detecta | detecta |
| b2 | `SELECT regiao, SUM(valor) AS total FROM vendas GROUP BY regiao HAVING SUM(valor) > 150…` | detecta | detecta | detecta |
| b2 | `SELECT regiao, SUM(valor) AS total FROM vendas GROUP BY regiao HAVING SUM(valor) > 150 AND stat…` | detecta | detecta | detecta |
| b3 | `SELECT regiao, vendedor, SUM(valor) AS total FROM vendas WHERE status = 'pago' GROUP BY regiao…` | detecta | detecta | NÃO detecta |
| b4 | `SELECT regiao, vendedor, COUNT(*) AS vendas FROM vendas WHERE status = 'pago' GROUP BY regiao, …` | detecta | detecta | detecta |
| b4 | `SELECT regiao, vendedor, COUNT(valor) AS vendas FROM vendas WHERE status = 'pago' GROUP BY regi…` | detecta | detecta | NÃO detecta |
| b5 | `SELECT regiao, SUM(valor) AS total, COUNT(*) AS vendas FROM vendas WHERE status = 'pago' GROUP …` | NÃO detecta | NÃO detecta | detecta |
| b5 | `SELECT regiao, SUM(valor) AS total, COUNT(*) AS vendas FROM vendas WHERE status = 'pago' GROUP …` | detecta | detecta | detecta |
| b5 | `SELECT regiao, SUM(valor) AS total, COUNT(valor) AS vendas FROM vendas WHERE status = 'pago' GR…` | detecta | detecta | detecta |
| c2 | `SELECT l.id, l.nome, l.bairro FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id WHE…` | detecta | detecta | detecta |
| c2 | `SELECT DISTINCT l.id, l.nome, l.bairro FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id =…` | detecta | detecta | detecta |
| c2 | `SELECT l.id, l.nome, l.bairro FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id AND…` | detecta | detecta | detecta |
| c3 | `SELECT l.bairro, COUNT(*) AS leitores FROM leitores l WHERE l.id IN (SELECT leitor_id FROM empr…` | detecta | detecta | detecta |
| c3 | `SELECT l.bairro, COUNT(*) AS leitores FROM leitores l JOIN emprestimos e ON e.leitor_id = l.id …` | detecta | detecta | detecta |

"NÃO detecta" só aparece na base extra de decisões que não são caso_novo; ali a extra não é exigida.

Regras checadas pelo validador (0 falhas):
- toda errada é detectada em main e hidden; nas decisões caso_novo, também na extra;
- a errada de b5 sem desempate (depende da ordem implícita do SQLite) tem contraexemplo na base extra; em main e hidden ela coincide por acaso, e isso é esperado: não se conta com a ordem implícita;
- toda alternativa equivalente dá o mesmo resultado em todas as bases e nas duas ordens;
- toda solução é determinística (mesmo resultado nas duas ordens) e não é vazia em main e hidden.

Correções desta rodada em relação à v1: a2 (valor NULL no hidden), a5 (cliente com pedido entregue e cancelado no hidden), c2 (leitor com empréstimo dentro e fora de novembro e borda 30/11 no hidden), c3 (mesmo livro emprestado duas vezes no hidden), b5 (desempate por número de vendas, empates em main, hidden e empate triplo na extra), nova a6 separando "nunca comprou" de "inativo".
