import sqlite3, json, re
def run(setup, q):
    c = sqlite3.connect(':memory:'); c.executescript(setup)
    cur = c.execute(q); cols=[d[0] for d in cur.description]; rows=[list(r) for r in cur.fetchall()]; c.close()
    return cols, rows
def key(rows, ordered):
    n=[tuple(round(v,2) if isinstance(v,float) else v for v in r) for r in rows]
    return n if ordered else sorted(n, key=repr)
errors=[]
def res(setup, q): return run(setup,q)[1]

# ---------- datasets ----------
A_SCHEMA = """CREATE TABLE clientes (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, cidade TEXT);
CREATE TABLE pedidos (id INTEGER PRIMARY KEY, cliente_id INTEGER REFERENCES clientes(id), valor REAL, status TEXT NOT NULL);"""
A_MAIN = A_SCHEMA + """
INSERT INTO clientes VALUES (1,'Ana','Recife'),(2,'Bia','Natal'),(3,'Caio','Recife'),(4,'Ana','Natal'),(5,'Davi',NULL),(6,'Eva','Natal');
INSERT INTO pedidos VALUES (10,1,50.0,'entregue'),(11,1,30.0,'entregue'),(12,1,20.0,'cancelado'),(13,3,40.0,'cancelado'),(14,4,NULL,'entregue'),(15,6,25.0,'entregue'),(16,NULL,99.0,'entregue');"""
# dados escondidos (mesmo schema, valores diferentes) para impedir resposta decorada
A_HIDDEN = A_SCHEMA + """
INSERT INTO clientes VALUES (1,'Rui','Belém'),(2,'Rui','Belém'),(3,'Lia','Manaus'),(4,'Téo','Manaus');
INSERT INTO pedidos VALUES (1,1,10.0,'entregue'),(2,1,15.0,'entregue'),(3,1,5.0,'entregue'),(4,3,8.0,'cancelado'),(5,NULL,1.0,'entregue');"""

B_SCHEMA = """CREATE TABLE vendas (id INTEGER PRIMARY KEY, vendedor TEXT NOT NULL, regiao TEXT NOT NULL, valor REAL, status TEXT NOT NULL);"""
B_MAIN = B_SCHEMA + """
INSERT INTO vendas VALUES
 (1,'Lia','Norte',100,'pago'),(2,'Lia','Norte',50,'estornado'),(3,'Rui','Norte',70,'pago'),
 (4,'Rui','Sul',120,'pago'),(5,'Téo','Sul',60,'pago'),(6,'Téo','Sul',NULL,'pago'),
 (7,'Mia','Leste',90,'pago'),(8,'Mia','Leste',80,'pago'),(9,'Lia','Leste',10,'estornado'),
 (10,'Rui','Oeste',300,'estornado');"""
B_HIDDEN = B_SCHEMA + """
INSERT INTO vendas VALUES (1,'Ivo','Centro',100,'pago'),(2,'Ivo','Centro',90,'pago'),(3,'Ana','Centro',500,'estornado'),
 (4,'Ana','Praia',80,'pago'),(5,'Ana','Praia',NULL,'pago'),(6,'Ivo','Serra',10,'pago');"""

C_SCHEMA = """CREATE TABLE leitores (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, bairro TEXT NOT NULL);
CREATE TABLE emprestimos (id INTEGER PRIMARY KEY, leitor_id INTEGER NOT NULL REFERENCES leitores(id), livro TEXT NOT NULL, data TEXT NOT NULL, devolvido INTEGER NOT NULL);"""
C_MAIN = C_SCHEMA + """
INSERT INTO leitores VALUES (1,'Iara','Centro'),(2,'Joel','Centro'),(3,'Kátia','Vila'),(4,'Luan','Vila'),(5,'Maya','Porto'),(6,'Nico','Vila');
INSERT INTO emprestimos VALUES
 (1,1,'Dom Casmurro','2026-10-02',1),(2,1,'Iracema','2026-11-05',1),(3,1,'O Cortiço','2026-11-20',0),
 (4,3,'Iracema','2025-12-10',1),(5,4,'Dom Casmurro','2026-11-11',1),(6,4,'Dom Casmurro','2026-11-30',0),
 (7,6,'Macunaíma','2026-09-15',1),(8,6,'Iracema','2026-11-01',1);"""
