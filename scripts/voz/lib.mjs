import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function cleanSpeechText(text) {
  return text
    .replace(/[*`#]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speechId(lang, voiceId, text) {
  const normLang = lang.slice(0, 2).toLowerCase() || 'pt';
  const clean = cleanSpeechText(text);
  return createHash('sha1').update(`${normLang}|${voiceId}|${clean}`).digest('hex').slice(0, 10);
}

/** Carrega .env local (sem nunca imprimir valores no terminal). */
export function loadDotEnv(rootDir) {
  const envPath = join(rootDir, '.env');
  if (!existsSync(envPath)) return;
  const raw = readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) process.env[key] = val;
  }
}

function unescapeJsString(s) {
  return s
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, ' ')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"');
}

function extractFoxStringsFromTs(source) {
  const out = [];
  const re = /\bfox:\s*'((?:\\'|[^'])*)'|\bfox:\s*"((?:\\"|[^"])*)"/g;
  let m;
  while ((m = re.exec(source))) {
    const val = unescapeJsString(m[1] ?? m[2] ?? '');
    if (val) out.push(val);
  }
  return out;
}

function extractI18nSpeechStrings(jsonObj) {
  const out = [];
  const walk = (node, keyPath) => {
    if (typeof node === 'string') {
      const k = keyPath.toLowerCase();
      const isRubi =
        k.startsWith('fox.') ||
        k.endsWith('.mascotline') ||
        k.includes('mascot');
      // Ignora frases dinâmicas com placeholder {{...}} pois variam em tempo de execução
      if (isRubi && !node.includes('{{')) out.push(node);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((v, i) => walk(v, `${keyPath}.${i}`));
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        walk(v, keyPath ? `${keyPath}.${k}` : k);
      }
    }
  };
  walk(jsonObj, '');
  return out;
}

/**
 * Coleta todas as falas fixas da Rubi no projeto (lições SQL + home + onboarding) por idioma.
 * Retorna Map<lang, Array<{ text, clean, source }>> deduplicado por texto limpo.
 */
export function collectSpeeches(rootDir, { langFilter = null, onlyFile = null } = {}) {
  const langs = langFilter ? [langFilter] : ['pt', 'en', 'es'];
  const result = new Map();
  for (const l of langs) result.set(l, []);

  const add = (lang, text, source) => {
    if (!result.has(lang)) return;
    const clean = cleanSpeechText(text);
    if (!clean) return;
    const list = result.get(lang);
    if (!list.some((item) => item.clean === clean)) {
      list.push({ text, clean, source });
    }
  };

  // 1. Lições SQL antigas (src/content/sql/world1.ts, se ainda existir em pt)
  const world1Path = join(rootDir, 'src', 'content', 'sql', 'world1.ts');
  if (existsSync(world1Path) && (!onlyFile || 'world1.ts'.includes(onlyFile))) {
    const src = readFileSync(world1Path, 'utf8');
    for (const s of extractFoxStringsFromTs(src)) add('pt', s, 'src/content/sql/world1.ts');
  }

  // 2. Lições SQL novas por idioma (src/content/sql/w1/l*.ts)
  const w1Dir = join(rootDir, 'src', 'content', 'sql', 'w1');
  if (existsSync(w1Dir)) {
    const files = readdirSync(w1Dir).filter((f) => /^l\d+\.ts$/.test(f)).sort();
    for (const file of files) {
      if (onlyFile && !file.includes(onlyFile)) continue;
      const src = readFileSync(join(w1Dir, file), 'utf8');
      for (const l of langs) {
        const blockRe = new RegExp(`\\b${l}:\\s*\\{[\\s\\S]*?\\bfox:\\s*(['"])([\\s\\S]*?)\\1`, 'm');
        const m = blockRe.exec(src);
        if (m) add(l, unescapeJsString(m[2]), `src/content/sql/w1/${file}`);
      }
    }
  }

  // 3. Textos de fala na Home e Onboarding (src/i18n/{pt,en,es}/{home,onboarding}.json)
  for (const l of langs) {
    for (const ns of ['home.json', 'onboarding.json']) {
      if (onlyFile && !ns.includes(onlyFile)) continue;
      const p = join(rootDir, 'src', 'i18n', l, ns);
      if (!existsSync(p)) continue;
      const json = JSON.parse(readFileSync(p, 'utf8'));
      for (const s of extractI18nSpeechStrings(json)) add(l, s, `src/i18n/${l}/${ns}`);
    }
  }

  return result;
}
