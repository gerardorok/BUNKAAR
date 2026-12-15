// Vida diaria (sim-life.js): 4 días con comida y agua suficientes. Nadie muere, las necesidades se
// mantienen en su rango, hay actividades variadas, conversaciones y cambios en las relaciones.
const { prueba } = require('./lib');
module.exports = prueba('vida', async ({ ev, ok, nota }) => {
  const r = await ev(() => {
    BK.setSpeed(2);
    const acts = new Set(), poses = new Set(), seen = new Set(); let charlas = 0, fueraRango = [];
    const ids = BK.S.people.map((q) => q.id), rel0 = {};
    for (const a of ids) for (const c of ids) if (a < c) rel0[a + c] = BK.rel(a, c);
    const d0 = BK.day(), pop0 = BK.S.people.length;
    for (let i = 0; i < 4 * 1440 / 1.2; i++) {
      BK.step(0.1); BK.lifeFrame(0.1);
      // una llegada a la puerta baja la velocidad a ×1 (comportamiento del juego): la prueba la devuelve a ×3
      if (i % 100 === 0) { BK.S.res.food = Math.max(BK.S.res.food, 80); BK.S.res.water = Math.max(BK.S.res.water, 80); for (let k = 0; k < 3; k++) BK.UI.closeModal(); if (BK.S.speed !== 2) BK.setSpeed(2); }
      if (i % 25 === 0) for (const q of BK.S.people) {
        acts.add(q._act ? q._act.k : 'none'); const lp = BK.lifePose(q); if (lp && lp.pose) poses.add(lp.pose);
        for (const [k, v] of Object.entries(q.needs)) if (!(v >= -0.01 && v <= 100.01)) fueraRango.push(q.id + '.' + k + '=' + v);
      }
      for (const tk of BK.lifeTalks) if (!seen.has(tk)) { seen.add(tk); charlas++; }
    }
    let cambios = 0; for (const a of ids) for (const c of ids) if (a < c && Math.abs(BK.rel(a, c) - rel0[a + c]) > 0.5) cambios++;
    return { dias: BK.day() - d0, pop0, pop: BK.S.people.length, caidos: BK.S.fallen.length, acts: [...acts], poses: [...poses], charlas, cambios, fueraRango: fueraRango.slice(0, 5) };
  });
  ok(r.dias >= 3, 'pasan al menos 3 días (' + r.dias + ')');
  ok(r.caidos === 0 && r.pop >= r.pop0, 'nadie muere ni desaparece con recursos suficientes');
  ok(!r.fueraRango.length, 'las necesidades quedan entre 0 y 100: ' + r.fueraRango.join(', '));
  ok(r.acts.length >= 4, 'hay al menos 4 actividades distintas (' + r.acts.join(',') + ')');
  ok(r.poses.length >= 3, 'hay al menos 3 poses distintas (' + r.poses.join(',') + ')');
  ok(r.charlas > 0, 'los habitantes conversan (' + r.charlas + ' conversaciones)');
  ok(r.cambios > 0, 'las relaciones cambian con la convivencia (' + r.cambios + ' parejas)');
  nota(r.charlas + ' conversaciones, ' + r.cambios + ' relaciones cambiadas, actividades: ' + r.acts.join(','));
});