C_HIDDEN = C_SCHEMA + """
INSERT INTO leitores VALUES (1,'Ota','Sé'),(2,'Pia','Sé'),(3,'Quim','Lapa');
INSERT INTO emprestimos VALUES (1,1,'X','2026-11-02',1),(2,1,'Y','2026-11-03',1),(3,3,'Z','2024-01-01',1);"""

def step(**k): return k

missions = []
# ======================= MISSÃO A =======================
A = dict(id='missao-a-clientes-sem-pedido', titulo={'pt':'Quem nunca comprou?','en':'Who never bought?','es':'¿Quién nunca compró?'},
  conceitos=['INNER × LEFT JOIN','LEFT JOIN + IS NULL','linhas multiplicadas','COUNT(*) × COUNT(p.id)','filtro no ON × WHERE'],
  dataset={'schema':A_SCHEMA,'main':A_MAIN,'hidden':A_HIDDEN,
    'adversarial':['Bia e Davi não têm pedido','Caio só tem pedido cancelado','Ana(1) tem 3 pedidos (duplica linhas)','duas clientes chamadas Ana (ids 1 e 4): agrupar por nome mistura as duas','pedido 14 com valor NULL','pedido 16 sem cliente (cliente_id NULL, órfão)','Davi tem cidade NULL']},
  decisoes=[
   step(id='a1', fase='prever', tipo_existente='choice',
     pergunta={'pt':'Sem executar: quantas linhas cada consulta devolve? (1) INNER JOIN (2) LEFT JOIN, ambas partindo de clientes.','en':'Without running: how many rows does each query return? (1) INNER JOIN (2) LEFT JOIN, both starting from clientes.','es':'Sin ejecutar: ¿cuántas filas devuelve cada consulta? (1) INNER JOIN (2) LEFT JOIN, ambas desde clientes.'},
     code="SELECT c.nome, p.id FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id;\nSELECT c.nome, p.id FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id;",
     verificar=["SELECT c.nome, p.id FROM clientes c INNER JOIN pedidos p ON p.cliente_id = c.id","SELECT c.nome, p.id FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id"],
     opcoes=[('6 e 8',True,'INNER só mantém pares: 3 da Ana(1), 1 do Caio, 1 da Ana(4), 1 da Eva. O LEFT soma Bia e Davi com p.id NULL. O pedido 16 não tem cliente e some nos dois.'),
             ('7 e 8',False,'Você contou o pedido 16. Ele não tem cliente_id, então não casa com nenhum cliente e não entra partindo de clientes.'),
             ('6 e 6',False,'O LEFT JOIN mantém todo cliente da esquerda, mesmo sem par: Bia e Davi entram com NULL.'),
             ('4 e 6',False,'Você contou clientes, não pares. A Ana(1) tem 3 pedidos, então aparece 3 vezes.')]),
   step(id='a2', fase='montar', tipo_existente='build',
     prompt={'pt':'Monte a consulta com o nome dos clientes que nunca fizeram pedido.','en':'Build the query with the names of customers who never ordered.','es':'Arma la consulta con el nombre de los clientes que nunca hicieron un pedido.'},
     answer=['SELECT c.nome','FROM clientes c','LEFT JOIN pedidos p ON p.cliente_id = c.id','WHERE p.id IS NULL'],
     distractors=['INNER JOIN pedidos p ON p.cliente_id = c.id','WHERE p.id = NULL','WHERE p.valor IS NULL'],
     distractorWhy={'INNER JOIN pedidos p ON p.cliente_id = c.id':'O INNER descarta quem não tem par: justamente quem você procura.',
                    'WHERE p.id = NULL':'Nada é igual a NULL; a comparação dá desconhecido e não traz linha. Use IS NULL.',
                    'WHERE p.valor IS NULL':'valor pode ser NULL num pedido que existe (pedido 14). Teste a chave do lado direito, p.id, que só é NULL quando não houve par.'},
     solucao="SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.id IS NULL",
     alternativas=["SELECT nome FROM clientes c WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id)",
                   "SELECT nome FROM clientes WHERE id NOT IN (SELECT cliente_id FROM pedidos WHERE cliente_id IS NOT NULL)"],
     erradas={"SELECT nome FROM clientes WHERE id NOT IN (SELECT cliente_id FROM pedidos)":'NOT IN com um NULL na lista (pedido 16) nunca é verdadeiro: volta vazio. Filtre o NULL ou use NOT EXISTS.',
              "SELECT c.nome FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.valor IS NULL":'Trouxe também a Ana(4), que tem pedido com valor vazio. Teste p.id.'},
     ordered=False),
   step(id='a3', fase='depurar', tipo_existente='mistake',
     prompt={'pt':'Esta consulta deveria contar os pedidos de cada cliente, com 0 para quem não pediu. Bia e Davi aparecem com 1. Por quê?','en':'This query should count each customer\'s orders, with 0 for those who never ordered. Bia and Davi show 1. Why?','es':'Esta consulta debería contar los pedidos de cada cliente, con 0 para quien no pidió. Bia y Davi salen con 1. ¿Por qué?'},
     wrongCode="SELECT c.id, c.nome, COUNT(*) AS pedidos FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.id, c.nome",
     opcoes=[('COUNT(*) conta a linha que o LEFT JOIN criou com NULL; COUNT(p.id) ignora NULL e daria 0.',True,'Exemplo mínimo: uma linha (Bia, NULL) dá COUNT(*) = 1 e COUNT(p.id) = 0.'),
             ('Falta ORDER BY.',False,'A ordem não muda contagem.'),
             ('O LEFT JOIN deveria ser INNER.',False,'Com INNER, Bia e Davi somem; o pedido era mostrá-los com 0.'),
             ('Precisa agrupar só por nome.',False,'Agrupar por nome junta as duas Anas (ids 1 e 4) num grupo só: 4 pedidos que não são de uma pessoa.')],
     solucao="SELECT c.id, c.nome, COUNT(p.id) AS pedidos FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.id, c.nome",
     ordered=False),
   step(id='a4', fase='executar', tipo_existente='sql',
     prompt={'pt':'Mostre id, nome e quantos pedidos ENTREGUES cada cliente tem (coluna entregues), incluindo quem tem 0.','en':'Show id, name and how many DELIVERED orders each customer has (column entregues), including those with 0.','es':'Muestra id, nombre y cuántos pedidos ENTREGADOS tiene cada cliente (columna entregues), incluyendo a quien tiene 0.'},
     solucao="SELECT c.id, c.nome, COUNT(p.id) AS entregues FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'entregue' GROUP BY c.id, c.nome",
     alternativas=["SELECT c.id, c.nome, (SELECT COUNT(*) FROM pedidos p WHERE p.cliente_id = c.id AND p.status = 'entregue') AS entregues FROM clientes c",
                   "SELECT c.id, c.nome, SUM(CASE WHEN p.status = 'entregue' THEN 1 ELSE 0 END) AS entregues FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id GROUP BY c.id, c.nome"],
     erradas={"SELECT c.id, c.nome, COUNT(p.id) AS entregues FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.status = 'entregue' GROUP BY c.id, c.nome":'O filtro no WHERE roda depois do JOIN e apaga as linhas com NULL: Bia, Caio e Davi somem. Leve a condição para o ON.',
              "SELECT c.id, c.nome, COUNT(*) AS entregues FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'entregue' GROUP BY c.id, c.nome":'COUNT(*) conta a linha vazia do LEFT JOIN: quem tem 0 aparece com 1. Use COUNT(p.id).'},
     dicas={'pt':['Todos os clientes precisam aparecer: qual JOIN mantém a esquerda inteira?','Onde a condição de status não apaga clientes: no ON ou no WHERE?','LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = \'entregue\', e conte p.id.']},
     ordered=False),
   step(id='a5', fase='caso_novo', tipo_existente='sql',
     prompt={'pt':'Campanha de reativação: nome e cidade dos clientes que não têm NENHUM pedido entregue (inclui quem nunca pediu e quem só cancelou). Sem dicas.','en':'Reactivation campaign: name and city of customers with NO delivered order (includes those who never ordered and those who only cancelled). No hints.','es':'Campaña de reactivación: nombre y ciudad de los clientes sin NINGÚN pedido entregado (incluye a quien nunca pidió y a quien solo canceló). Sin pistas.'},
     solucao="SELECT c.nome, c.cidade FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.status = 'entregue' WHERE p.id IS NULL",
     alternativas=["SELECT nome, cidade FROM clientes c WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id AND p.status = 'entregue')"],
     erradas={"SELECT c.nome, c.cidade FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.status <> 'entregue' OR p.id IS NULL":'Pega quem tem algum pedido não entregue, mesmo que tenha outro entregue (Ana(1) entra por causa do cancelado). O critério é "nenhum entregue".'},
     armadilha_variante={'sql':"SELECT nome, cidade FROM clientes EXCEPT SELECT c.nome, c.cidade FROM clientes c JOIN pedidos p ON p.cliente_id = c.id WHERE p.status = 'entregue'",'por_que':'Acerta no banco visível e ERRA no escondido: EXCEPT compara (nome, cidade) e apaga duplicatas, então dois Rui de Belém viram um só. Compare por id. Bom exemplo de acerto por sorte que o banco escondido pega.'},
     ordered=False, sem_dicas=True),
  ])
