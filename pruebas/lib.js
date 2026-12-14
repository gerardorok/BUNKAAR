// BUNKAAR: utilidades comunes de las pruebas (Playwright + Chromium).
const path = require('path');
const { chromium, devices } = require('playwright');

const http = require('http'), fs = require('fs');

// El juego se sirve por HTTP desde una carpeta (como cuando está publicado; con file:// el navegador
// bloquea la lectura de píxeles de las imágenes). Por defecto ../prototype; BK_DIR permite otra copia.
const DIR = path.resolve(process.env.BK_DIR || path.join(__dirname, '..', 'prototype'));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
let URL = '';
function servir() {
  return new Promise((res) => {
    const srv = http.createServer((q, r) => {
      const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(0, '127.0.0.1', () => { URL = 'http://127.0.0.1:' + srv.address().port + '/index.html'; res(srv); });
  });
}
const MOVIL = devices['Pixel 7 landscape'];
const PC = { viewport: { width: 1400, height: 800 } };

// Crea una prueba: fn recibe { p, ev, ok, nota, paso } y debe usar ok(cond, texto) para cada comprobación;
// paso(texto) marca la etapa en curso, para que un fallo inesperado diga dónde ocurrió.
// Opciones: guia: true empieza con la guía del prólogo abierta (por defecto se salta);
// dificultad: true deja abierta la ventana inicial de dificultad (por defecto se acepta la normal).
function prueba(nombre, fn, { dispositivo = PC, guia = false, dificultad = false } = {}) {
  return async (browser) => {
    const ctx = await browser.newContext(dispositivo);
    // Partida limpia: se borra el guardado antes de que arranque el juego, solo en la primera carga
    // (las recargas posteriores de la prueba conservan lo guardado).
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('bkPrueba')) { localStorage.clear(); sessionStorage.setItem('bkPrueba', '1'); } });
    const p = await ctx.newPage();
    const errores = [], fallos = [], notas = [];
    let comprobaciones = 0;
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
    const ev = (f, a) => p.evaluate(f, a);
    const ok = (cond, texto) => { comprobaciones++; if (!cond) fallos.push(texto); };
    const nota = (t) => notas.push(t);
    let ultimo = 'inicio'; const paso = (t) => { ultimo = t; };
    try {
      await abrir(p, { guia, dificultad });
      await fn({ p, ev, ok, nota, paso });
    } catch (e) {
      fallos.push('excepción en «' + ultimo + '»: ' + (e.message || e).toString().split('\n')[0]);
    }
    await ctx.close();
    for (const e of errores) fallos.push('error en la página: ' + e);
    return { nombre, comprobaciones, fallos, notas };
  };
}

// Partida nueva, sin guardado, con la dificultad por defecto y sin ventanas abiertas.
async function abrir(p, { guia = false, dificultad = false } = {}) {
  await p.goto(URL);
  await p.waitForFunction(() => window.BK && BK.S && BK.UI, null, { timeout: 15000 });
  await p.waitForTimeout(600);
  if (guia) await p.waitForSelector('#bsOk, #diffOk', { state: 'visible', timeout: 10000 });
  if (dificultad) { await p.waitForSelector('#diffOk', { timeout: 10000 }); return; }
  const dif = await p.$('#diffOk'); if (dif) { await dif.click().catch(() => {}); await p.waitForTimeout(200); }
  if (!guia) await cerrar(p);
}
async function cerrar(p) {
  await p.evaluate(() => { for (let k = 0; k < 8; k++) BK.UI.closeModal(); BK.skipGuide && BK.skipGuide(); for (let k = 0; k < 8; k++) BK.UI.closeModal(); });
}

module.exports = { prueba, abrir, cerrar, servir, DIR, MOVIL, PC, chromium };
