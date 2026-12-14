// BUNKAAR: capturas de los personajes piloto con el arte nuevo y con el anterior.
// Uso: node herramientas/capturas_pilotos.js   (Playwright con Chromium)
// Salida: screenshots/pilotos/{nuevo,anterior}-{refugio,ficha-irene,ficha-tomasz,...}.png
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const raiz = path.resolve(__dirname, '..');
const out = path.join(raiz, 'screenshots', 'pilotos'); fs.mkdirSync(out, { recursive: true });
const url = 'file://' + path.join(raiz, 'prototype', 'index.html');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const modo of ['nuevo', 'anterior']) {
    const ctx = await b.newContext({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 2 });
    if (modo === 'anterior') await ctx.addInitScript(() => { window.BK = window.BK || {}; window.BK.ART_IMAGES = false; });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(modo + ': ' + e.message));
    const ev = (f, a) => p.evaluate(f, a);
    await p.goto(url); await ev(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1200);
    const cerrar = async () => { for (let i = 0; i < 3; i++) { await ev(() => { for (let k = 0; k < 8; k++) BK.UI.closeModal(); }); await p.waitForTimeout(250); } };
    await cerrar(); await ev(() => { BK.addPerson('irene'); }); await cerrar();
    await ev(() => BK.setSpeed(2)); await p.waitForTimeout(2500); await cerrar();
    // Refugio: todos juntos en el centro de mando, en pausa
    await ev(() => { BK.setSpeed(0); const t = document.querySelector('#track'); if (t) t.hidden = true; document.querySelector('#toasts').innerHTML = '';
      const lu = BK.S.people.find(x => x.id === 'lucia'); const off = { irene: -70, tomasz: 70, mateo: -150, yusuf: 150, ramiro: 230 };
      for (const id in off) { const q = BK.S.people.find(x => x.id === id); if (q) { q.x = lu.x + off[id]; q.y = lu.y; q.room = lu.room; } }
      BK.world.centerOn(lu.x + 40, lu.y - 40, 2.6); });
    await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, modo + '-refugio.png') });
    // Fichas (con expresiones según ánimo)
    const fichas = [['irene', null], ['tomasz', null], ['irene', 'anger'], ['irene', 'fear'], ['tomasz', 'sad']];
    for (const [id, emo] of fichas) {
      await ev(([id, emo]) => { const q = BK.S.people.find(x => x.id === id); q.emo = emo ? { k: emo, until: BK.S.time + 99 } : null; BK.UI.openSheet('person', id); }, [id, emo]);
      await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(out, `${modo}-ficha-${id}${emo ? '-' + emo : ''}.png`), clip: { x: 990, y: 50, width: 410, height: 200 } });
    }
    await ctx.close();
  }
  console.log(errs.join('\n') || 'SIN ERRORES'); await b.close();
})();
