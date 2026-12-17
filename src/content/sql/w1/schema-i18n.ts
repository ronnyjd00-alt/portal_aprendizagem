import type { Lesson, Step } from '../../types';
import { DATASET_SQL } from '../dataset';
import type { ContentLang } from './i18n';

/**
 * Banco do Café traduzido por idioma.
 * A lição é escrita UMA vez, com os nomes canônicos em português (os de dataset.ts).
 * Para cada idioma, este dicionário diz como cada nome de tabela, coluna, apelido e rótulo se chama.
 * Para abrir um idioma novo: adicione uma entrada em LOCALE_NAMES (e traduza os textos das lições).
 */
export interface LocaleNames {
  /** nomes de tabelas, colunas e apelidos usados nas consultas (sem diferenciar maiúsculas) */
  names: Record<string, string>;
  /** textos entre aspas simples que aparecem no banco e nos rótulos das consultas (valor exato) */
  values: Record<string, string>;
}

const PT: LocaleNames = { names: {}, values: {} };

const EN: LocaleNames = {
  names: {
    clientes: 'customers', produtos: 'products', pedidos: 'orders',
    nome: 'name', cidade: 'city', idade: 'age', categoria: 'category', preco: 'price', estoque: 'stock',
    cliente_id: 'customer_id', produto_id: 'product_id', quantidade: 'quantity', data: 'date',
  },
  values: {
    Bebida: 'Drink', Salgado: 'Savory', Doce: 'Sweet',
    entregue: 'delivered', pendente: 'pending', cancelado: 'cancelled',
  },
};

const ES: LocaleNames = {
  names: {
    clientes: 'clientes', produtos: 'productos', pedidos: 'pedidos',
    nome: 'nombre', cidade: 'ciudad', idade: 'edad', categoria: 'categoria', preco: 'precio', estoque: 'existencias',
    cliente_id: 'cliente_id', produto_id: 'producto_id', quantidade: 'cantidad', data: 'fecha', status: 'estado',
  },
  values: {
    Bebida: 'Bebida', Salgado: 'Salado', Doce: 'Dulce',
    entregue: 'entregado', pendente: 'pendiente', cancelado: 'cancelado',
  },
};

export const LOCALE_NAMES: Record<ContentLang, LocaleNames> = { pt: PT, en: EN, es: ES };

/** Rótulos e apelidos criados pelas lições (AS ...) e textos de CASE. Acrescente aqui o que a lição usar. */
export const LESSON_NAMES: Record<'en' | 'es', LocaleNames> = {
  en: {
    names: {
      tipo_id: 'id_type', tipo_nome: 'name_type', tipo_preco: 'price_type', tipo_estoque: 'stock_type', tipo_data: 'date_type',
      tipo_booleano: 'boolean_type', tipo_email: 'email_type', item: 'item', valor: 'value', valor_em_estoque: 'stock_value',
      valor_estoque: 'stock_value', preco_novo: 'new_price', preco_medio: 'avg_price', etiqueta: 'label', conta: 'calc', igual: 'equal',
      e_nulo: 'is_null', contato: 'contact', maiusculo: 'uppercase', letras: 'letters', letra: 'letter', inicio: 'start',
      cidade_curta: 'short_city', sem_espacos: 'no_spaces', ficha: 'card', terco: 'third', distancia_de_5: 'distance_from_5',
      data_br: 'date_br', prazo: 'deadline', faixa: 'band', situacao: 'state', linhas: 'row_count', com_email: 'with_email',
      cidades: 'cities', pecas: 'pieces', media_todos: 'avg_all', media_sem_zero: 'avg_no_zero', media: 'average', menor: 'smallest',
      maior: 'largest', primeiro_nome: 'first_name', itens: 'items', itens_vendidos: 'items_sold', total: 'total', unidades: 'units',
      dobro: 'double', entregues: 'delivered_count', total_estoque: 'total_stock', apelido: 'alias',
    },
    values: {
      'padrão': 'default', 'sem email': 'no email', barato: 'cheap', esgotado: 'sold out', disponivel: 'available', devolvido: 'returned',
    },
  },
  es: {
    names: {
      tipo_id: 'tipo_id', tipo_nome: 'tipo_nombre', tipo_preco: 'tipo_precio', tipo_estoque: 'tipo_existencias', tipo_data: 'tipo_fecha',
      tipo_booleano: 'tipo_booleano', tipo_email: 'tipo_email', item: 'articulo', valor: 'valor', valor_em_estoque: 'valor_en_existencias',
      valor_estoque: 'valor_existencias', preco_novo: 'precio_nuevo', preco_medio: 'precio_medio', etiqueta: 'etiqueta', conta: 'calculo',
      igual: 'igual', e_nulo: 'es_nulo', contato: 'contacto', maiusculo: 'mayuscula', letras: 'letras', letra: 'letra', inicio: 'inicio',
      cidade_curta: 'ciudad_corta', sem_espacos: 'sin_espacios', ficha: 'ficha', terco: 'tercio', distancia_de_5: 'distancia_de_5',
      data_br: 'fecha_br', prazo: 'plazo', faixa: 'rango', situacao: 'situacion', linhas: 'filas', com_email: 'con_email',
      cidades: 'ciudades', pecas: 'piezas', media_todos: 'media_todos', media_sem_zero: 'media_sin_cero', media: 'media', menor: 'menor',
      maior: 'mayor', primeiro_nome: 'primer_nombre', itens: 'articulos', itens_vendidos: 'articulos_vendidos', total: 'total',
      unidades: 'unidades', dobro: 'doble', entregues: 'entregados', total_estoque: 'total_existencias', apelido: 'alias',
    },
    values: {
      'padrão': 'predeterminado', 'sem email': 'sin email', barato: 'barato', esgotado: 'agotado', disponivel: 'disponible', devolvido: 'devuelto',
    },
  },
};

