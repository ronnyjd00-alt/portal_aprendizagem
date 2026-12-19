Branch claude/transferencia-aplicada-v3 (base main dee944e). Só local+remota da branch; nada publicado nem mesclado.
Código: 0c0d394 (bloco 1).
Concluído: SQL sq-9 (caso da liga: previsão de INNER JOIN, consulta, depuração de NULL no WHERE) e sq-10 (transferência: locadora, contagem, ordem e empate). 3 bases por caso (visível + 2 independentes: homônimos, duplicata, NULL, fronteiras, zero resultados). Aceita NOT EXISTS/NOT IN/LEFT JOIN equivalentes. guardSql recusa WITH RECURSIVE/PRAGMA/ATTACH/ZEROBLOB (o sql.js não é interrompível; a proteção é só de UX, não segurança no cliente).
Em andamento: Excel operação comercial, Python/Power BI, idiomas ramificados, retenção.
Rotas: /aprender/sq-9, /aprender/sq-10 (catálogo SQL agora 31 fases).
Evidência: tests/learn-sql-cases.test.ts (8), learn-sql, learn-catalog, learn-quality.
Limites: dados reservados ficam no bundle do cliente (não são segredo); literal que passa por sorte falha em outra base, testado.
