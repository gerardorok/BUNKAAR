// Decoración: decorar un dormitorio cuesta materiales, tiene un máximo por sala, mejora la moral de
// quien duerme allí y se conserva al recargar.
const { prueba } = require('./lib');
module.exports = prueba('decoración', async ({ p, ev, ok }) => {
  const r = await ev(() => {
    BK.S.speed = 0; const dorm = BK.S.rooms.find((x) => BK.CATALOG[x.type].beds && x.state === 'ok'); BK.S.res.mat = 200; BK.S.items.componentes = 2;
    const q = BK.S.people.find((x) => x.bed === dorm.id) || BK.S.people[0], m0 = BK.decorMoral(q), mat0 = BK.S.res.mat;
    const res = ['pintura', 'luces', 'fotos'].map((k) => BK.decorate(dorm.id, k));
    const out = { res, decor: dorm.decor.slice(), m0, m1: BK.decorMoral(q), mat: [mat0, BK.S.res.mat], id: dorm.id };
    BK.save(); return out;
  });
  ok(r.res[0].ok && r.res[1].ok, 'se pueden poner dos decoraciones');
  ok(r.res[2].ok === false, 'la tercera se rechaza (máximo 2 por sala): ' + r.res[2].why);
  ok(r.mat[1] < r.mat[0], 'decorar cuesta materiales (' + r.mat.join(' → ') + ')');
  ok(r.m1 > r.m0, 'mejora la moral de quien duerme allí (' + r.m0.toFixed(2) + ' → ' + r.m1.toFixed(2) + ')');
  await p.reload(); await p.waitForFunction(() => window.BK && BK.S); await p.waitForTimeout(400);
  ok(await ev((id) => JSON.stringify(BK.room(id).decor), r.id) === JSON.stringify(r.decor), 'la decoración se conserva al recargar');
});
