// Mundo y comunidades: explorar una región (con encuentro), 30 días de mundo vivo (noticias, regiones,
// comunidades), comercio con una comunidad (entrega diferida) y conservación al guardar y cargar.
const { prueba, MOVIL } = require('./lib');
module.exports = prueba('mundo', async ({ ev, ok, nota }) => {
  const r = await ev(() => {
    const S = BK.S, w = S.story.world, out = {};
    out.comunidades = BK.comms().length;
    out.estado = BK.expStatus(BK.EXPEDITIONS.find((m) => m.id === 'reg_bajo')).state;
    S.res.food = 200; S.res.water = 200; const lugares0 = Object.keys(w.places).length;
    out.envio = BK.sendExpedition('reg_bajo', ['ramiro', 'yusuf'], { food: 3, med: 0, ammo: 0 }, 0);
    S.speed = 2; out.encuentro = null;
    for (let i = 0; i < 3000 && S.expeditions.active.length; i++) { BK.step(0.1); const e = BK.eventQueue().find((x) => x.id.startsWith('mundo:')); if (e && !out.encuentro) { out.encuentro = e.title; BK.resolveEvent(e.id, e.choices[0].id); } }
    out.vuelve = S.expeditions.active.length === 0;
    const d0 = BK.day();
    for (let d = 0; d < 30; d++) { S.res.food = 200; S.res.water = 200; for (let i = 0; i < 1200; i++) BK.step(0.1); for (const e of BK.eventQueue()) BK.resolveEvent(e.id, e.choices ? e.choices[e.choices.length - 1].id : null); for (let k = 0; k < 8; k++) BK.UI.closeModal(); if (BK.arrival()) BK.decideArrival('reject'); }
    out.dias = BK.day() - d0; out.noticias = w.news.length; out.lugares = [lugares0, Object.keys(w.places).length];
    out.regiones = Object.keys(BK.REGIONS).map((id) => BK.regionState(id).txt);
    const c = BK.comm('cooperativa'); BK.revealLoc('embarcadero'); c.contact = true; c.rel = 30; S.res.ammo = 50;
    out.oferta = BK.tradeQuote('cooperativa', 'ammo', 20, 'food', 15); out.trato = BK.commTrade('cooperativa', 'ammo', 20, 'food', 15);
    out.entregas = w.deliveries.length; out.municion = S.res.ammo;
    out.antesDeGuardar = { comunidades: BK.comms().length, entregas: w.deliveries.length };
    BK.save(); BK.load(); out.tras = { comunidades: BK.comms().length, entregas: BK.S.story.world.deliveries.length };
    return out;
  });
  ok(r.comunidades >= 4, 'hay al menos 4 comunidades (' + r.comunidades + ')');
  ok(r.estado === 'available', 'explorar el Bajo Altomira está disponible al empezar');
  ok(r.envio && r.envio.ok, 'se envía la exploración');
  ok(r.vuelve, 'la exploración vuelve');
  ok(r.dias >= 10, 'el mundo avanza (' + r.dias + ' días)');
  ok(r.noticias > 0, 'se generan noticias del mundo (' + r.noticias + ')');
  ok(r.lugares[1] > r.lugares[0], 'se descubren lugares (' + r.lugares.join(' → ') + ')');
  ok(r.oferta && r.oferta.ok && r.trato && r.trato.ok, 'el comercio con la cooperativa se acepta');
  ok(r.entregas >= 1 && r.municion === 30, 'se paga al momento y la comida llega después');
  ok(JSON.stringify(r.tras) === JSON.stringify(r.antesDeGuardar), 'comunidades y entregas se conservan al cargar: ' + JSON.stringify([r.antesDeGuardar, r.tras]));
  nota('encuentro: ' + (r.encuentro || 'ninguno') + '; regiones: ' + r.regiones.join(' / '));
}, { dispositivo: MOVIL });
