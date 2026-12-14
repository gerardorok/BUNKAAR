// Representación visual: los 28 personajes se dibujan (retrato y figura en varias poses) sin errores
// y sin lienzos vacíos. Es la prueba principal para cambios de arte.
const { prueba } = require('./lib');
module.exports = prueba('render', async ({ ev, ok, nota, p }) => {
  await p.waitForTimeout(800); // da tiempo a cargar las ilustraciones, si las hay
  const r = await ev(() => {
    const vacio = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 16) if (d[i] > 0) return false; return true; };
    const out = { retrato: [], mini: [], figura: [], excepciones: [] };
    const moods = ['neutral', 'happy', 'sad', 'afraid', 'angry', 'tired', 'hurt'];
    for (const P of BK.PEOPLE) {
      const L = P.look || {};
      try {
        for (const mood of moods) { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 250; BK.portrait(cv, L, { id: P.id, mood }); if (mood === 'neutral' && vacio(cv)) out.retrato.push(P.id); }
        const m = document.createElement('canvas'); m.width = m.height = 64; BK.portrait(m, L, { id: P.id }); if (vacio(m)) out.mini.push(P.id);
        const d = document.createElement('canvas'); d.width = d.height = 64; BK.portrait(d, L, { id: P.id, dead: true });
        for (const pose of ['stand', 'walk', 'run', 'work', 'talk', 'sit', 'lie', 'cheer', 'climb']) {
          const cv = document.createElement('canvas'); cv.width = 160; cv.height = 200; const c = cv.getContext('2d');
          BK.drawPerson(c, 80, 180, L, { id: P.id, s: 1.6, dir: 1, pose, ph: 1.3, child: BK.isChild ? BK.isChild(P.id) : false });
          BK.drawPerson(c, 80, 180, L, { id: P.id, s: 1.6, dir: -1, pose, ph: 2.1, live: 1 });
          if (pose === 'stand' && vacio(cv)) out.figura.push(P.id);
        }
      } catch (e) { out.excepciones.push(P.id + ': ' + e.message); }
    }
    try { const cv = document.createElement('canvas'); cv.width = cv.height = 160; for (const v of ['errante', 'corredor']) BK.drawZombie(cv.getContext('2d'), 80, 150, 1, 1.2, 3, v, 1.6); } catch (e) { out.excepciones.push('zombi: ' + e.message); }
    return out;
  });
  ok(!r.excepciones.length, 'ningún personaje falla al dibujarse: ' + r.excepciones.join('; '));
  ok(!r.retrato.length, 'todos los retratos tienen contenido (vacíos: ' + r.retrato.join(',') + ')');
  ok(!r.mini.length, 'todas las miniaturas tienen contenido (vacías: ' + r.mini.join(',') + ')');
  ok(!r.figura.length, 'todas las figuras tienen contenido (vacías: ' + r.figura.join(',') + ')');
  // también la escena: unos fotogramas del refugio
  const f = await ev(() => { BK.setSpeed(2); return new Promise((res) => setTimeout(() => { BK.setSpeed(0); res(BK.S.people.filter((q) => q._sx != null).length); }, 1500)); });
  ok(f > 0, 'el refugio dibuja a los habitantes (con posición en pantalla: ' + f + ')');
  nota('28 personajes × 7 ánimos × 9 poses (PC y escena en directo)');
});
