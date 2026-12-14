// Expediciones: enviar con equipo, volver con resultado, recuperar el equipo, viajar en tren
// (gasta combustible) y fabricar equipo en el taller.
// Regla del juego (sim-exped.js): cada pieza de equipo puede perderse (2 % si la expedición sale bien)
// y hay un 35 % de probabilidad de encontrar equipo nuevo. La prueba comprueba esa regla, no un
// resultado fijo: cada pieza vuelve o figura como perdida, y lo nuevo figura como encontrado.
const { prueba } = require('./lib');
module.exports = prueba('expediciones', async ({ ev, ok, nota }) => {
  const r = await ev(() => {
    BK.S.speed = 0; const out = {};
    const run = (h) => { BK.S.speed = 1; let t = 0; while (t < h * 60) { BK.step(0.1); t += 0.4; for (let k = 0; k < 3; k++) BK.UI.closeModal(); } BK.S.speed = 0; };
    const force = () => { for (const a of BK.S.expeditions.active) a.odds = 100; };
    let res = null; BK.on('expedition-result', (x) => { res = x; });
    BK.revealLoc('estacion'); BK.revealLoc('conservas'); BK.S.items.componentes = 1; BK.S.items.combustible = 10; BK.S.res.food = 200;
    out.gear0 = JSON.stringify(BK.gearList());
    const team = BK.S.people.filter((q) => !BK.canGo(q.id)).map((q) => q.id).slice(0, 2);
    out.envio = BK.sendExpedition('loc_estacion', team, { food: 6, med: 0, ammo: 0 }, 0, { gear: ['cuerpo', 'linternas'] });
    out.activas = BK.S.expeditions.active.length;
    force(); run(10);
    out.res1 = res && res.out; out.gear1 = JSON.stringify(BK.gearList()); out.lineas1 = ((res && res.worldLines) || []).join(' ');
    out.nombres = Object.fromEntries(Object.entries(BK.GEAR).map(([k, g]) => [k, g.n.toLowerCase()])); out.activas1 = BK.S.expeditions.active.length;
    const mc = BK.EXPEDITIONS.find((x) => x.id === 'loc_conservas');
    out.horasPie = BK.expHours(mc, {}); out.horasTren = BK.expHours(mc, { rail: true });
    for (const q of BK.S.people) { q.needs.salud = 100; q.inf = null; }
    const team2 = BK.S.people.filter((q) => !BK.canGo(q.id)).map((q) => q.id).slice(0, 2);
    const f0 = BK.S.items.combustible; res = null;
    out.envioTren = BK.sendExpedition('loc_conservas', team2, { food: 6, med: 0, ammo: 0 }, 0, { rail: true, gear: [] });
    out.fuel = [f0, BK.S.items.combustible];
    force(); run(8); out.res2 = res && res.out;
    BK.S.rooms.push({ id: 998, type: 'taller', lvl: 0, col: 9, w: 3, tier: 1, state: 'ok' }); BK.S.res.mat = 300;
    const n0 = BK.gearCount('mochilas'); out.fab = BK.craft('g_mochilas'); run(3); out.mochilas = [n0, BK.gearCount('mochilas')];
    return out;
  });
  ok(r.envio && r.envio.ok !== false && r.activas === 1, 'se envía la expedición con equipo: ' + JSON.stringify(r.envio));
  ok(!!r.res1, 'la expedición vuelve con resultado (' + r.res1 + ')');
  ok(r.activas1 === 0, 'no quedan expediciones activas al volver');
  const g0 = JSON.parse(r.gear0), g1 = JSON.parse(r.gear1);
  const perdidaSinAviso = g0.filter((g) => !g1.includes(g) && !(/Se perdió/.test(r.lineas1) && r.lineas1.includes(r.nombres[g])));
  const nuevaSinAviso = g1.filter((g) => !g0.includes(g) && !/Encuentran equipamiento/.test(r.lineas1));
  ok(!perdidaSinAviso.length, 'cada pieza de equipo vuelve o figura como perdida (sin aviso: ' + perdidaSinAviso.join(',') + ')');
  ok(!nuevaSinAviso.length, 'el equipo nuevo figura como encontrado (sin aviso: ' + nuevaSinAviso.join(',') + ')');
  ok(r.horasTren < r.horasPie, 'en tren se tarda menos (' + r.horasPie + ' h a pie, ' + r.horasTren + ' h en tren)');
  ok(r.envioTren && r.envioTren.ok !== false, 'se envía en tren: ' + JSON.stringify(r.envioTren));
  ok(r.fuel[1] < r.fuel[0], 'el tren gasta combustible (' + r.fuel.join(' → ') + ')');
  ok(!!r.res2, 'la expedición en tren vuelve (' + r.res2 + ')');
  ok(r.fab && r.fab.ok !== false && r.mochilas[1] > r.mochilas[0], 'el taller fabrica mochilas (' + r.mochilas.join(' → ') + ') ' + JSON.stringify(r.fab));
  nota('resultados: ' + r.res1 + ', ' + r.res2 + '; equipo: ' + r.gear0 + ' → ' + r.gear1);
});
