/**
 * qa-jornada-v4.mjs
 * Roteiro reutilizável de QA (Chrome headless via CDP, sem Playwright/Puppeteer).
 *
 * Requisitos:
 *   - Node.js 22+ (fetch + WebSocket nativos)
 *   - Google Chrome instalado (ou env CHROME_PATH)
 *   - Build em dist/ gerado com: npx vite build --base=/portal_aprendizagem/
 *
 * Uso:
 *   node qa-jornada-v4.mjs --dist "C:/PORTA HUB/wt-qa-merge-tmp/dist" --out "./capturas"
 *
 * Não injeta dados no localStorage, não pula onboarding por URL,
 * não altera progresso por API. Todo clique usa seletores acessíveis
 * (role, aria-label, texto visível).
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

const DIST_DIR = path.resolve(getArg('dist', path.resolve('dist')));
const OUT_DIR = path.resolve(getArg('out', path.resolve('capturas')));
const BASE_PREFIX = '/portal_aprendizagem';
const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);
      if (pathname === '/') {
        res.writeHead(302, { Location: `${BASE_PREFIX}/` });
        res.end();
        return;
      }
      if (!pathname.startsWith(BASE_PREFIX)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      let rel = pathname.slice(BASE_PREFIX.length);
      if (!rel || rel === '/') rel = '/index.html';
      let filePath = path.join(DIST_DIR, rel);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

async function launchChrome(userDataDir) {
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu-sandbox',
    '--disable-extensions',
    '--disable-background-networking',
    '--mute-audio',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome debug timeout: ' + stderr)), 15000);
    chrome.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    chrome.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}): ${stderr}`));
    });
  });
  return { chrome, wsUrl };
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  async send(method, params = {}, sessionId) {
    await this.ready;
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }
  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function createPage(cdp, width, height, mobile = true) {
  const { browserContextId } = await cdp.send('Target.createBrowserContext');
  const { targetId } = await cdp.send('Target.createTarget', {
    url: 'about:blank',
    browserContextId,
  });
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });
  const errors = [];
  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Network.enable', {}, sessionId);
  await cdp.send('Network.clearBrowserCache', {}, sessionId);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  }, sessionId);
  cdp.on('Runtime.exceptionThrown', (p) => {
    if (p.exceptionDetails) {
      errors.push(p.exceptionDetails.text || p.exceptionDetails.exception?.description || 'exception');
    }
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') {
      errors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
  });
  const ev = async (expr) => {
    const res = await cdp.send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true,
    }, sessionId);
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  };
  const screenshot = async (filename) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId);
    const full = path.join(OUT_DIR, filename);
    fs.writeFileSync(full, Buffer.from(data, 'base64'));
    return full;
  };
  const goto = async (url) => {
    await cdp.send('Page.navigate', { url }, sessionId);
    await sleep(1200);
  };
  const reload = async () => {
    await cdp.send('Page.reload', { ignoreCache: false }, sessionId);
    await sleep(1200);
  };
  const waitFor = async (predicateExpr, timeoutMs = 8000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await ev(predicateExpr);
      if (ok) return true;
      await sleep(150);
    }
    return false;
  };
  const dumpVisible = async () => ev(`(() => {
    const buttons = [...document.querySelectorAll('button, a[href]')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }).map(el => ({
      tag: el.tagName.toLowerCase(),
      text: (el.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 80),
      aria: el.getAttribute('aria-label') || '',
      href: el.getAttribute('href') || '',
      disabled: !!el.disabled,
    }));
    const inputs = [...document.querySelectorAll('input')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }).map(el => ({
      type: el.type,
      placeholder: el.placeholder,
      aria: el.getAttribute('aria-label') || '',
      id: el.id,
      value: el.value,
    }));
    const h = [...document.querySelectorAll('h1,h2')].map(el => (el.innerText || '').trim());
    return { url: location.href, headings: h, buttons, inputs, text: (document.body.innerText || '').slice(0, 600) };
  })()`);
  const clickAccessible = async (regexStr, roleFilter = 'button, a[href]') => {
    const ok = await ev(`(() => {
      const re = new RegExp(${JSON.stringify(regexStr)}, 'i');
      const els = [...document.querySelectorAll(${JSON.stringify(roleFilter)})].filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !el.disabled;
      });
      const hit = els.find(el => re.test((el.getAttribute('aria-label') || '').trim()))
        || els.find(el => re.test((el.innerText || '').trim().replace(/\\s+/g, ' ')));
      if (!hit) return null;
      hit.scrollIntoView({ block: 'center', behavior: 'instant' });
      hit.click();
      return (hit.getAttribute('aria-label') || hit.innerText || '').trim().slice(0, 80);
    })()`);
    await sleep(450);
    return ok;
  };
  const close = async () => {
    await cdp.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  };
  return { sessionId, errors, ev, screenshot, goto, reload, waitFor, dumpVisible, clickAccessible, close };
}

async function run() {
  const { server, origin } = await startStaticServer();
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-jornada-v4-'));
  const { chrome, wsUrl } = await launchChrome(tmpProfile);
  const cdp = new CDPClient(wsUrl);

  const report = {
    startedAt: new Date().toISOString(),
    origin,
    basePrefix: BASE_PREFIX,
    profiles: {},
    captures: [],
  };

  const log = (...a) => console.error('[QA]', ...a);
  try {
    // =========================================================================
    // PERFIL 1: 390x844, limpo, fluxo real raiz -> onboarding -> Excel -> Home
    // =========================================================================
    log('Profile 1 start');
    const p1 = await createPage(cdp, 390, 844, true);
    const p1Log = { steps: [], urls: [], consoleErrors: p1.errors };
    report.profiles.excel390 = p1Log;

    await p1.goto(`${origin}${BASE_PREFIX}/`);
    await p1.waitFor(`document.body.innerText.trim().length > 0`, 10000);
    p1Log.urls.push({ label: 'initial_root', url: await p1.ev('location.href') });
    p1Log.steps.push({ step: 'initial', snap: await p1.dumpVisible() });

    // Percorre onboarding real clicando nos botões visíveis (até 14 passos)
    for (let i = 0; i < 14; i++) {
      const url = await p1.ev('location.href');
      if (url.includes('#/inicio')) break;
      const snap = await p1.dumpVisible();
      const heading = snap.headings[0] || '';

      // Fecha aviso opcional de salvar conta ("Agora não") somente na tela final
      if (/trilha está pronta|Salve seu progresso/i.test(heading) && snap.buttons.some(b => /^Agora não$/i.test(b.text))) {
        const dismissed = await p1.clickAccessible('^Agora não$');
        p1Log.steps.push({ step: `onboard_${i}_dismiss_signup`, clicked: dismissed, heading, afterUrl: await p1.ev('location.href') });
        await sleep(500);
        continue;
      }

      // Se estiver na tela "Montando sua trilha...", aguarda terminar
      if (/Montando sua trilha/i.test(heading)) {
        await sleep(1800);
        p1Log.steps.push({ step: `onboard_${i}_wait_build`, heading, afterUrl: await p1.ev('location.href') });
        continue;
      }

      // Preenche nome SOMENTE no passo de nome
      if (/chamar|nome/i.test(heading) && snap.inputs.length > 0) {
        await p1.ev(`(() => {
          const inp = document.querySelector('input[type="text"], input:not([type])');
          if (inp && !inp.value) {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
            setter.call(inp, 'Ana');
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            inp.dispatchEvent(new Event('change', { bubbles: true }));
          }
        })()`);
        await sleep(200);
      }

      // Seleciona faixa etária se estiver na tela de idade
      if (/idade/i.test(heading)) {
        const pickedAge = await p1.clickAccessible('^(25–34|25-34|18–24|18-24)$');
        if (pickedAge) p1Log.steps.push({ step: `onboard_${i}_pick_age`, clicked: pickedAge, heading });
      }
      // Seleciona interesse Excel se estiver na tela "O que você quer aprender?"
      else if (/quer aprender/i.test(heading)) {
        const pickedExcel = await p1.clickAccessible('\\bExcel\\b');
        if (pickedExcel) p1Log.steps.push({ step: `onboard_${i}_pick_excel`, clicked: pickedExcel, heading });
      }
      // Seleciona objetivo
      else if (/conquistar/i.test(heading)) {
        const pickedGoal = await p1.clickAccessible('(Organizar planilhas|Trabalho|Carreira|Mudar de carreira)');
        if (pickedGoal) p1Log.steps.push({ step: `onboard_${i}_pick_goal`, clicked: pickedGoal, heading });
      }
      // Seleciona nível inicial
      else if (/quanto você já sabe/i.test(heading)) {
        const pickedLevel = await p1.clickAccessible('(Nunca vi|Começando|Do zero)');
        if (pickedLevel) p1Log.steps.push({ step: `onboard_${i}_pick_level`, clicked: pickedLevel, heading });
      }
      // Seleciona tempo diário
      else if (/tempo por dia/i.test(heading)) {
        const pickedTime = await p1.clickAccessible('10 min');
        if (pickedTime) p1Log.steps.push({ step: `onboard_${i}_pick_time`, clicked: pickedTime, heading });
      }
      // Seleciona mascote
      else if (/Quem vai com você/i.test(heading)) {
        const pickedMascot = await p1.clickAccessible('Rubi');
        if (pickedMascot) p1Log.steps.push({ step: `onboard_${i}_pick_mascot`, clicked: pickedMascot, heading });
      }

      // Avança
      const nextBtn =
        await p1.clickAccessible('^(Começar minha primeira lição|Começar|Continuar|Próximo|Avançar|Ver minha trilha|Finalizar|Bora|Concluir|Ir para o portal)$');
      if (nextBtn) {
        p1Log.steps.push({ step: `onboard_${i}_next`, clicked: nextBtn, heading, afterUrl: await p1.ev('location.href') });
      }
      await sleep(450);
    }

    p1Log.urls.push({ label: 'after_onboarding', url: await p1.ev('location.href') });
    p1Log.homeInitial = await p1.dumpVisible();

    // Tenta abrir Excel pelo cartão/link da Home
    const homeExcelClick = await p1.clickAccessible('Excel');
    await sleep(900);
    p1Log.urls.push({ label: 'after_home_excel_click', clicked: homeExcelClick, url: await p1.ev('location.href') });
    p1Log.excelFromHome = await p1.dumpVisible();

    // Se caiu no mapa ou catálogo em vez de direto na missão, clica para abrir x1-total
    const hasPlanilha = await p1.waitFor(`!!document.querySelector('table[aria-label="Planilha"]')`, 4000);
    if (!hasPlanilha) {
      const openMission = await p1.clickAccessible('(Começar|Abrir|Continuar|Total|Soma|Fase 1|Missão 1|Praticar)');
      await sleep(1000);
      p1Log.steps.push({ step: 'open_mission_from_intermediate', clicked: openMission, url: await p1.ev('location.href') });
    }
    await p1.waitFor(`!!document.querySelector('table[aria-label="Planilha"]')`, 6000);
    p1Log.excelMissionLoaded = await p1.dumpVisible();

    // Confere se o primeiro gesto é alcançável em 390x844
    p1Log.excelFirstFold = await p1.ev(`(() => {
      const tbl = document.querySelector('table[aria-label="Planilha"]');
      const ops = document.querySelector('[aria-label="Função"]');
      return {
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        opsRect: ops ? ops.getBoundingClientRect().toJSON() : null,
        tableRect: tbl ? tbl.getBoundingClientRect().toJSON() : null,
      };
    })()`);

    // 1) Seleção incompleta/errada SEM DIGITAR (só SOMA + B2:B4 -> Calcular em B7)
    const inputBefore = await p1.ev(`document.querySelector('input')?.value || ''`);
    await p1.clickAccessible('^SOMA$');
    await p1.clickAccessible('^B2,');
    await p1.clickAccessible('^B4,');
    const barIncomplete = await p1.ev(`document.querySelector('[aria-label="Fórmula em montagem"]')?.innerText || ''`);
    await p1.clickAccessible('^Calcular em B7$');
    await sleep(300);
    const fbIncomplete = await p1.ev(`document.querySelector('[role="status"]')?.innerText || ''`);
    const nextAfterWrong = await p1.ev(`!![...document.querySelectorAll('button')].find(b => /Próxima missão/i.test(b.innerText))`);
    p1Log.excelIncomplete = { inputBefore, barIncomplete, feedback: fbIncomplete, nextShownPrematurely: nextAfterWrong };

    // 2) Corrige seleção SEM DIGITAR (Limpar -> B2 -> B6 -> Calcular em B7)
    await p1.clickAccessible('^Limpar seleção$');
    await p1.clickAccessible('^B2,');
    await p1.clickAccessible('^B6,');
    const barFixed = await p1.ev(`document.querySelector('[aria-label="Fórmula em montagem"]')?.innerText || ''`);
    await p1.clickAccessible('^Calcular em B7$');
    await sleep(400);
    const fbFixed = await p1.ev(`document.querySelector('[role="status"]')?.innerText || ''`);
    const b7Label = await p1.ev(`document.querySelector('[data-ref="B7"]')?.getAttribute('aria-label') || ''`);
    const gridSums = await p1.ev(`(() => {
      const vals = ['B2','B3','B4','B5','B6'].map(r => document.querySelector('[data-ref="' + r + '"]')?.innerText?.replace(/[^0-9,.-]/g, '') || '0');
      return { raw: vals, nums: vals.map(v => Number(v.replace(',', '.'))) };
    })()`);
    const hasNextBtn = await p1.ev(`!![...document.querySelectorAll('button')].find(b => /Próxima missão/i.test(b.innerText))`);
    const storageAfterX1 = await p1.ev(`Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))`);
    p1Log.excelFixed = { barFixed, feedback: fbFixed, b7Label, gridSums, hasNextBtn, storageAfterX1 };

    // Clica em "Próxima missão →" para checar qual é a próxima fase
    const nextClicked = await p1.clickAccessible('Próxima missão');
    await sleep(400);
    p1Log.excelNextMission = {
      clicked: nextClicked,
      heading: await p1.ev(`document.querySelector('h2')?.innerText || ''`),
      url: await p1.ev('location.href'),
    };

    // Volta para Home via link ← Portal
    const backHome = await p1.clickAccessible('Portal');
    await sleep(900);
    p1Log.urls.push({ label: 'back_to_home', clicked: backHome, url: await p1.ev('location.href') });
    p1Log.homeAfterX1 = await p1.dumpVisible();

    // Recarrega e reabre na mesma sessão
    await p1.reload();
    await p1.waitFor(`document.body.innerText.trim().length > 0`, 8000);
    p1Log.homeAfterReload = await p1.dumpVisible();
    p1Log.storageAfterReload = await p1.ev(`Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))`);

    // Compara abrir pelo Catálogo (/aprender) e pelo Mapa (/mundo/excel)
    await p1.goto(`${origin}${BASE_PREFIX}/#/aprender`);
    await p1.waitFor(`document.body.innerText.trim().length > 0`, 8000);
    p1Log.catalogSnap = await p1.dumpVisible();
    const catExcel = await p1.clickAccessible('Excel');
    await sleep(800);
    p1Log.catalogToExcel = { clicked: catExcel, url: await p1.ev('location.href'), headings: await p1.ev(`[...document.querySelectorAll('h1,h2')].map(e=>e.innerText)`) };

    await p1.goto(`${origin}${BASE_PREFIX}/#/mundo/excel`);
    await p1.waitFor(`document.body.innerText.trim().length > 0`, 8000);
    p1Log.mapSnap = await p1.dumpVisible();

    await p1.close();
    log('Profile 1 done');

    // =========================================================================
    // PERFIL 2: 390x844, limpo, /desafio (erro -> acerto -> biblioteca -> CTA)
    // =========================================================================
    log('Profile 2 start');
    const p2 = await createPage(cdp, 390, 844, true);
    const p2Log = { consoleErrors: p2.errors };
    report.profiles.desafio390 = p2Log;
    try {
      await p2.goto(`${origin}${BASE_PREFIX}/#/desafio`);
      await p2.waitFor(`document.body.innerText.includes('INNER JOIN')`, 10000);
      p2Log.initial = { url: await p2.ev('location.href'), headings: await p2.ev(`[...document.querySelectorAll('h1,h2')].map(e=>e.innerText)`) };
      log('p2 initial ok');

      // Erra uma vez no Café (INNER JOIN)
      const errClick = await p2.clickAccessible('^INNER JOIN$');
      await sleep(800);
      p2Log.cafeWrong = {
        clicked: errClick,
        text: await p2.ev(`document.body.innerText.slice(0, 1400)`),
      };
      log('p2 cafeWrong ok');

      // Corrige no Café (LEFT JOIN)
      const fixClick = await p2.clickAccessible('^LEFT JOIN$');
      await sleep(800);
      p2Log.cafeRight = {
        clicked: fixClick,
        text: await p2.ev(`document.body.innerText.slice(0, 1400)`),
      };
      log('p2 cafeRight ok');

      // Avança para Biblioteca
      const toLib = await p2.clickAccessible('Testar em outro cenário');
      await sleep(800);
      p2Log.libraryLoaded = {
        clicked: toLib,
        headings: await p2.ev(`[...document.querySelectorAll('h1,h2')].map(e=>e.innerText)`),
        buttons: (await p2.dumpVisible()).buttons.map((b) => b.text),
      };
      log('p2 libraryLoaded ok');

      // Conclui Biblioteca (INNER JOIN)
      const libClick = await p2.clickAccessible('^INNER JOIN$');
      await sleep(1000);
      const ctaInfo = await p2.ev(`(() => {
        const links = [...document.querySelectorAll('a[href]')].map(a => ({
          text: (a.innerText || '').trim().replace(/\\s+/g, ' '),
          href: a.getAttribute('href'),
        }));
        return {
          text: document.body.innerText.slice(0, 1600),
          links,
          storage: Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])),
        };
      })()`);
      p2Log.libraryDone = { clicked: libClick, ...ctaInfo };
      log('p2 libraryDone ok');

      // Clica no CTA principal e depois testa Voltar
      const beforeCtaUrl = await p2.ev('location.href');
      const ctaClicked = await p2.ev(`(() => {
        const a = document.querySelector('a.demo-cta, main a[href*="/trilha/"], main a[href*="/aprender/"]');
        if (!a) return null;
        const info = { text: (a.innerText || '').trim(), href: a.getAttribute('href') };
        a.click();
        return info;
      })()`);
      await sleep(1200);
      const afterCtaUrl = await p2.ev('location.href');
      const storageAfterCta = await p2.ev(`Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))`);
      await p2.ev('history.back()');
      await sleep(900);
      const afterBackUrl = await p2.ev('location.href');
      p2Log.ctaAndBack = { beforeCtaUrl, ctaClicked, afterCtaUrl, storageAfterCta, afterBackUrl };
      log('p2 ctaAndBack ok');
    } catch (e) {
      p2Log.error = String(e && e.stack || e);
      log('p2 ERROR:', e.message || e);
    } finally {
      await p2.close();
    }
    log('Profile 2 done');

    // =========================================================================
    // PERFIL 3: 800x360 landscape (grade Excel abaixo da dobra)
    // =========================================================================
    log('Profile 3 start');
    const p3 = await createPage(cdp, 800, 360, true);
    try {
      await p3.goto(`${origin}${BASE_PREFIX}/#/excel`);
      await p3.waitFor(`!!document.querySelector('table[aria-label="Planilha"]')`, 8000);
      const fold800 = await p3.ev(`(() => {
        const tbl = document.querySelector('table[aria-label="Planilha"]');
        const ops = document.querySelector('[aria-label="Função"]');
        const h1 = document.querySelector('h1');
        const rTbl = tbl?.getBoundingClientRect();
        const rOps = ops?.getBoundingClientRect();
        return {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          h1Bottom: h1?.getBoundingClientRect().bottom ?? null,
          opsTop: rOps?.top ?? null,
          tableTop: rTbl?.top ?? null,
          tableBottom: rTbl?.bottom ?? null,
          tableBelowFold: rTbl ? rTbl.top >= window.innerHeight : null,
        };
      })()`);
      report.profiles.excel800x360 = { fold: fold800, consoleErrors: p3.errors };
      if (fold800.tableBelowFold || (fold800.tableTop !== null && fold800.tableTop > 260)) {
        const file = await p3.screenshot('falha-excel-800x360-grade-dobra.png');
        report.captures.push({ reason: 'Grade Excel em 800x360 posicionada abaixo/no limite da dobra', file });
      }
    } catch (e) {
      report.profiles.excel800x360 = { error: String(e && e.stack || e), consoleErrors: p3.errors };
    } finally {
      await p3.close();
    }
    log('Profile 3 done');

    // =========================================================================
    // PERFIL 4: Desktop 1366x768 teclado (Tab/Enter no ponto de maior atrito)
    // =========================================================================
    log('Profile 4 start');
    const p4 = await createPage(cdp, 1366, 768, false);
    try {
      await p4.goto(`${origin}${BASE_PREFIX}/#/excel`);
      await p4.waitFor(`!!document.querySelector('table[aria-label="Planilha"]')`, 8000);
      const tabSequence = [];
      for (let i = 0; i < 16; i++) {
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }, p4.sessionId);
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }, p4.sessionId);
        await sleep(60);
        const active = await p4.ev(`(() => {
          const el = document.activeElement;
          if (!el) return null;
          return {
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 50),
            aria: el.getAttribute('aria-label') || '',
            ref: el.getAttribute('data-ref') || '',
          };
        })()`);
        tabSequence.push(active);
      }
      report.profiles.desktopKeyboard = { tabSequence, consoleErrors: p4.errors };
    } catch (e) {
      report.profiles.desktopKeyboard = { error: String(e && e.stack || e), consoleErrors: p4.errors };
    } finally {
      await p4.close();
    }
    log('Profile 4 done');

  } catch (err) {
    report.fatalError = String(err && err.stack || err);
    log('FATAL:', report.fatalError);
  } finally {
    cdp.close();
    chrome.kill();
    server.close();
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }

  report.finishedAt = new Date().toISOString();
  console.log(JSON.stringify(report, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
