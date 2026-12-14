// Tecnología y dificultad: elegir «Extrema» en la ventana inicial; especializaciones exclusivas
// (al elegir una, la otra se cierra); efectos reales de lo investigado; fabricación en la armería;
// la dificultad se conserva al recargar y se puede cambiar a mitad de partida.
const { prueba, cerrar } = require('./lib');
module.exports = prueba('tecnología', async ({ p, ev, ok, paso }) => {
  paso('dificultad inicial');
  const r0 = await ev(() => BK.D('threat'));
  await p.click('.dpre[data-p="extrema"]'); await p.click('#diffOk'); await p.waitForTimeout(300); await cerrar(p);
  const d = await ev(() => ({ n: BK.diffName(), thr: BK.D('threat') }));
  ok(d.n === 'Extrema', 'se elige la dificultad Extrema (' + d.n + ')');
  ok(d.thr > r0, 'la amenaza sube con Extrema (' + r0 + ' → ' + d.thr + ')');
  paso('investigación');
  const r = await ev(() => {
    BK.S.speed = 0; const out = {};
    BK.S.research.done.push('medicina', 'triaje', 'virologia');
    out.antes = [BK.researchState('trauma'), BK.researchState('preventiva')];
    BK.S.res.research = 5000; BK.researchStart('trauma');
    BK.S.speed = 1; for (let i = 0; i < 21; i++) BK.step(0.1); BK.S.speed = 0;
    out.despues = [BK.researchState('trauma'), BK.researchState('preventiva')];
    out.otra = BK.researchStart('preventiva');
    const R = BK.RESEARCH, seen = {}, pw0 = BK.S._power.prod;
    for (const k of Object.keys(R)) { if (R[k].excl) { if (seen[R[k].excl]) continue; seen[R[k].excl] = 1; } if (!BK.S.research.done.includes(k)) BK.S.research.done.push(k); }
    BK.step(0.1); BK.S.speed = 1; BK.step(0.1); BK.S.speed = 0;
    out.mods = Object.keys(BK.allMods()).length; out.power = [pw0, BK.S._power.prod];
    BK.S.rooms.push({ id: 999, type: 'armeria', lvl: 0, col: 9, w: 2, tier: 1, state: 'ok' });
    BK.S.res.mat = 200; const a0 = BK.S.res.ammo; out.fab = BK.craft('municion');
    BK.S.speed = 1; for (let i = 0; i < 600; i++) BK.step(0.1); BK.S.speed = 0;
    out.ammo = [a0, BK.S.res.ammo]; BK.save(true); return out;
  });
  ok(r.antes[0] === 'available' && r.antes[1] === 'available', 'las dos especializaciones están disponibles al principio (' + r.antes + ')');
  ok(r.despues[0] === 'done' && r.despues[1] === 'closed', 'al completar una, la otra se cierra (' + r.despues + ')');
  ok(r.otra && r.otra.ok === false, 'no se puede empezar la especialización cerrada');
  ok(r.mods > 5, 'lo investigado produce efectos (' + r.mods + ' modificadores)');
  ok(r.power[1] > r.power[0], 'la investigación cambia la producción eléctrica (' + r.power.join(' → ') + ')');
  ok(r.fab && r.fab.ok && r.ammo[1] > r.ammo[0], 'la armería fabrica munición (' + r.ammo.map(Math.round).join(' → ') + ')');
  paso('recarga');
  await p.reload(); await p.waitForFunction(() => window.BK && BK.S); await p.waitForTimeout(500);
  ok(await ev(() => BK.diffName()) === 'Extrema', 'la dificultad se conserva al recargar');
  paso('cambio a mitad de partida');
  await cerrar(p); await ev(() => { BK.UI.closeSheet(); BK.UI.openSheet('menu'); }); await p.waitForTimeout(300);
  await ev(() => document.querySelector('[data-a="diff"]').click()); await p.waitForTimeout(300);
  await ev(() => { document.querySelector('.dpre[data-p="accesible"]').click(); document.querySelector('#diffOk').click(); });
  ok(await ev(() => BK.diffName()) === 'Accesible', 'se puede cambiar a Accesible a mitad de partida');
}, { dificultad: true });