/** Cada fase nova pode registrar seus apelidos e rótulos em ./names-NN.ts (export const names). */
const extraModules = import.meta.glob<{ names: Record<'en' | 'es', LocaleNames> }>('./names-*.ts', { eager: true });
for (const m of Object.values(extraModules)) {
  for (const l of ['en', 'es'] as const) {
    Object.assign(LESSON_NAMES[l].names, m.names[l]?.names ?? {});
    Object.assign(LESSON_NAMES[l].values, m.names[l]?.values ?? {});
  }
}

function lookup(map: Record<string, string>, key: string): string | undefined {
  if (key in map) return map[key];
  const lower = key.toLowerCase();
  for (const k of Object.keys(map)) if (k.toLowerCase() === lower) return map[k];
  return undefined;
}

function tables(lang: ContentLang) {
  const base = LOCALE_NAMES[lang];
  const extra = lang === 'pt' ? { names: {}, values: {} } : LESSON_NAMES[lang];
  return { names: { ...base.names, ...extra.names }, values: { ...base.values, ...extra.values } };
}

const IDENT = /[A-Za-z_][A-Za-z_0-9]*/g;

/** Traduz um trecho de SQL: nomes fora de aspas e textos entre aspas simples que sejam exatamente um valor conhecido. */
export function localizeSql(sql: string, lang: ContentLang): string {
  if (lang === 'pt' || !sql) return sql;
  const t = tables(lang);
  let out = '';
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'") {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") j += 2;
        else if (sql[j] === "'") break;
        else j++;
      }
      const lit = sql.slice(i + 1, j);
      const hit = lookup(t.values, lit);
      out += `'${hit ?? lit}'`;
      i = j + 1;
    } else if (ch === '"') {
      let j = i + 1;
      while (j < sql.length && sql[j] !== '"') j++;
      const inner = sql.slice(i + 1, j);
      out += `"${inner.replace(IDENT, (w) => lookup(t.names, w) ?? w)}"`;
      i = j + 1;
    } else {
      let j = i;
      while (j < sql.length && sql[j] !== "'" && sql[j] !== '"') j++;
      out += sql.slice(i, j).replace(IDENT, (w) => lookup(t.names, w) ?? w);
      i = j;
    }
  }
  return out;
}

