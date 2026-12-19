export type DemoJoin = 'INNER JOIN' | 'LEFT JOIN';

export interface DemoScene {
  id: 'cafe' | 'biblioteca';
  badge: string;
  missionLabel: string;
  title: string;
  task: string;
  rubiPrompt: string;
  people: readonly string[];
  pairs: readonly number[];
  left: string;
  right: string;
  key: string;
  unit: string;
  unitPlural: string;
  emptyLabel: string;
  question: string;
  answer: DemoJoin;
  correctFeedback: string;
  wrongFeedback: string;
}

export const DEMO_CHOICES: readonly DemoJoin[] = ['INNER JOIN', 'LEFT JOIN'];

export const DEMO_SCENES: readonly DemoScene[] = [
  {
    id: 'cafe',
    badge: 'Missão 1 · Café',
    missionLabel: 'Café da Raposa',
    title: 'Quem sumiu do relatório?',
    task: 'O café tem três clientes. Mostre todos, inclusive quem nunca fez um pedido.',
    rubiPrompt: 'Olhe as duas tabelas abaixo: Bia ainda não fez pedido. Como manter todo mundo?',
    people: ['Ana', 'Bia', 'Caio'],
    pairs: [1, 1, 3],
    left: 'clientes',
    right: 'pedidos',
    key: 'cliente_id',
    unit: 'pedido',
    unitPlural: 'pedidos',
    emptyLabel: 'Sem pedido',
    question: 'Que junção mantém os três clientes?',
    answer: 'LEFT JOIN',
    correctFeedback:
      'LEFT JOIN manteve Bia. NULL indica que não há pedido correspondente. Ana aparece duas vezes porque fez dois pedidos.',
    wrongFeedback:
      'INNER JOIN excluiu Bia porque ela não tem pedido. Precisamos manter a tabela da esquerda.',
  },
  {
    id: 'biblioteca',
    badge: 'Nova missão · Biblioteca',
    missionLabel: 'Biblioteca do Bairro',
    title: 'Agora é com você',
    task: 'Na biblioteca, liste apenas leitores que pegaram algum livro. Mostre uma linha por empréstimo.',
    rubiPrompt: 'Novo cenário! Agora o foco é só em quem pegou livro. Repare em Ivo.',
    people: ['Ivo', 'Lua', 'Rui'],
    pairs: [2, 3, 3],
    left: 'leitores',
    right: 'emprestimos',
    key: 'leitor_id',
    unit: 'empréstimo',
    unitPlural: 'empréstimos',
    emptyLabel: 'Sem empréstimo',
    question: 'Qual junção resolve esse novo caso?',
    answer: 'INNER JOIN',
    correctFeedback:
      'INNER JOIN excluiu Ivo e trouxe uma linha para cada empréstimo.',
    wrongFeedback:
      'LEFT JOIN manteve Ivo com NULL. A biblioteca só pediu registros com empréstimo.',
  },
];

export function buildDemoSql(scene: DemoScene, join: string): string {
  return `SELECT a.nome, b.id\nFROM ${scene.left} a\n${join} ${scene.right} b\nON a.id = b.${scene.key}`;
}

export interface RelationItem {
  id: number;
  name: string;
  matchedIds: number[];
  hasMatch: boolean;
}

export function computeRelationRows(scene: DemoScene): RelationItem[] {
  return scene.people.map((name, idx) => {
    const id = idx + 1;
    const matchedIds: number[] = [];
    scene.pairs.forEach((ownerId, pairIdx) => {
      if (ownerId === id) {
        matchedIds.push(101 + pairIdx);
      }
    });
    return {
      id,
      name,
      matchedIds,
      hasMatch: matchedIds.length > 0,
    };
  });
}

export function computeRemovedNames(scene: DemoScene, join: DemoJoin | ''): string[] {
  if (join !== 'INNER JOIN') return [];
  return computeRelationRows(scene)
    .filter((row) => !row.hasMatch)
    .map((row) => row.name);
}

export function computeKeptNullNames(scene: DemoScene, join: DemoJoin | ''): string[] {
  if (join !== 'LEFT JOIN') return [];
  return computeRelationRows(scene)
    .filter((row) => !row.hasMatch)
    .map((row) => row.name);
}

export function computeResultMeta(
  rows: readonly string[][],
  scene: DemoScene,
  join: DemoJoin | '',
): {
  rowCount: number;
  removedNames: string[];
  keptNullNames: string[];
  repeatedNames: Set<string>;
} {
  const counts = new Map<string, number>();
  for (const [name] of rows) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const repeatedNames = new Set<string>();
  for (const [name, count] of counts.entries()) {
    if (count > 1) repeatedNames.add(name);
  }
  return {
    rowCount: rows.length,
    removedNames: computeRemovedNames(scene, join),
    keptNullNames: computeKeptNullNames(scene, join),
    repeatedNames,
  };
}
