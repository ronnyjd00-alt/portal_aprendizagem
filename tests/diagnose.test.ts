import { describe, it, expect } from 'vitest';
import { diagnoseBuild } from '../src/content/sql/w1/diagnose';

const ans = ['SELECT', 'nome', 'FROM', 'clientes', 'WHERE', 'email', 'LIKE', "'%@email.com'", ';'];

describe('diagnóstico de montagem', () => {
  it('aponta LIKE junto com = (caso real do roni)', () => {
    const m = diagnoseBuild(ans, ['SELECT', 'nome', 'FROM', 'clientes', 'WHERE', 'email', 'LIKE', '=', "'%@email.com'", ';'], 'pt');
    expect(m).toContain('LIKE =');
    expect(m).toContain('não leva **=**');
    expect(m).not.toContain('Faltou');
  });
  it('aponta = NULL', () => {
    const m = diagnoseBuild(['SELECT', '*', 'FROM', 'clientes', 'WHERE', 'email', 'IS', 'NULL', ';'], ['SELECT', '*', 'FROM', 'clientes', 'WHERE', 'email', '=', 'NULL', ';'], 'en');
    expect(m).toContain('IS NULL');
  });
  it('aponta bloco faltando', () => {
    const m = diagnoseBuild(ans, ['SELECT', 'nome', 'FROM', 'clientes', 'WHERE', 'email', "'%@email.com'", ';'], 'es');
    expect(m).toContain('LIKE');
    expect(m.startsWith('Faltó')).toBe(true);
  });
  it('aponta bloco que não pertence, com explicação própria quando existe', () => {
    const m = diagnoseBuild(['SELECT', '*', 'FROM', 'produtos', ';'], ['SELECT', '*', 'FROM', 'produtos', 'WHERE', ';'], 'pt', { WHERE: 'WHERE filtra linhas; aqui queremos todas.' });
    expect(m).toBe('WHERE filtra linhas; aqui queremos todas.');
  });
  it('aponta ordem de cláusulas', () => {
    const m = diagnoseBuild(['SELECT', '*', 'FROM', 'produtos', 'WHERE', 'preco', '>', '5', ';'], ['SELECT', '*', 'WHERE', 'preco', '>', '5', 'FROM', 'produtos', ';'], 'pt');
    expect(m).toContain('não pode vir antes');
  });
  it('aponta ordem trocada de colunas', () => {
    const m = diagnoseBuild(['SELECT', 'nome', ',', 'preco', 'FROM', 'produtos', ';'], ['SELECT', 'preco', ',', 'nome', 'FROM', 'produtos', ';'], 'en');
    expect(m).toContain('position 2');
  });
});