/** Texto da lição: traduz o que está entre crases, palavras em negrito que são nomes, e os nomes do banco escritos soltos no texto. */
export function localizeProse(text: string, lang: ContentLang): string {
  if (lang === 'pt' || !text) return text;
  const t = tables(lang);
  const core = LOCALE_NAMES[lang].names;
  const bare = Object.keys(core).filter((k) => k !== 'data' && core[k] !== k);
  const bareRe = bare.length ? new RegExp(`\\b(${bare.join('|')})\\b`, 'gi') : null;
  const valKeys = Object.keys(LOCALE_NAMES[lang].values).filter((k) => LOCALE_NAMES[lang].values[k] !== k);
  const valRe = valKeys.length ? new RegExp(`(["'*])(${valKeys.join('|')})(["'*])`, 'g') : null;
  const extra = LESSON_NAMES[lang as 'en' | 'es'];
  const underscored = Object.keys(extra.names).filter((k) => extra.names[k] !== k);
  const lowerVals = Object.keys(tables(lang).values).filter((k) => k === k.toLowerCase() && tables(lang).values[k] !== k);
  const capVals = Object.keys(tables(lang).values).filter((k) => k !== k.toLowerCase() && tables(lang).values[k] !== k && !(lang === 'es' && k === 'Doce'));
  const bare2 = [...underscored, ...lowerVals, ...capVals];
  const bare2Re = bare2.length ? new RegExp(`(?<![\\w])(${bare2.map((k) => k.replace(/ /g, '\\s')).join('|')})(?![\\w])`, 'g') : null;
  const parts = text.split(/(`[^`]+`)/g);
  return parts
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return '`' + localizeSql(part.slice(1, -1), lang) + '`';
      let r = part.replace(/\*\*([A-Za-z_][A-Za-z_0-9]*)\*\*/g, (m, w: string) => {
        const hit = lookup(t.names, w);
        return hit ? `**${hit}**` : m;
      });
      if (bareRe) r = r.replace(bareRe, (w) => { const t0 = core[w.toLowerCase()] ?? w; return w[0] !== w[0].toLowerCase() ? t0[0].toUpperCase() + t0.slice(1) : t0; });
      if (lang === 'es') r = r.replace(/(?<=[a-zá-ú] )Doce\b/g, 'Dulce');
      if (bare2Re) r = r.replace(bare2Re, (w) => tables(lang).names[w] ?? tables(lang).values[w] ?? w);
      if (valRe) r = r.replace(valRe, (_m, a: string, w: string, b: string) => `${a}${LOCALE_NAMES[lang].values[w]}${b}`);
      return r;
    })
    .join('');
}

function mapStep(s: Step, lang: ContentLang): Step {
  const sql = (v: string) => localizeSql(v, lang);
  const pr = (v: string) => localizeProse(v, lang);
  switch (s.kind) {
    case 'intro': return { ...s, fox: pr(s.fox) };
    case 'concept': return { ...s, title: pr(s.title), body: s.body.map(pr), syntax: s.syntax && sql(s.syntax), example: s.example && sql(s.example), tip: s.tip && pr(s.tip) };
    case 'choice': return { ...s, question: pr(s.question), code: s.code && sql(s.code), options: s.options.map((o) => ({ ...o, text: o.text.includes(';') || /^\s*SELECT/i.test(o.text) ? sql(o.text) : pr(o.text), why: pr(o.why) })) };
    case 'build': return { ...s, prompt: pr(s.prompt), answer: s.answer.map(sql), distractors: s.distractors?.map(sql), explain: pr(s.explain) };
    case 'mistake': return { ...s, prompt: pr(s.prompt), wrongCode: sql(s.wrongCode), options: s.options.map((o) => ({ ...o, text: pr(o.text), why: pr(o.why) })) };
    case 'sql': return { ...s, prompt: pr(s.prompt), starter: s.starter && sql(s.starter), solution: sql(s.solution), hints: s.hints.map(pr) };
    case 'recap': return { ...s, points: s.points.map(pr) };
  }
}

/** Lição pronta para o idioma: textos já no idioma + SQL e nomes do banco traduzidos. */
export function localizeLesson(lesson: Lesson, lang: ContentLang): Lesson {
  return {
    ...lesson,
    objectives: lesson.objectives.map((o) => localizeProse(o, lang)),
    steps: lesson.steps.map((s) => mapStep(s, lang)),
  };
}

/** Script do banco no idioma (mesmos dados; nomes e valores traduzidos). */
export function getDatasetSql(lang: ContentLang): string {
  return localizeSql(DATASET_SQL, lang);
}

export function tableNames(lang: ContentLang): string[] {
  const m = tables(lang).names;
  return ['clientes', 'produtos', 'pedidos'].map((n) => m[n] ?? n);
}
