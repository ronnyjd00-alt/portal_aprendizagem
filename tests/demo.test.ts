import { describe, expect, it } from 'vitest';
import {
  buildDemoSql,
  computeKeptNullNames,
  computeRelationRows,
  computeRemovedNames,
  computeResultMeta,
  DEMO_CHOICES,
  DEMO_SCENES,
} from '../src/features/demo/scenes';

describe('demo /desafio — cenas, relação visual e destaque de tabela', () => {
  it('mantém os dois cenários reais (café e biblioteca) com SQL e respostas exatas', () => {
    expect(DEMO_SCENES).toHaveLength(2);
    expect(DEMO_CHOICES).toEqual(['INNER JOIN', 'LEFT JOIN']);

    const [cafe, bib] = DEMO_SCENES;
    expect(cafe.id).toBe('cafe');
    expect(cafe.left).toBe('clientes');
    expect(cafe.right).toBe('pedidos');
    expect(cafe.answer).toBe('LEFT JOIN');

    expect(bib.id).toBe('biblioteca');
    expect(bib.left).toBe('leitores');
    expect(bib.right).toBe('emprestimos');
    expect(bib.answer).toBe('INNER JOIN');

    expect(buildDemoSql(cafe, 'LEFT JOIN')).toBe(
      'SELECT a.nome, b.id\nFROM clientes a\nLEFT JOIN pedidos b\nON a.id = b.cliente_id',
    );
    expect(buildDemoSql(bib, 'INNER JOIN')).toBe(
      'SELECT a.nome, b.id\nFROM leitores a\nINNER JOIN emprestimos b\nON a.id = b.leitor_id',
    );
  });

  it('identifica corretamente o cliente/leitor sem correspondência nas relações', () => {
    const [cafe, bib] = DEMO_SCENES;
    const cafeRel = computeRelationRows(cafe);
    expect(cafeRel.map((r) => [r.name, r.matchedIds, r.hasMatch])).toEqual([
      ['Ana', [101, 102], true],
      ['Bia', [], false],
      ['Caio', [103], true],
    ]);

    const bibRel = computeRelationRows(bib);
    expect(bibRel.map((r) => [r.name, r.matchedIds, r.hasMatch])).toEqual([
      ['Ivo', [], false],
      ['Lua', [101], true],
      ['Rui', [102, 103], true],
    ]);
  });

  it('calcula quem sai com INNER JOIN e quem fica com NULL no LEFT JOIN', () => {
    const [cafe, bib] = DEMO_SCENES;
    expect(computeRemovedNames(cafe, '')).toEqual([]);
    expect(computeRemovedNames(cafe, 'INNER JOIN')).toEqual(['Bia']);
    expect(computeRemovedNames(cafe, 'LEFT JOIN')).toEqual([]);

    expect(computeKeptNullNames(cafe, 'LEFT JOIN')).toEqual(['Bia']);
    expect(computeKeptNullNames(bib, 'LEFT JOIN')).toEqual(['Ivo']);
    expect(computeRemovedNames(bib, 'INNER JOIN')).toEqual(['Ivo']);
  });

  it('marca linhas repetidas e contagem exata no resumo do resultado', () => {
    const [cafe] = DEMO_SCENES;
    const leftRows = [
      ['Ana', '101'],
      ['Ana', '102'],
      ['Bia', 'null'],
      ['Caio', '103'],
    ];
    const meta = computeResultMeta(leftRows, cafe, 'LEFT JOIN');
    expect(meta.rowCount).toBe(4);
    expect(meta.removedNames).toEqual([]);
    expect(meta.keptNullNames).toEqual(['Bia']);
    expect([...meta.repeatedNames]).toEqual(['Ana']);
  });
});