missions.append(A)

# ======================= MISSÃO B =======================
B = dict(id='missao-b-where-group-having', titulo={'pt':'Filtrar antes ou depois de agrupar?','en':'Filter before or after grouping?','es':'¿Filtrar antes o después de agrupar?'},
  conceitos=['WHERE filtra linhas antes do grupo','GROUP BY define o grupo','HAVING seleciona grupos','NULL em SUM/COUNT','empates na ordenação'],
  dataset={'schema':B_SCHEMA,'main':B_MAIN,'hidden':B_HIDDEN,
    'adversarial':['vendas estornadas que mudam os totais','venda 6 com valor NULL','Oeste só tem venda estornada (some com o WHERE)','Norte e Leste empatam em 170 depois do filtro','Lia vende em duas regiões (grupo vendedor × regiao)']},
  decisoes=[
   step(id='b1', fase='prever', tipo_existente='choice',
     pergunta={'pt':'Sem executar: quantas linhas esta consulta devolve?','en':'Without running: how many rows does this query return?','es':'Sin ejecutar: ¿cuántas filas devuelve esta consulta?'},
     code="SELECT regiao, SUM(valor) FROM vendas WHERE status = 'pago' GROUP BY regiao",
     verificar=["SELECT regiao, SUM(valor) FROM vendas WHERE status = 'pago' GROUP BY regiao"],
     opcoes=[('3',True,'O WHERE tira as estornadas antes de agrupar; o Oeste só tinha estornada, então nem vira grupo.'),
             ('4',False,'Seriam 4 regiões sem o filtro. O WHERE roda antes do GROUP BY e o Oeste fica sem linhas.'),
             ('10',False,'GROUP BY devolve uma linha por grupo, não por venda.'),
             ('1',False,'Sem GROUP BY seria 1 linha; com GROUP BY regiao é uma por região que sobrou.')]),
   step(id='b2', fase='montar', tipo_existente='build',
     prompt={'pt':'Monte: as regiões cujo total PAGO passa de 150, com o total.','en':'Build: regions whose PAID total is above 150, with the total.','es':'Arma: las regiones cuyo total PAGADO supera 150, con el total.'},
     answer=['SELECT regiao, SUM(valor) AS total','FROM vendas',"WHERE status = 'pago'",'GROUP BY regiao','HAVING SUM(valor) > 150'],
     distractors=['WHERE SUM(valor) > 150',"HAVING status = 'pago'",'GROUP BY vendedor'],
     distractorWhy={'WHERE SUM(valor) > 150':'O WHERE roda antes de existir grupo; soma não pode estar ali (o banco recusa).',
                    "HAVING status = 'pago'":'status não é do grupo. O SQLite aceita e pega o status de uma linha qualquer do grupo; o PostgreSQL recusa. Filtre linhas no WHERE.',
                    'GROUP BY vendedor':'O grupo pedido é a região; agrupar por vendedor muda a pergunta.'},
     solucao="SELECT regiao, SUM(valor) AS total FROM vendas WHERE status = 'pago' GROUP BY regiao HAVING SUM(valor) > 150",
     alternativas=["SELECT regiao, total FROM (SELECT regiao, SUM(valor) AS total FROM vendas WHERE status = 'pago' GROUP BY regiao) WHERE total > 150"],
     erradas={"SELECT regiao, SUM(valor) AS total FROM vendas GROUP BY regiao HAVING SUM(valor) > 150":'Sem o WHERE, o estorno de 300 do Oeste e o de 50 do Norte entram na soma: Oeste e Norte passam por causa de dinheiro devolvido.'},
     ordered=False),
   step(id='b3', fase='depurar', tipo_existente='mistake',
     prompt={'pt':'No SQLite esta consulta roda. No PostgreSQL dá erro. Qual é o problema?','en':'In SQLite this query runs. In PostgreSQL it fails. What is wrong?','es':'En SQLite esta consulta funciona. En PostgreSQL da error. ¿Cuál es el problema?'},
     wrongCode="SELECT regiao, vendedor, SUM(valor) AS total FROM vendas WHERE status = 'pago' GROUP BY regiao",
     opcoes=[('vendedor não está no GROUP BY nem numa agregação; o SQLite mostra um vendedor qualquer do grupo.',True,'Exemplo mínimo: Norte tem Lia e Rui; a linha mostra só um nome, escolhido sem regra. Ou agrupe por regiao, vendedor, ou tire vendedor.'),
             ('SUM não funciona com WHERE.',False,'Funciona: o WHERE filtra as linhas que entram na soma.'),
             ('Falta HAVING.',False,'HAVING é opcional; só serve para filtrar grupos.'),
             ('O apelido total é proibido.',False,'Apelido em coluna agregada é permitido.')]),
   step(id='b4', fase='executar', tipo_existente='sql',
     prompt={'pt':'Por região e vendedor, mostre regiao, vendedor e o número de vendas pagas COM valor registrado (coluna vendas), só dos pares com 2 ou mais.','en':'By region and seller, show regiao, vendedor and the number of paid sales WITH a recorded value (column vendas), only pairs with 2 or more.','es':'Por región y vendedor, muestra regiao, vendedor y el número de ventas pagadas CON valor registrado (columna vendas), solo los pares con 2 o más.'},
     solucao="SELECT regiao, vendedor, COUNT(valor) AS vendas FROM vendas WHERE status = 'pago' GROUP BY regiao, vendedor HAVING COUNT(valor) >= 2",
     alternativas=["SELECT regiao, vendedor, COUNT(*) AS vendas FROM vendas WHERE status = 'pago' AND valor IS NOT NULL GROUP BY regiao, vendedor HAVING COUNT(*) >= 2"],
     erradas={"SELECT regiao, vendedor, COUNT(*) AS vendas FROM vendas WHERE status = 'pago' GROUP BY regiao, vendedor HAVING COUNT(*) >= 2":'COUNT(*) conta a venda 6, sem valor: Téo/Sul entra com 2. COUNT(valor) ignora NULL.'},
     dicas={'pt':['O grupo é o par região + vendedor.','Qual COUNT ignora valor vazio?','GROUP BY regiao, vendedor HAVING COUNT(valor) >= 2.']},
     ordered=False),
   step(id='b5', fase='caso_novo', tipo_existente='sql',
     prompt={'pt':'Ranking: regiao e total pago (coluna total), do maior para o menor; em empate, ordem alfabética de região. Sem dicas.','en':'Ranking: regiao and paid total (column total), largest first; on ties, alphabetical by region. No hints.','es':'Ranking: regiao y total pagado (columna total), de mayor a menor; en empate, orden alfabético de región. Sin pistas.'},
     solucao="SELECT regiao, SUM(valor) AS total FROM vendas WHERE status = 'pago' GROUP BY regiao ORDER BY total DESC, regiao",
     alternativas=["SELECT regiao, SUM(valor) AS total FROM vendas WHERE status = 'pago' GROUP BY regiao ORDER BY 2 DESC, 1"],
     erradas={"SELECT regiao, SUM(valor) AS total FROM vendas WHERE status = 'pago' GROUP BY regiao ORDER BY total DESC":'Leste e Norte empatam em 170; sem o desempate, a ordem entre eles não é garantida.'},
     ordered=True, sem_dicas=True),
  ])
