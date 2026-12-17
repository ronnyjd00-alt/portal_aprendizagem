// Banco de dados do Mundo 1: "Café da Raposa".
// Pequeno de propósito: o aluno consegue enxergar a tabela inteira e conferir o resultado com os olhos.

export const DATASET_SQL = `
CREATE TABLE clientes (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  cidade TEXT NOT NULL,
  email TEXT,
  idade INTEGER
);

INSERT INTO clientes (id, nome, cidade, email, idade) VALUES
  (1, 'Ana',      'Recife',         'ana@email.com',    28),
  (2, 'Bruno',    'São Paulo',      'bruno@email.com',  35),
  (3, 'Carla',    'Recife',         NULL,               22),
  (4, 'Diego',    'Belo Horizonte', 'diego@email.com',  41),
  (5, 'Elisa',    'São Paulo',      'elisa@email.com',  19),
  (6, 'Felipe',   'Curitiba',       NULL,               30),
  (7, 'Gabi',     'Recife',         'gabi@email.com',   33),
  (8, 'Heitor',   'Curitiba',       'heitor@email.com', 27),
  (9, 'Isabela',  'São Paulo',      NULL,               45),
  (10,'João',     'Belo Horizonte', 'joao@email.com',   24);

CREATE TABLE produtos (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  preco REAL NOT NULL,
  estoque INTEGER NOT NULL
);

INSERT INTO produtos (id, nome, categoria, preco, estoque) VALUES
  (1,  'Café Expresso',      'Bebida',  6.50, 120),
  (2,  'Cappuccino',         'Bebida',  9.00,  80),
  (3,  'Chá de Hibisco',     'Bebida',  7.00,  45),
  (4,  'Chocolate Quente',   'Bebida', 10.50,  30),
  (5,  'Pão de Queijo',      'Salgado', 5.00, 200),
  (6,  'Coxinha',            'Salgado', 7.50,  60),
  (7,  'Croissant',          'Salgado', 8.00,   0),
  (8,  'Bolo de Cenoura',    'Doce',    9.50,  25),
  (9,  'Brigadeiro',         'Doce',    3.50, 150),
  (10, 'Cheesecake',         'Doce',   14.00,  12),
  (11, 'Cookie de Chocolate','Doce',    6.00,   0),
  (12, 'Suco de Laranja',    'Bebida',  8.50,  50);

CREATE TABLE pedidos (
  id INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL,
  produto_id INTEGER NOT NULL,
  quantidade INTEGER NOT NULL,
  data TEXT NOT NULL,
  status TEXT NOT NULL
);

INSERT INTO pedidos (id, cliente_id, produto_id, quantidade, data, status) VALUES
  (1,  1, 1, 2, '2026-11-02', 'entregue'),
  (2,  1, 9, 4, '2026-11-02', 'entregue'),
  (3,  2, 2, 1, '2026-11-03', 'entregue'),
  (4,  3, 5, 6, '2026-11-03', 'entregue'),
  (5,  4, 10,1, '2026-11-05', 'cancelado'),
  (6,  5, 4, 2, '2026-11-06', 'entregue'),
  (7,  2, 6, 3, '2026-11-07', 'entregue'),
  (8,  6, 1, 1, '2026-11-08', 'entregue'),
  (9,  7, 8, 2, '2026-11-10', 'entregue'),
  (10, 8, 12,2, '2026-11-11', 'pendente'),
  (11, 9, 2, 2, '2026-11-12', 'entregue'),
  (12, 1, 3, 1, '2026-11-14', 'entregue'),
  (13, 10,5, 10,'2026-11-15', 'entregue'),
  (14, 4, 1, 3, '2026-11-18', 'entregue'),
  (15, 5, 9, 12,'2026-11-20', 'pendente'),
  (16, 7, 2, 1, '2026-11-21', 'cancelado'),
  (17, 3, 6, 2, '2026-11-22', 'entregue'),
  (18, 2, 10,2, '2026-11-25', 'entregue'),
  (19, 8, 5, 4, '2026-11-27', 'entregue'),
  (20, 6, 8, 1, '2026-11-30', 'pendente');
`;

export const TABLE_NAMES = ['clientes', 'produtos', 'pedidos'] as const;
