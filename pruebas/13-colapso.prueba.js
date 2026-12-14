// Colapso progresivo por regiones y región selvática: el orden de las regiones cae con los días,
// la selva tiene sus propias condiciones de viaje y el estado se conserva al recargar.
const { prueba } = require('./lib');
module.exports = prueba('colapso', async ({ p, ev, ok }) => {
  const r = await ev(() => {
    BK.S.speed = 0; const snap = () => Object.fromEntries(Object.keys(BK.REGIONS).map((id) => [id, BK.orderInfo(id).n]));
    const antes = snap(); for (let d = 0; d < 12; d++) BK.emit('new-day', { day: d + 2 }); const despues = snap();
    BK.revealLoc('selva_poblado'); const m = BK.EXPEDITIONS.find((x) => x.id === 'loc_selva_poblado');
    const notas = m ? BK.expOdds(m, [BK.S.people[0].id], { food: 4, med: 0, ammo: 0 }, 0, {}).notes : [];
    const orden = JSON.stringify(BK.S.story.world.order); BK.save();
    return { antes, despues, selva: !!m, horas: m && BK.expHours(m, {}), clima: notas.some((n) => /Clima tropical/.test(n)), orden };
  });
  const cambian = Object.keys(r.antes).filter((k) => r.antes[k] !== r.despues[k]);
  ok(cambian.length >= 2, 'el orden de varias regiones cambia con los días (' + cambian.join(',') + ')');
  ok(r.selva, 'existe la expedición a la selva');
  ok(r.clima, 'la selva avisa del clima tropical');
  await p.reload(); await p.waitForFunction(() => window.BK && BK.S); await p.waitForTimeout(400);
  ok(await ev(() => JSON.stringify(BK.S.story.world.order)) === r.orden, 'el estado de las regiones se conserva al recargar');
});