missions.append(B)

# ======================= MISSÃO C =======================
C = dict(id='missao-c-transferencia-biblioteca', titulo={'pt':'A biblioteca do bairro','en':'The neighborhood library','es':'La biblioteca del barrio'},
  conceitos=['transferência: LEFT JOIN + IS NULL, filtro no ON, GROUP BY/HAVING em outro domínio, sem pistas'],
  dataset={'schema':C_SCHEMA,'main':C_MAIN,'hidden':C_HIDDEN,
    'adversarial':['Joel e Maya nunca pegaram livro','Kátia só tem empréstimo antigo (2025)','Luan pegou o mesmo livro duas vezes (livros distintos × empréstimos)','empréstimos em aberto (devolvido = 0)','data como texto ISO: comparação por texto funciona só nesse formato']},
  decisoes=[
   step(id='c1', fase='prever', tipo_existente='choice',
     pergunta={'pt':'Quantos leitores aparecem se você listar quem pegou livro em novembro de 2026 (sem repetir)?','en':'How many readers appear if you list who borrowed in November 2026 (no repeats)?','es':'¿Cuántos lectores aparecen si listas quién tomó libros en noviembre de 2026 (sin repetir)?'},
     code="SELECT DISTINCT leitor_id FROM emprestimos WHERE data BETWEEN '2026-11-01' AND '2026-11-30'",
     verificar=["SELECT DISTINCT leitor_id FROM emprestimos WHERE data BETWEEN '2026-11-01' AND '2026-11-30'"],
     opcoes=[('3',True,'Iara, Luan e Nico. Luan pegou duas vezes, mas DISTINCT conta uma.'),('5',False,'Isso conta empréstimos, não leitores.'),('4',False,'Kátia pegou em 2025, fora do período.'),('6',False,'Nem todo leitor pegou livro.')]),
   step(id='c2', fase='caso_novo', tipo_existente='sql',
     prompt={'pt':'A bibliotecária quer convidar quem não pegou nenhum livro em novembro de 2026. Mostre nome e bairro.','en':'The librarian wants to invite those who borrowed nothing in November 2026. Show name and neighborhood.','es':'La bibliotecaria quiere invitar a quien no tomó ningún libro en noviembre de 2026. Muestra nombre y barrio.'},
     solucao="SELECT l.nome, l.bairro FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id AND e.data BETWEEN '2026-11-01' AND '2026-11-30' WHERE e.id IS NULL",
     alternativas=["SELECT nome, bairro FROM leitores l WHERE NOT EXISTS (SELECT 1 FROM emprestimos e WHERE e.leitor_id = l.id AND e.data >= '2026-11-01' AND e.data < '2026-12-01')"],
     erradas={"SELECT l.nome, l.bairro FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id WHERE e.id IS NULL":'Sem o período no ON, Kátia (só pegou em 2025) fica de fora.',
              "SELECT l.nome, l.bairro FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id WHERE e.data NOT BETWEEN '2026-11-01' AND '2026-11-30' OR e.id IS NULL":'Pega quem tem algum empréstimo fora de novembro, mesmo tendo outro dentro (Iara, Nico).'},
     ordered=False, sem_dicas=True),
   step(id='c3', fase='caso_novo', tipo_existente='sql',
     prompt={'pt':'Por bairro: quantos leitores diferentes pegaram 2 ou mais LIVROS DIFERENTES na vida? Mostre bairro e leitores, só bairros com pelo menos 1.','en':'By neighborhood: how many distinct readers borrowed 2 or more DIFFERENT books ever? Show bairro and leitores, only neighborhoods with at least 1.','es':'Por barrio: ¿cuántos lectores distintos tomaron 2 o más LIBROS DISTINTOS alguna vez? Muestra bairro y leitores, solo barrios con al menos 1.'},
     solucao="SELECT l.bairro, COUNT(*) AS leitores FROM leitores l WHERE l.id IN (SELECT leitor_id FROM emprestimos GROUP BY leitor_id HAVING COUNT(DISTINCT livro) >= 2) GROUP BY l.bairro",
     alternativas=["WITH ativos AS (SELECT leitor_id FROM emprestimos GROUP BY leitor_id HAVING COUNT(DISTINCT livro) >= 2) SELECT l.bairro, COUNT(*) AS leitores FROM leitores l JOIN ativos a ON a.leitor_id = l.id GROUP BY l.bairro"],
     erradas={"SELECT l.bairro, COUNT(*) AS leitores FROM leitores l WHERE l.id IN (SELECT leitor_id FROM emprestimos GROUP BY leitor_id HAVING COUNT(*) >= 2) GROUP BY l.bairro":'COUNT(*) conta empréstimos: Luan pegou o mesmo livro duas vezes e entra. Pediu livros diferentes: COUNT(DISTINCT livro).',
              "SELECT l.bairro, COUNT(*) AS leitores FROM leitores l JOIN emprestimos e ON e.leitor_id = l.id GROUP BY l.bairro HAVING COUNT(DISTINCT e.livro) >= 2":'Agrupou por bairro antes de decidir por leitor: o HAVING olha o bairro inteiro e o COUNT(*) conta empréstimos.'},
     ordered=False, sem_dicas=True),
   step(id='c4', fase='justificar', tipo_existente='choice',
     pergunta={'pt':'Um colega escreveu a consulta de c2 com WHERE e.data BETWEEN ... depois do LEFT JOIN. Qual argumento convence ele?','en':'A colleague wrote c2 with WHERE e.data BETWEEN ... after the LEFT JOIN. Which argument convinces them?','es':'Un colega escribió c2 con WHERE e.data BETWEEN ... después del LEFT JOIN. ¿Qué argumento lo convence?'},
     code="SELECT l.nome FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id WHERE e.data BETWEEN '2026-11-01' AND '2026-11-30' AND e.id IS NULL",
     verificar=["SELECT l.nome FROM leitores l LEFT JOIN emprestimos e ON e.leitor_id = l.id WHERE e.data BETWEEN '2026-11-01' AND '2026-11-30' AND e.id IS NULL"],
     opcoes=[('Quando e.id é NULL, e.data também é NULL e o BETWEEN nunca é verdadeiro: a consulta volta vazia.',True,'Execute e veja 0 linhas.'),('Funciona, só é mais lento.',False,'Execute: volta vazio.'),('BETWEEN não aceita texto.',False,'Aceita; datas ISO comparam como texto.'),('Precisa de GROUP BY.',False,'Não há agregação aqui.')]),
  ])
