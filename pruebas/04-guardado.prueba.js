// Guardado y carga: subir de nivel el refugio, guardar, recargar la página y recuperar el estado.
// Comprueba también que los campos con prefijo «_» (cachés de dibujo) no se guardan.
const { prueba, cerrar } = require('./lib');
module.exports = prueba('guardado', async ({ p, ev, ok }) => {
  const a = await ev(() => {
    const S = BK.S; S.res.mat = 999; const keep = BK.SHELTER[2].req; BK.SHELTER[2].req = [];
    const r = BK.levelUp(); BK.SHELTER[2].req = keep;
    for (let i = 0; i < 4000 && S.jobs.length; i++) BK.step(0.1);
    S.people[0]._pruebaTemporal = 123;
    const huella = { level: S.level, gente: S.people.map((q) => q.id).join(), salas: S.rooms.length, dia: BK.day(), mat: Math.round(S.res.mat) };
    BK.save(true);
    const raw = localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('bunkaar.save')));
    return { r, huella, guardaTemporal: raw.includes('_pruebaTemporal'), trabajos: S.jobs.length };
  });
  ok(a.r && a.r.ok !== false, 'se puede subir de nivel el refugio: ' + JSON.stringify(a.r));
  ok(a.huella.level === 2, 'el refugio queda en nivel 2 (' + a.huella.level + ')');
  ok(a.trabajos === 0, 'las obras terminan');
  ok(!a.guardaTemporal, 'los campos que empiezan por _ no se guardan');
  await p.reload(); await p.waitForFunction(() => window.BK && BK.S); await p.waitForTimeout(500); await cerrar(p);
  const b = await ev(() => ({ level: BK.S.level, gente: BK.S.people.map((q) => q.id).join(), salas: BK.S.rooms.length, dia: BK.day(), mat: Math.round(BK.S.res.mat) }));
  ok(JSON.stringify(b) === JSON.stringify(a.huella), 'tras recargar, el estado es el mismo: ' + JSON.stringify(a.huella) + ' → ' + JSON.stringify(b));
  const n = await ev(() => { BK.newGame(); return { level: BK.S.level, dia: BK.day() }; });
  ok(n.level === 1 && n.dia === 1, 'partida nueva vuelve al nivel 1 y al día 1 (' + JSON.stringify(n) + ')');
});
