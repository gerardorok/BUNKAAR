// Llegadas por varios caminos: una expedición de saqueo puede traer a alguien encontrado en el
// camino (con azar forzado); la radio de comunicaciones adelanta una llegada (la de Amara y Kofi exige
// además 8 habitantes, así que la prueba completa la población con personajes ya existentes).
const { prueba } = require('./lib');
module.exports = prueba('llegadas', async ({ ev, ok, nota }) => {
  const r = await ev(() => {
    BK.S.speed = 0; const out = {}, st = BK.S.story; st.blocks.b0 = Object.assign(st.blocks.b0 || {}, { state: 'done' });
    if (st.events.arrival) { st.events.done[st.events.arrival.id] = 'reject'; st.events.arrival = null; }
    const ms = BK.EXPEDITIONS.filter((m) => m.region === 'Bajo Altomira' && m.dyn === 'loot'), m = ms[0]; BK.revealLoc(m.loc);
    const R = Math.random; Math.random = () => 0.01;
    const team = BK.S.people.filter((q) => !BK.canGo(q.id)).map((q) => q.id).slice(0, 2);
    out.envio = BK.sendExpedition(m.id, team, { food: 4, med: 0, ammo: 0 }, 0, { gear: [] });
    BK.S.speed = 1; let t = 0; while (BK.S.expeditions.active.length && t < 40000) { BK.step(0.1); t++; for (let k = 0; k < 2; k++) BK.UI.closeModal(); }
    Math.random = R;
    const ar = BK.arrival(); out.camino = ar && ar.id; out.via = ar && BK.arrivalVia(ar.id);
    if (ar) { st.events.done[ar.id] = 'reject'; st.events.arrival = null; st._lastArrival = -1e9; }
    for (const id of ['hana', 'aitor', 'nadia', 'bilal', 'samira']) if (BK.S.people.length < 8 && BK.PERSON[id] && !BK.person(id)) BK.addPerson(id);
    out.pob = BK.S.people.length; BK.S.res.food = 300; BK.S.res.water = 300;
    BK.S.rooms.push({ id: 997, type: 'comunicaciones', lvl: 1, col: 1, w: 3, tier: 1, state: 'ok' });
    for (const id of Object.keys(BK.STORY_EVENTS)) if (BK.STORY_EVENTS[id].kind === 'arrival' && id !== 'radio' && !st.events.done[id]) st.events.done[id] = 'test';
    out.pendientes = Object.keys(BK.STORY_EVENTS).filter((id) => BK.STORY_EVENTS[id].kind === 'arrival' && !st.events.done[id]);
    BK.S.time = Math.ceil(BK.S.time / 1440) * 1440 + 2.4 * 1440 - 5; t = 0;
    while (!BK.arrival() && t < 40000) { BK.step(0.1); t++; for (let k = 0; k < 2; k++) BK.UI.closeModal(); }
    const a2 = BK.arrival(); out.radio = a2 && a2.id; out.viaRadio = a2 && BK.arrivalVia(a2.id); out.dia = BK.day();
    return out;
  });
  ok(r.envio && r.envio.ok, 'se envía la expedición de saqueo');
  ok(!!r.camino, 'la expedición trae a alguien encontrado en el camino (' + r.camino + ')');
  ok(!!r.via, 'la llegada explica por qué camino vino');
  ok(!!r.radio, 'con la radio de comunicaciones llega alguien más (' + r.radio + ', día ' + r.dia + '; habitantes: ' + r.pob + ')');
  nota('camino: ' + r.camino + ' — ' + r.via);
});