missions.append(C)

# ---------- validação ----------
report=[]
for m in missions:
    ds=m['dataset']
    for s in m['decisoes']:
        if 'verificar' in s:
            s['resultado_esperado']=[{'sql':q,'linhas':len(res(ds['main'],q))} for q in s['verificar']]
        if 'solucao' in s:
            o=s.get('ordered',False)
            cols,rows=run(ds['main'],s['solucao'])
            s['resultado_esperado']={'colunas':cols,'linhas':rows}
            s['resultado_escondido']=res(ds['hidden'],s['solucao'])
            for alt in s.get('alternativas',[]):
                for name in ('main','hidden'):
                    if key(res(ds[name],alt),o)!=key(res(ds[name],s['solucao']),o):
                        errors.append(f"{s['id']} alternativa difere em {name}: {alt}")
            for wq,why in s.get('erradas',{}).items():
                if key(res(ds['main'],wq),o)==key(rows,o):
                    errors.append(f"{s['id']} errada NÃO difere no main: {wq}")
            if not rows: errors.append(f"{s['id']} solução vazia")
        if 'wrongCode' in s: s['resultado_errado']=res(ds['main'],s['wrongCode'])
        if 'armadilha_variante' in s:
            v=s['armadilha_variante']['sql']; o=s.get('ordered',False)
            assert key(res(ds['main'],v),o)==key(res(ds['main'],s['solucao']),o)
            assert key(res(ds['hidden'],v),o)!=key(res(ds['hidden'],s['solucao']),o)
        report.append(s['id'])
