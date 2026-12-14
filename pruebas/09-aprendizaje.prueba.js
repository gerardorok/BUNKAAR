// Aprendizaje: la práctica sube las capacidades, se conserva al recargar y una partida nueva lo reinicia.
const { prueba, cerrar } = require('./lib');
module.exports = prueba('aprendizaje', async ({ p, ev, ok, nota }) => {
  const a = await ev(() => {
    const ups = []; BK.on('skill-up', (e) => ups.push(e.id + ':' + e.k));
    BK.S.speed = 1; for (let i = 0; i < 4 * 24 * 60 / 0.4 / 6; i++) { BK.step(0.1); if (i % 50 === 0) { for (let k = 0; k < 3; k++) BK.UI.closeModal(); BK.S.res.food = 200; BK.S.res.water = 200; } }
    const id = BK.S.people[0].id, base = BK.PEOPLE.find((x) => x.id === id).skills.medicina;
    BK.practice(id, 'medicina', 400);
    const despues = BK.PEOPLE.find((x) => x.id === id).skills.medicina; BK.save(true);
    return { id, base, despues, ups: ups.length };
  });
  ok(a.despues > a.base, 'practicar sube la capacidad (' + a.id + ' medicina ' + a.base + ' → ' + a.despues + ')');
  await p.reload(); await p.waitForFunction(() => window.BK && BK.S); await p.waitForTimeout(500); await cerrar(p);
  const b = await ev((id) => BK.PEOPLE.find((x) => x.id === id).skills.medicina, a.id);
  ok(b === a.despues, 'se conserva al recargar (' + b + ')');
  const c = await ev((id) => { BK.newGame(); return { m: BK.PEOPLE.find((x) => x.id === id).skills.medicina, learn: JSON.stringify(BK.S.learn || {}) }; }, a.id);
  ok(c.m === a.base, 'una partida nueva lo reinicia (' + c.m + ')');
  nota(a.ups + ' mejoras de capacidad en 4 días de trabajo normal');
});
