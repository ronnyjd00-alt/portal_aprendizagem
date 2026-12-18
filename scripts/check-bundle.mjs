#!/usr/bin/env node
/** Falha o build se o chunk JS inicial ultrapassar 200 KB gzip. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const MAX_GZIP_KB = 200;
const ASSETS = join(process.cwd(), 'dist', 'assets');
const files = readdirSync(ASSETS).filter((f) => /^index-.*\.js$/.test(f));

if (files.length === 0) {
  console.error('Chunk inicial index-*.js não encontrado em dist/assets.');
  process.exit(1);
}

let failed = false;
for (const file of files) {
  const buf = readFileSync(join(ASSETS, file));
  const rawKb = buf.length / 1024;
  const gzKb = gzipSync(buf).length / 1024;
  console.log(`Bundle inicial ${file}: ${rawKb.toFixed(1)} KB raw | ${gzKb.toFixed(1)} KB gzip (limite: ${MAX_GZIP_KB} KB)`);
  if (gzKb > MAX_GZIP_KB) {
    console.error(`ERRO: ${file} ultrapassou o orçamento de ${MAX_GZIP_KB} KB gzip!`);
    failed = true;
  }
}

if (failed) process.exit(1);