# checagens específicas
r=missions[0]['decisoes'][0]['resultado_esperado']; assert [x['linhas'] for x in r]==[6,8], r
assert missions[1]['decisoes'][0]['resultado_esperado'][0]['linhas']==3
assert missions[2]['decisoes'][0]['resultado_esperado'][0]['linhas']==3
assert missions[2]['decisoes'][3]['resultado_esperado'][0]['linhas']==0
print('ERROS:',errors)
for m in missions:
    for s in m['decisoes']:
        if 'resultado_esperado' in s and isinstance(s['resultado_esperado'],dict): print(s['id'],s['resultado_esperado']['linhas'], '| escondido:', s['resultado_escondido'])
out={'versao':1,'motor':'SQLite '+sqlite3.sqlite_version+' (sql.js do app: 3.54.x)',
 'regras_de_dominio':{'avanca_quando':'acerta sozinho a decisão caso_novo (sem dica, 1ª tentativa) E a mesma consulta acerta o banco escondido','nao_conta':['acerto depois de ver a última dica','acerto em escolha repetida igual à anterior','consulta que acerta o banco visível e erra o escondido (resposta decorada)'],
   'erro':'explicação causal + exemplo mínimo + nova tentativa com variante diferente (outro dataset ou outro valor)','revisao':'repetir a decisão caso_novo com o banco escondido 1, 3 e 7 dias depois','sem_arrastar':'blocos numerados: tocar na ordem ou digitar os números (ex.: 2-4-1-3); Tab/Enter no teclado'},
 'missoes':missions}
json.dump(out,open('/tmp/mis/missoes.json','w'),ensure_ascii=False,indent=1)
