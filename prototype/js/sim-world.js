/* BUNKAAR — v0.9 · Mundo abierto y comunidades.
   Reglas del exterior (los datos están en content/mundo.js):
   · Regiones con presión de infectados (hordas migratorias), tormentas y emisiones de radio que cambian cada día.
   · Lugares que se descubren explorando, por la radio o por otras comunidades, y cuyas existencias se agotan al saquearlos.
   · Decisiones durante el recorrido de una expedición (encuentros).
   · Comunidades que viven por su cuenta: comen, crecen, pasan hambre, comercian, se atacan, se dispersan y aparecen otras.
   · Diplomacia con el refugio: contacto, comercio, regalos, ayuda, pactos, alianzas, asaltos y represalias.
   · Transporte: camioneta (combustible y mantenimiento) y barcazas de la Cooperativa por el río Talamí.
   Todo el estado vive en S.story.world y se guarda con la partida. */
(() => {
const BK = window.BK, P = BK.PERSON, CAT = BK.CATALOG;
const S = () => BK.S, W = () => BK.S.story.world;
const nm = (id) => (P[id] ? P[id].name : id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const DAY = 1440;
const RES_N = { food: 'raciones', med: 'medicamentos', mat: 'materiales', ammo: 'munición', research: 'investigación', combustible: 'combustible' };
const HOME = BK.MAP_PLACES.refugio.p;
const okRoom = (t) => S().rooms.some((r) => r.type === t && r.state === 'ok');
const night = () => { const h = (S().time % DAY) / 60; return h >= 22 || h < 5; };

/* ======================= consultas básicas ======================= */
const L = (id) => BK.LOCATIONS[id];
const locName = (id) => (L(id) && L(id).n) || (BK.MAP_PLACES[id] || {}).n || id;
const locP = (id) => (L(id) && L(id).p) || (BK.MAP_PLACES[id] || {}).p || HOME;
const R = (id) => BK.REGIONS[id];
const dist = (p) => Math.hypot(p[0] - HOME[0], (p[1] - HOME[1]) * 1.3);
const travelH = (p) => Math.max(3, Math.round(2 + dist(p) * 9));
BK.locName = locName; BK.locP = locP;
BK.locKnown = (id) => !!W().places[id];
const reg = (id) => (W().regions[id] = W().regions[id] || { press: 0, storm: 0 });
BK.regionState = (id) => {
  const r = reg(id), storm = r.storm > S().time;
  const st = r.press >= 50 ? 'Horda' : r.press >= 20 ? 'Agitada' : 'En calma';
  return { press: Math.round(r.press), storm, st, txt: st + (storm ? ' · tormenta' : '') };
};
const stockOf = (id) => {
  const w = W(); if (!L(id) || !L(id).stock) return null;
  if (!w.locs[id]) w.locs[id] = JSON.parse(JSON.stringify(L(id).stock));
  return w.locs[id];
};
const stockTotal = (st) => Object.entries(st).reduce((a, [k, v]) => a + (k === 'items' ? Object.values(v).reduce((x, y) => x + y * 10, 0) : v * (BK.TRADE_VALUE[k] || 1)), 0);
const initTotal = (id) => stockTotal(L(id).stock);
BK.locStockTxt = (id) => {
  const st = stockOf(id); if (!st) return '';
  const k = stockTotal(st) / Math.max(1, initTotal(id));
  return k <= 0.04 ? 'Agotado' : k < 0.3 ? 'Queda poco' : k < 0.7 ? 'Saqueado a medias' : 'Casi intacto';
};
const depleted = (id) => { const st = stockOf(id); return st && stockTotal(st) / Math.max(1, initTotal(id)) <= 0.04; };
/* lo que se lleva un viaje: un 35 % de lo que queda de cada cosa (más con la camioneta) */
function tripLoot(id, opt) {
  const st = stockOf(id), out = {}; if (!st) return out;
  const k = 0.35 * (opt && opt.veh ? 1.4 : 1);
  for (const [r, v] of Object.entries(st)) {
    if (r === 'items') { const it = {}; for (const [i, q] of Object.entries(v)) if (q > 0) it[i] = Math.min(q, Math.max(1, Math.round(q * k * 1.5))); if (Object.keys(it).length) out.items = it; }
    else if (v >= 1) out[r] = Math.max(1, Math.round(v * k));
  }
  return out;
}

/* ======================= comunidades: estado ======================= */
const C = (id) => W().cs[id];
BK.comm = C;
BK.comms = () => Object.values(W().cs);
const alive = (c) => c && !c.gone;
const strOf = (c) => Math.round(c.pop * (0.5 + c.tr.agr) + (c.stock.ammo || 0) / 20);
BK.commStr = strOf;
const regionOfC = (c) => (L(c.home) || {}).region || 'bajo';
function mkComm(id, def, extra) {
  return Object.assign({ id, n: def.n, home: def.home, d: def.d, wants: def.wants || '', kind: def.kind || 'faccion', pop: def.pop, base: def.pop,
    stock: Object.assign({}, def.stock), prod: Object.assign({}, def.prod), tr: Object.assign({}, def.tr), rel: def.rel || 0,
    known: false, contact: false, pact: null, knowsYou: false, state: 'Estable', hunger: 0, rels: {}, born: S().time, gone: null, evT: 0, helpT: 0, flags: { boats: !!def.boats, cleans: !!def.cleans, cult: !!def.cult } }, extra || {});
}
BK.commRelText = (v) => (v >= 60 ? 'Aliados de confianza' : v >= 30 ? 'Buena relación' : v >= 10 ? 'Cordial' : v > -10 ? 'Neutral' : v > -40 ? 'Desconfianza' : 'Hostil');
BK.commPactText = (c) => ({ paz: 'Pacto de no agresión', alianza: 'Alianza' }[c.pact] || 'Sin pacto');
BK.commStockTxt = (c, k) => { const v = c.stock[k] || 0, need = c.pop * (k === 'food' ? 3 : k === 'ammo' ? 2 : 0.5); return v <= need * 0.3 ? 'Les falta' : v < need ? 'Poco' : v < need * 3 ? 'Suficiente' : 'Les sobra'; };
function news(txt, o = {}) {
  const w = W(), e = { t: S().time, txt, ...o };
  // el refugio se entera si conoce a la comunidad, si pasa en una región cercana o si tiene sala de comunicaciones
  e.heard = !!(o.force || (o.cid && C(o.cid) && C(o.cid).known) || (o.region && ['bajo', 'talami'].includes(o.region) && Math.random() < 0.6) || okRoom('comunicaciones') || (BK.mod ? BK.mod('newsAll') : 0) > 0);
  w.news.unshift(e); if (w.news.length > 80) w.news.length = 80;
  if (e.heard) BK.emit('world-news', e);
  return e;
}
BK.worldNews = () => W().news.filter((e) => e.heard);
function setKnown(c, how) {
  if (c.known) return;
  c.known = true; W().communities[c.id] = { n: c.n, t: S().time };
  if (!W().places[c.home]) W().places[c.home] = true;
  BK.chron('map', `Comunidad descubierta: ${c.n}${how ? ' (' + how + ')' : ''}.`);
  BK.log('story', `Comunidad descubierta: <b>${c.n}</b>.`);
  BK.emit('community-known', c);
}
function reveal(id, how) {
  const w = W(); if (w.places[id] || !BK.MAP_PLACES[id]) return false;
  w.places[id] = true;
  BK.chron('map', `Nuevo lugar en el mapa: ${locName(id)}${how ? ' (' + how + ')' : ''}.`);
  for (const c of BK.comms()) if (alive(c) && c.home === id) setKnown(c, 'al descubrir su asentamiento');
  return true;
}
BK.revealLoc = reveal;

/* ======================= expediciones del mundo abierto ======================= */
function locExp(id) {
  const Lc = L(id);
  return { id: 'loc_' + id, dyn: 'loot', loc: id, place: id, n: 'Saquear: ' + locName(id), team: [1, 4], repeat: true,
    get region() { return R(Lc.region).n; }, get hours() { return travelH(locP(id)); },
    get risk() { return clamp(Lc.risk + (reg(Lc.region).press >= 50 ? 1 : 0), 1, 5); },
    get d() { return `${BK.LOC_TYPES[Lc.type].n}. ${Lc.d} Estado: ${BK.locStockTxt(id).toLowerCase()}.`; },
    get rew() { return tripLoot(id, null); },
    check: () => (!W().places[id] ? 'Lugar sin descubrir' : depleted(id) ? 'Agotado: ya no queda nada útil' : null),
    hide: () => !W().places[id] };
}
function regExp(id) {
  const Rg = R(id);
  return { id: 'reg_' + id, dyn: 'explore', region: Rg.n, zone: 'reg_' + id, n: 'Explorar: ' + Rg.n, team: [1, 4], repeat: true, mapOnly: true,
    get hours() { return travelH(Rg.c) + 2; }, get risk() { return clamp(Rg.base + (reg(id).press >= 50 ? 1 : 0), 1, 5); },
    get d() { return `${Rg.d} Buscan lugares y comunidades que todavía no conoces.`; }, rew: {},
    check: () => (hiddenIn(id).length ? null : 'Ya conoces todo lo que hay en esta región'), hide: () => true };
}
function commExp(cid, kind) {
  return { id: kind + '_' + cid, dyn: kind, cid, team: kind === 'raid' ? [2, 4] : [1, 3], repeat: true, mapOnly: true,
    get place() { return C(cid) ? C(cid).home : null; }, get n() { return (kind === 'raid' ? 'Asaltar: ' : 'Visitar: ') + (C(cid) ? C(cid).n : cid); },
    get region() { return C(cid) ? R(regionOfC(C(cid))).n : ''; }, get hours() { return C(cid) ? travelH(locP(C(cid).home)) : 4; },
    get risk() { const c = C(cid); return !c ? 3 : kind === 'raid' ? clamp(Math.round(strOf(c) / 12) + 1, 2, 5) : clamp((c.tr.agr > 0.7 && c.rel < 0 ? 3 : 1) + (L(c.home) ? Math.floor(L(c.home).risk / 3) : 0), 1, 4); },
    get d() { const c = C(cid); if (!c) return ''; return kind === 'raid' ? `Atacar el asentamiento de ${c.n} para llevarse sus provisiones. Son unos ${c.pop} y su fuerza es ${strOf(c)}. Se convertirán en enemigos.` : `Ir a hablar con ${c.n} en ${locName(c.home)}. Establece el contacto para comerciar y negociar. Conviene ir en Negociar.`; },
    get rew() { const c = C(cid); return kind === 'raid' && c ? raidLoot(c, 1) : {}; },
    check: () => { const c = C(cid); if (!c || c.gone) return 'Esta comunidad ya no existe'; if (!c.known) return 'Comunidad desconocida'; if (kind === 'raid' && c.pact) return 'Tienes un pacto con ellos: rómpelo antes'; return null; },
    hide: () => true };
}
const hiddenIn = (rid) => Object.keys(BK.LOCATIONS).filter((id) => L(id).region === rid && !W().places[id] && BK.MAP_PLACES[id]);
function raidLoot(c, f) { const out = {}; for (const k of ['food', 'med', 'mat', 'ammo']) { const v = Math.round((c.stock[k] || 0) * 0.35 * f); if (v > 0) out[k] = v; } if ((c.stock.combustible || 0) >= 2) out.items = { combustible: Math.max(1, Math.round(c.stock.combustible * 0.3 * f)) }; return out; }
function addExp(m) { if (!BK.EXPEDITIONS.some((x) => x.id === m.id)) BK.EXPEDITIONS.push(m); }
for (const id of Object.keys(BK.LOCATIONS)) if (L(id).scav !== false && L(id).stock) addExp(locExp(id));
for (const id of Object.keys(BK.REGIONS)) addExp(regExp(id));
const commExps = (cid) => { addExp(commExp(cid, 'visit')); addExp(commExp(cid, 'raid')); };
for (const id of Object.keys(BK.COMMUNITY_DEFS)) commExps(id);

/* recompensa real de una salida (la usa sim.js al resolver) */
BK.expRew = (m, a) => {
  const opt = (a && a.opt) || {};
  if (m.dyn === 'loot') return tripLoot(m.loc, opt);
  if (m.dyn === 'raid') return {};
  if (m.dyn) return {};
  if (!opt.veh) return m.rew;
  const out = {}; for (const [k, v] of Object.entries(m.rew)) out[k] = k === 'items' ? v : Math.round(v * 1.3);
  return out;
};
/* transporte: qué opciones hay para una salida y cuántas horas dura */
const fuelNeed = (h) => Math.max(1, Math.ceil(h * 0.6 / 3));
BK.vehicle = () => W().vehicle;
BK.transportFor = (m) => {
  const out = [], v = W().vehicle, h = m.hours;
  if (v) out.push({ k: 'veh', n: 'Ir en camioneta', d: `Viaje más corto y más carga. Gasta ${fuelNeed(h)} de combustible y desgasta el vehículo (estado ${Math.round(v.cond)} %). Hace ruido.`,
    why: v.cond <= 0 ? 'La camioneta está averiada: repárala en el taller' : (S().items.combustible || 0) < fuelNeed(h) ? `Necesitas ${fuelNeed(h)} de combustible` : null });
  const coop = C('cooperativa'), rid = m.dyn === 'explore' ? m.zone.slice(4) : m.place && L(m.place) ? L(m.place).region : m.place && ['caspe', 'mequinenza'].includes(m.place) ? 'talami' : null;
  if (coop && alive(coop) && coop.known && rid === 'talami') out.push({ k: 'boat', n: 'Barcaza de la Cooperativa', d: 'Por el río Talamí: más rápido y discreto. Cuesta 4 raciones para la Cooperativa.',
    why: !coop.contact ? 'Primero hay que establecer contacto con la Cooperativa' : coop.rel < 15 ? 'La Cooperativa no se fía lo suficiente (relación 15 o más)' : S().res.food < 4 ? 'Faltan 4 raciones' : null });
  return out;
};
BK.expHours = (m, opt = {}) => {
  let h = m.hours;
  if (opt.veh) h *= 0.6; else if (opt.boat) h *= 0.55;
  const rid = m.dyn === 'explore' ? m.zone.slice(4) : m.place && L(m.place) ? L(m.place).region : null;
  if (rid && reg(rid).storm > S().time) h *= 1.4;
  h *= 1 - (BK.mod ? BK.mod('expHours') : 0);
  return Math.max(1, Math.round(h));
};
BK.expOptCheck = (m, opt = {}) => { for (const t of BK.transportFor(m)) if (opt[t.k] && t.why) return t.why; if (opt.veh && opt.boat) return 'Elige un solo transporte'; for (const k of ['veh', 'boat']) if (opt[k] && !BK.transportFor(m).some((t) => t.k === k)) return 'Transporte no disponible'; return null; };
/* modificadores del mundo a la probabilidad de una salida */
BK.worldOdds = (m, team, sup, ap, opt = {}) => {
  let mod = 0; const notes = [];
  const rid = m.dyn === 'explore' ? m.zone.slice(4) : m.place && L(m.place) ? L(m.place).region : null;
  if (rid) {
    const r = reg(rid);
    if (r.press >= 10) { const s = Math.round(r.press / 5); mod -= s; notes.push(`${r.press >= 50 ? 'Una horda cruza' : 'Hay movimiento de infectados en'} ${R(rid).n} (−${s} %).`); }
    if (r.storm > S().time) { mod -= 8; notes.push('Tormenta en la región: el viaje será más lento (−8 %).'); }
  }
  if (opt.veh) { mod += 4; notes.push('En camioneta pueden huir rápido (+4 %), pero el motor agita la zona.'); }
  if (opt.boat) { mod += 3; notes.push('La barcaza evita los caminos (+3 %).'); }
  if (m.dyn === 'raid') { const c = C(m.cid); if (c) { const s = Math.round(strOf(c) * 0.7); mod -= s; notes.push(`Defienden su asentamiento con una fuerza de ${strOf(c)} (−${s} %). Si ganan, ${c.n} buscará venganza.`); } }
  if (m.dyn === 'visit') { const c = C(m.cid); if (c && c.tr.agr > 0.7 && c.rel < 0) { mod -= 10; notes.push(`${c.n} recibe mal a los desconocidos (−10 %).`); } if (ap === 2) { mod += 8; notes.push('Ir a negociar facilita el encuentro (+8 %).'); } }
  if (m.dyn === 'explore') notes.push('Explorar descubre lugares y comunidades de la región.');
  return { mod, notes };
};
/* la agitación de la zona y la exposición usan la zona de la región cuando no hay lugar */
const baseZone = BK.zoneOdds;
BK.zoneOdds = (m, ap) => baseZone(m.place ? m : { place: m.zone, n: m.n }, ap);

/* ======================= resultado de las salidas ======================= */
BK.on('expedition-sent', ({ m, a }) => {
  if (a && a.opt && a.opt.veh) { const v = W().vehicle; S().items.combustible = (S().items.combustible || 0) - fuelNeed(m.hours); const z = BK.S.zones || (BK.S.zones = {}); const zk = m.place || m.zone; z[zk] = (z[zk] || 0) + 0.6; v.trips = (v.trips || 0) + 1; }
  if (a && a.opt && a.opt.boat) { S().res.food -= 4; const c = C('cooperativa'); c.stock.food += 4; c.rel = clamp(c.rel + 2, -100, 100); }
});
BK.on('expedition-result', (r) => {
  const { m, out, a } = r, f = out === 'ok' ? 1 : out === 'partial' ? 0.5 : 0, w = W(), lines = [];
  if (a && a.opt && a.opt.veh && w.vehicle) { w.vehicle.cond = clamp(w.vehicle.cond - (rnd(6, 14) + (out === 'fail' ? 10 : 0)) * (1 - (BK.mod ? BK.mod('vehWear') : 0)), 0, 100); if (w.vehicle.cond <= 0) lines.push('La camioneta volvió averiada.'); }
  if (a && a.bonus) for (const [k, v] of Object.entries(a.bonus)) if (f > 0 || k) { if (k === 'combustible') S().items.combustible = (S().items.combustible || 0) + v; else S().res[k] = (S().res[k] || 0) + v; lines.push(`Encontrado en el camino: ${v} ${RES_N[k]}`); }
  if (a && a.newVehicle && f > 0) { w.vehicle = { cond: 55, trips: 0 }; lines.push('Traen una camioneta que todavía arranca.'); BK.chron('map', 'El refugio consigue una camioneta.'); }
  if (m.dyn === 'loot' && f > 0) {
    const st = stockOf(m.loc), got = BK.expRew(m, a);
    for (const [k, v] of Object.entries(got)) { if (k === 'items') { for (const [i, q] of Object.entries(v)) st.items[i] = Math.max(0, st.items[i] - Math.round(q * f)); } else st[k] = Math.max(0, st[k] - Math.round(v * f)); }
    if (depleted(m.loc)) lines.push(`${locName(m.loc)} quedó agotado.`);
    if (L(m.loc).vehicle && !w.vehicle && !w.vehSeen) { w.vehSeen = true; if (a.team.some((id) => P[id].skills.ingenieria >= 5)) { w.vehicle = { cond: 45, trips: 0 }; lines.push(`Entre los coches abandonados, ${nm(a.team.find((id) => P[id].skills.ingenieria >= 5))} logra arrancar una camioneta.`); BK.chron('map', 'El refugio consigue una camioneta.'); } else lines.push('Hay vehículos abandonados, pero nadie del equipo sabe ponerlos en marcha (Ingeniería 5).'); }
  }
  if (m.dyn === 'explore') {
    const rid = m.zone.slice(4), hid = hiddenIn(rid).sort((x, y) => dist(locP(x)) - dist(locP(y)));
    const n = (out === 'ok' ? 2 : out === 'partial' ? 1 : 0) + (out !== 'fail' && BK.expExploreBonus ? BK.expExploreBonus(a) : 0);
    for (const id of hid.slice(0, n)) { reveal(id, 'explorando'); lines.push(`Descubren: ${locName(id)} (${BK.LOC_TYPES[L(id).type].n.toLowerCase()}).`); }
    if (!n) lines.push('No encuentran nada nuevo.');
    // a veces se cruzan con un refugio independiente de la región
    for (const c of BK.comms()) if (alive(c) && !c.known && regionOfC(c) === rid && f > 0 && Math.random() < 0.6) { setKnown(c, 'explorando'); lines.push(`Encuentran a ${c.n}.`); }
  }
  if (m.dyn === 'visit') {
    const c = C(m.cid);
    if (c && f > 0) { const first = !c.contact; c.contact = true; c.knowsYou = true; c.rel = clamp(c.rel + (out === 'ok' ? 6 : 2), -100, 100); lines.push(first ? `Contacto establecido con ${c.n}. Ya pueden comerciar y negociar.` : `${c.n} los recibe (relación ${Math.round(c.rel)}).`); if (first) BK.chron('map', `Contacto con ${c.n}.`); }
    else if (c) { c.rel = clamp(c.rel - 5, -100, 100); c.knowsYou = true; lines.push(`${c.n} no quiso hablar con ellos.`); }
  }
  if (m.dyn === 'raid') {
    const c = C(m.cid);
    if (c) {
      if (f > 0) {
        const got = raidLoot(c, f);
        for (const [k, v] of Object.entries(got)) { if (k === 'items') { S().items.combustible = (S().items.combustible || 0) + v.combustible; c.stock.combustible -= v.combustible; lines.push(`Botín: ${v.combustible} combustible`); } else { S().res[k] = (S().res[k] || 0) + v; c.stock[k] -= v; lines.push(`Botín: ${v} ${RES_N[k]}`); } }
        c.pop = Math.max(0, c.pop - (out === 'ok' ? 2 : 1));
      }
      c.rel = clamp(c.rel - 60, -100, 100); c.pact = null; c.knowsYou = true; c.known = true;
      news(`El refugio asalta a ${c.n}.`, { cid: c.id, force: true });
      BK.chron('conflict', `Asalto a ${c.n}: ${out === 'ok' ? 'éxito' : out === 'partial' ? 'éxito a medias' : 'fracaso'}.`);
      for (const o of BK.comms()) if (alive(o) && o.id !== c.id && o.known && (o.rels[c.id] || 0) > 20) { o.rel = clamp(o.rel - 15, -100, 100); lines.push(`${o.n}, que tenía buena relación con ellos, se fía menos de ti.`); }
      if (Math.random() < Math.min(0.95, 0.75 * (BK.D ? BK.D('hostile') : 1)) && c.pop >= 4) { w.retal.push({ cid: c.id, t: S().time + rnd(0.6, 2.5) * DAY }); lines.push(`${c.n} buscará venganza.`); }
      for (const p of S().people) if (!p.away && P[p.id].traits && P[p.id].traits.some((t) => /Honest|Justa|Compasiv|Pacient/i.test(t))) BK.psychNote(p.id, `No le gustó el asalto a ${c.n}.`);
      if (c.pop < 3) disperse(c, 'tras el asalto del refugio');
    }
  }
  // limpia los encuentros pendientes de esta salida
  if (a && a.encId) dropEvent(a.encId);
  if (lines.length) { r.worldLines = lines; BK.log('story', lines.join(' ')); }
});

/* ======================= decisiones durante el recorrido ======================= */
const ENC = {
  horda: (a, m) => ({ title: `Horda en el camino: ${m.n.replace(/^[^:]+: /, '')}`, text: `El equipo (${a.team.map(nm).join(', ')}) ve una horda cruzando la carretera por delante.`,
    choices: [
      { id: 'esperar', t: 'Esperar escondidos a que pase', d: 'Tres horas más de viaje, sin más riesgo.', fx: () => { a.ends += 180; return ['El equipo espera: vuelve 3 h más tarde']; } },
      { id: 'rodear', t: 'Dar un rodeo', d: 'Una hora más y un poco más de riesgo (−6 %).', fx: () => { a.ends += 60; a.odds -= 6; return ['Rodean la horda: +1 h, −6 %']; } },
      { id: 'abrirse', t: 'Abrirse paso', d: a.sup.ammo >= 10 ? 'Gastan 10 de la munición que llevan (−4 %).' : 'Sin munición suficiente: muy arriesgado (−18 %).', fx: () => { if (a.sup.ammo >= 10) { a.sup.ammo -= 10; a.odds -= 4; return ['Se abren paso a tiros']; } a.odds -= 18; return ['Se abren paso como pueden: −18 %']; } }] }),
  atrapados: (a, m) => ({ title: 'Supervivientes atrapados', text: `Gritos desde un edificio rodeado de infectados. Hay gente atrapada dentro. El equipo (${a.team.map(nm).join(', ')}) puede intentar sacarlos.`,
    choices: [
      { id: 'ayudar', t: 'Ayudarlos', d: 'Más riesgo para el equipo (−8 %). Quizá lo recuerden.', fx: () => {
        a.odds -= 8; const c = pick(BK.comms().filter(alive)); const out = ['Los sacan de ahí: −8 %'];
        if (c) { c.rel = clamp(c.rel + 10, -100, 100); if (!c.known) setKnown(c, 'por los supervivientes rescatados'); out.push(`Eran gente de ${c.n}: les debe un favor (+10)`); }
        for (const id of a.team) if (BK.persOf && BK.persOf(id).care > 1) BK.psychNote(id, 'Rescató a gente atrapada.');
        return out; } },
      { id: 'seguir', t: 'Seguir adelante', d: 'Nadie arriesga nada. No todos lo olvidarán.', fx: () => { for (const id of a.team) { const p = BK.person(id); if (p && BK.persOf && BK.persOf(id).care > 1) { p.needs.moral = clamp(p.needs.moral - 10, 0, 100); BK.psychNote(id, 'Dejaron atrás a gente atrapada.'); } } return ['Siguen adelante']; } }] }),
  alijo: (a, m) => ({ title: 'Un alijo escondido', text: 'En una casa abandonada encuentran una despensa tapiada. Huele mal: puede haber un infectado dentro.',
    choices: [
      { id: 'abrir', t: 'Abrirla', d: 'Puede haber provisiones. Riesgo de contacto con fluidos.', fx: () => {
        const k = pick(['food', 'food', 'med', 'ammo', 'mat']), v = { food: Math.round(rnd(10, 25)), med: Math.round(rnd(2, 4)), ammo: Math.round(rnd(10, 20)), mat: Math.round(rnd(15, 30)) }[k];
        a.bonus = a.bonus || {}; a.bonus[k] = (a.bonus[k] || 0) + v; const out = [`Encuentran ${v} ${RES_N[k]}`];
        if (Math.random() < 0.2 * (BK.infRiskF ? BK.infRiskF() : 1) && BK.expose) { const p = BK.person(pick(a.team)); if (p) { BK.expose(p.id, 'bilis', 'al abrir una despensa tapiada', 'fluidos', true); out.push(`${nm(p.id)} se manchó con fluidos infectados`); } }
        return out; } },
      { id: 'dejar', t: 'Dejarla cerrada', d: 'Sin riesgo.', fx: () => ['La dejan cerrada'] }] }),
  patrulla: (a, m, c) => ({ title: `Patrulla de ${c.n}`, text: `El equipo se cruza con una patrulla armada de ${c.n}. Relación: ${BK.commRelText(c.rel).toLowerCase()}.`,
    choices: [
      { id: 'pagar', t: 'Pagar el paso con 5 raciones', d: 'Mejora un poco la relación.', fx: () => { if (S().res.food < 5) return ['No hay raciones para pagar: los dejan pasar a regañadientes']; S().res.food -= 5; c.stock.food += 5; c.rel = clamp(c.rel + 4, -100, 100); c.knowsYou = true; if (!c.known) setKnown(c, 'una patrulla'); return [`Pagan el paso (${c.n} +4)`]; } },
      { id: 'evitar', t: 'Esconderse y esperar', d: 'Dos horas más.', fx: () => { a.ends += 120; return ['Esperan escondidos: +2 h']; } },
      { id: 'enfrentar', t: 'Enfrentarse', d: 'Se quedan su munición si ganan. La relación cae mucho.', fx: () => { a.odds -= 6; c.rel = clamp(c.rel - 25, -100, 100); c.knowsYou = true; if (!c.known) setKnown(c, 'una patrulla'); a.bonus = a.bonus || {}; a.bonus.ammo = (a.bonus.ammo || 0) + 10; c.stock.ammo = Math.max(0, (c.stock.ammo || 0) - 10); news(`Una patrulla de ${c.n} se enfrenta a gente del refugio.`, { cid: c.id }); return ['Enfrentamiento: −6 %, +10 munición', `${c.n} −25`]; } }] }),
  tormenta: (a, m) => ({ title: 'Tormenta', text: 'Se levanta una tormenta. No se ve a diez metros y el agua corre por los caminos.',
    choices: [
      { id: 'refugio', t: 'Refugiarse hasta que pase', d: 'Cuatro horas más.', fx: () => { a.ends += 240; return ['Esperan la tormenta: +4 h']; } },
      { id: 'seguir', t: 'Seguir', d: 'Más riesgo (−10 %).', fx: () => { a.odds -= 10; return ['Siguen bajo la tormenta: −10 %']; } }] }),
  camioneta: (a, m) => ({ title: 'Una camioneta que todavía arranca', text: `Hay una camioneta en una cuneta con las llaves puestas. ${nm(a.team.find((id) => P[id].skills.ingenieria >= 5))} cree que puede ponerla en marcha.`,
    choices: [
      { id: 'llevar', t: 'Traerla al refugio', d: 'Una hora más. El refugio tendrá vehículo.', fx: () => { a.ends += 60; a.newVehicle = true; return ['Vuelven con la camioneta si todo sale bien']; } },
      { id: 'dejar', t: 'Dejarla', d: 'Sin retraso.', fx: () => ['La dejan'] }] })
};
function encounterFor(a, m) {
  const rid = m.dyn === 'explore' ? m.zone.slice(4) : m.place && L(m.place) ? L(m.place).region : 'bajo';
  const opts = ['horda', 'atrapados', 'alijo'];
  if (reg(rid).storm > S().time) opts.push('tormenta', 'tormenta');
  if (reg(rid).press >= 30) opts.push('horda');
  const pat = BK.comms().filter((c) => alive(c) && regionOfC(c) === rid && c.tr.agr >= 0.5);
  if (pat.length) opts.push('patrulla');
  if (!W().vehicle && a.team.some((id) => P[id].skills.ingenieria >= 5) && Math.random() < 0.3) opts.push('camioneta');
  const k = pick(opts);
  return { k, cid: k === 'patrulla' ? pick(pat).id : null };
}
function defineEvent(eid) {
  const p = W().pend[eid]; if (!p) return false;
  let def = null;
  if (p.k === 'ruta') {
    const a = S().expeditions.active.find((x) => x.encId === eid); if (!a) return false;
    const m = BK.EXPEDITIONS.find((x) => x.id === a.id); const c = p.cid && C(p.cid);
    if (p.enc === 'patrulla' && !c) return false;
    def = ENC[p.enc](a, m, c);
  } else def = COMM_EV[p.k] && COMM_EV[p.k](p);
  if (!def) return false;
  BK.STORY_EVENTS[eid] = { id: eid, kind: 'system', manual: true, who: def.who || [], title: def.title, text: def.text,
    choices: def.choices.map((ch) => ({ id: ch.id, t: ch.t, d: ch.d, cond: ch.cond, run: () => { delete W().pend[eid]; return ch.fx() || []; } })) };
  return true;
}
function queueWorldEvent(eid, data) {
  W().pend[eid] = data;
  if (!defineEvent(eid)) { delete W().pend[eid]; return; }
  delete BK.S.story.events.done[eid];
  BK.queueEvent(eid);
}
function dropEvent(eid) { delete W().pend[eid]; const ev = BK.S.story.events; ev.queue = ev.queue.filter((x) => x !== eid); }
let encN = 0;
function checkEncounters() {
  for (const a of S().expeditions.active) {
    if (a.encDone) continue;
    const m = BK.EXPEDITIONS.find((x) => x.id === a.id); if (!m) continue;
    const t0 = a.t0 || (a.t0 = S().time), prog = (S().time - t0) / Math.max(1, a.ends - t0);
    if (prog < 0.3) continue;
    a.encDone = true;
    if (Math.random() > 0.45) continue;
    const e = encounterFor(a, m), eid = `mundo:ruta:${Math.floor(S().time)}:${encN++}`;
    a.encId = eid;
    queueWorldEvent(eid, { k: 'ruta', enc: e.k, cid: e.cid });
  }
}

// para pruebas: fuerza un encuentro de tipo k a una expedición en curso
BK.forceEncounter = (a, k, cid) => { const eid = `mundo:ruta:${Math.floor(S().time)}:${encN++}`; a.encDone = true; a.encId = eid; queueWorldEvent(eid, { k: 'ruta', enc: k, cid: cid || null }); return eid; };

/* ======================= acontecimientos de las comunidades ======================= */
const yourDef = () => { const s = S(); return 3 + s.people.filter((p) => !p.away && p.room && ['defensa', 'armeria'].includes(BK.room(p.room).type)).reduce((a, p) => a + P[p.id].skills.combate, 0) + s.people.filter((p) => !p.away && !BK.isChild(p.id)).reduce((a, p) => a + P[p.id].skills.combate * 0.25, 0) + Math.min(s.res.ammo || 0, 25) / 4 + (okRoom('defensa') ? 14 : 0) + BK.allyDef() + (BK.mod ? BK.mod('def') : 0); };
BK.allyDef = () => BK.comms().filter((c) => alive(c) && c.pact === 'alianza').reduce((a, c) => a + Math.min(12, strOf(c) * 0.2), 0);
const surplus = (c) => ['food', 'med', 'mat', 'ammo', 'combustible'].filter((k) => (c.stock[k] || 0) > c.pop * ({ food: 4, med: 0.6, mat: 3, ammo: 3, combustible: 0.3 })[k]);
const needOf = (c) => ['food', 'med', 'ammo', 'mat'].filter((k) => (c.stock[k] || 0) < c.pop * ({ food: 2, med: 0.3, mat: 1, ammo: 1 })[k]);
const youHave = (k) => (k === 'combustible' ? S().items.combustible || 0 : S().res[k] || 0);
const youAdd = (k, v) => { if (k === 'combustible') S().items.combustible = Math.max(0, (S().items.combustible || 0) + v); else S().res[k] = Math.max(0, (S().res[k] || 0) + v); };
const COMM_EV = {
  oferta: (p) => { const c = C(p.cid); if (!alive(c)) return null; return { title: `${c.n} ofrece un trato`, text: `Una caravana de ${c.n} se acerca a la puerta. Ofrecen ${p.q} ${RES_N[p.give]} a cambio de ${p.q2} ${RES_N[p.take]}. Tienes ${Math.floor(youHave(p.take))}.`,
    choices: [
      { id: 'aceptar', t: 'Aceptar el trato', d: `Entregas ${p.q2} ${RES_N[p.take]} y recibes ${p.q} ${RES_N[p.give]}.`, fx: () => { if (youHave(p.take) < p.q2) return ['No tienes suficiente: el trato se cae']; youAdd(p.take, -p.q2); youAdd(p.give, p.q); c.stock[p.take] = (c.stock[p.take] || 0) + p.q2; c.stock[p.give] -= p.q; c.rel = clamp(c.rel + 3, -100, 100); c.contact = true; return [`Trato hecho con ${c.n}`]; } },
      { id: 'rechazar', t: 'Rechazarlo', d: 'Se van sin más.', fx: () => { c.contact = true; return ['Rechazas el trato']; } }] }; },
  ayuda: (p) => { const c = C(p.cid); if (!alive(c)) return null; return { title: `${c.n} pide ayuda`, text: `${c.n} pasa hambre y pide ${p.q} ${RES_N[p.res]} a su ${c.pact === 'alianza' ? 'aliado' : 'vecino'}. Tienes ${Math.floor(youHave(p.res))}.`,
    choices: [
      { id: 'dar', t: `Enviarles ${p.q} ${RES_N[p.res]}`, d: 'La relación mejora mucho.', fx: () => { if (youHave(p.res) < p.q) return ['No tienes suficiente']; youAdd(p.res, -p.q); c.stock[p.res] = (c.stock[p.res] || 0) + p.q; c.rel = clamp(c.rel + 12, -100, 100); news(`El refugio ayuda a ${c.n} en su crisis.`, { cid: c.id }); return [`${c.n} no lo olvidará (+12)`]; } },
      { id: 'negar', t: 'No ayudarles', d: c.pact === 'alianza' ? 'Una alianza se resiente si no se cumple.' : 'La relación empeora.', fx: () => { c.rel = clamp(c.rel - 10, -100, 100); c.refused = (c.refused || 0) + 1; if (c.pact === 'alianza' && c.refused >= 2) { c.pact = 'paz'; return [`${c.n} rompe la alianza: queda un pacto de no agresión`]; } return [`${c.n} −10`]; } }] }; },
  tributo: (p) => { const c = C(p.cid); if (!alive(c)) return null; return { title: `${c.n} exige un tributo`, text: `Una delegación armada de ${c.n} se planta en la puerta. Exigen ${p.food} raciones y ${p.ammo} de munición «por protección». Su fuerza es ${strOf(c)}; tu defensa, unos ${Math.round(yourDef())}.`,
    choices: [
      { id: 'pagar', t: 'Pagar', d: 'Te dejan en paz unos días.', fx: () => { const f = Math.min(p.food, S().res.food), am = Math.min(p.ammo, S().res.ammo); youAdd('food', -f); youAdd('ammo', -am); c.stock.food += f; c.stock.ammo += am; W().trib[c.id] = S().time + 6 * DAY; c.rel = clamp(c.rel + 4, -100, 100); for (const q of S().people) if (!q.away && !BK.isChild(q.id)) q.needs.moral = clamp(q.needs.moral - 4, 0, 100); return [`Pagas a ${c.n}`, 'El refugio lo vive como una humillación']; } },
      { id: 'pacto', t: 'Pagar la mitad y proponer un pacto de no agresión', d: 'Solo si no los odian demasiado (relación −30 o más).', fx: () => { if (c.rel < -30) { c.rel = clamp(c.rel - 5, -100, 100); W().retal.push({ cid: c.id, t: S().time + rnd(1, 3) * DAY }); return [`${c.n} se ríe de la propuesta y se va`, 'Volverán']; } const f = Math.min(Math.round(p.food / 2), S().res.food), am = Math.min(Math.round(p.ammo / 2), S().res.ammo); youAdd('food', -f); youAdd('ammo', -am); c.pact = 'paz'; c.rel = clamp(c.rel + 10, -100, 100); return [`Pacto de no agresión con ${c.n}`]; } },
      { id: 'negar', t: 'Negarse', d: 'Puede haber represalias.', fx: () => { c.rel = clamp(c.rel - 12, -100, 100); if (Math.random() < 0.65) W().retal.push({ cid: c.id, t: S().time + rnd(0.8, 3) * DAY }); for (const q of S().people) if (!q.away && P[q.id].traits && P[q.id].traits.some((t) => /Valiente|Disciplinad|Testarud/i.test(t))) BK.addTrust(q.id, 3); return [`Te niegas a pagar a ${c.n}`, 'Puede que vuelvan']; } }] }; },
  acoger: (p) => { const c = C(p.cid); if (!alive(c) || !BK.person(p.pid)) return null; return { title: `${c.n} ofrece acoger a ${nm(p.pid)}`, who: [p.pid], text: `Dos miembros de ${c.n} hablaron con ${nm(p.pid)}, que lleva días sin ánimo. Le ofrecen irse con ellos: dicen que allí encontrará paz. ${nm(p.pid)} parece dispuesto.`,
    choices: [
      { id: 'dejar', t: 'Dejar que se vaya con ellos', d: 'Se marcha del refugio.', fx: () => { BK.leave(p.pid, `Se fue con ${c.n}.`); c.pop += 1; c.rel = clamp(c.rel + 8, -100, 100); return [`${nm(p.pid)} se fue con ${c.n}`]; } },
      { id: 'quedar', t: 'Pedirle que se quede', d: 'Depende de cuánto confíe en ti.', fx: () => { if (Math.random() < 0.4 + BK.trust(p.pid) / 100) { const q = BK.person(p.pid); if (q) q.needs.moral = clamp(q.needs.moral + 15, 0, 100); BK.psychNote(p.pid, `Decide no irse con ${c.n}.`); return [`${nm(p.pid)} se queda`]; } BK.leave(p.pid, `Se fue con ${c.n} pese a todo.`); c.pop += 1; return [`${nm(p.pid)} se va igualmente`]; } }] }; },
  limpieza: (p) => { const c = C(p.cid); if (!alive(c)) return null; return { title: `${c.n} ofrece «limpiar» los alrededores`, text: `Un oficial de ${c.n} ofrece barrer los alrededores del refugio. Quieren ${p.ammo} de munición o ${p.med} medicamentos. Sus métodos no distinguen mucho entre infectados y personas.`,
    choices: [
      { id: 'municion', t: `Pagar ${p.ammo} de munición`, d: 'Baja la amenaza y la presión de infectados cerca del refugio.', fx: () => { if (S().res.ammo < p.ammo) return ['No tienes esa munición']; youAdd('ammo', -p.ammo); return cleanup(c); } },
      { id: 'medicinas', t: `Pagar ${p.med} medicamentos`, d: 'Igual, a cambio de medicinas.', fx: () => { if (S().res.med < p.med) return ['No tienes esos medicamentos']; youAdd('med', -p.med); return cleanup(c); } },
      { id: 'no', t: 'Rechazar', d: 'Se van.', fx: () => { c.rel = clamp(c.rel - 3, -100, 100); return ['Rechazas la oferta']; } }] }; },
  exploradores: (p) => { const c = C(p.cid); if (!alive(c)) return null; return { title: `Exploradores de ${c.n} en la puerta`, text: `Tres personas armadas de ${c.n} encontraron el refugio. ${c.d} Piden hablar con quien manda.`,
    choices: [
      { id: 'recibir', t: 'Recibirlos y hablar', d: 'Contacto establecido: podrán comerciar y negociar.', fx: () => { setKnown(c, 'vinieron a la puerta'); c.contact = true; c.knowsYou = true; c.rel = clamp(c.rel + 5, -100, 100); return [`Contacto con ${c.n}`]; } },
      { id: 'despedir', t: 'Despedirlos desde la puerta', d: 'Sabrán dónde están, sin contacto.', fx: () => { setKnown(c, 'vinieron a la puerta'); c.knowsYou = true; return [`${c.n} se va sin más`]; } }] }; }
};
function cleanup(c) {
  const w = BK.S.story.world; w.threat = Math.max(1, w.threat - 1.5); reg('bajo').press = Math.max(0, reg('bajo').press - 40); c.rel = clamp(c.rel + 5, -100, 100);
  const z = BK.S.zones || {}; for (const k of Object.keys(z)) z[k] = Math.max(0, z[k] - 1);
  news(`${c.n} barre los alrededores del refugio.`, { cid: c.id, force: true });
  for (const q of S().people) if (!q.away && BK.persOf && BK.persOf(q.id).care > 1) BK.psychNote(q.id, `Le inquieta a quién más «limpió» ${c.n}.`);
  return ['Baja la amenaza (−1,5) y la presión de infectados cerca del refugio'];
}
function commEvents(c) {
  const s = S(), w = W(), t = s.time;
  if (!alive(c) || t < c.evT || BK.day() < 4) return;
  const ev = (k, data, cd = 2) => { c.evT = t + cd * DAY; queueWorldEvent(`mundo:${k}:${c.id}:${Math.floor(t)}`, { k, cid: c.id, ...data }); };
  // primer contacto: comunidades de regiones cercanas pueden encontrar el refugio (más si hace ruido)
  if (!c.knowsYou && ['bajo', 'talami', 'penalba'].includes(regionOfC(c)) && (c.tr.agr < 0.7 || BK.day() >= (BK.D ? BK.D('grace') : 1) - 1) && Math.random() < 0.04 + (BK.noise ? BK.noise() / 100 : 0)) return ev('exploradores', {}, 3);
  if (!c.known) return;
  const hungry = c.hunger > 0 || (c.stock.food || 0) < c.pop * 1.5;
  if (c.flags.cult && c.knowsYou) { const d = s.people.filter((p) => !p.away && !BK.isChild(p.id) && p.needs.moral < 22); if (d.length && Math.random() < 0.3) return ev('acoger', { pid: pick(d).id }, 5); }
  if (c.tr.agr > 0.7 && c.knowsYou && c.pact !== 'paz' && c.pact !== 'alianza' && c.rel < 20 && !(w.trib[c.id] > t) && strOf(c) > yourDef() * 0.7 && Math.random() < (0.3 + (hungry ? 0.2 : 0)) * (BK.D ? BK.D('hostile') : 1)) return ev('tributo', { food: Math.round(rnd(20, 40)), ammo: Math.round(rnd(10, 25)) }, 4);
  if (c.flags.cleans && c.contact && (w.threat > 3 || reg('bajo').press > 30) && Math.random() < 0.25) return ev('limpieza', { ammo: 40, med: 10 }, 5);
  if (hungry && c.contact && c.rel >= 10 && Math.random() < 0.5) { const r = pick(['food', ...needOf(c).filter((k) => k !== 'mat')]); return ev('ayuda', { res: r, q: r === 'food' ? Math.round(rnd(15, 30)) : r === 'med' ? 4 : 15 }, 3); }
  if (c.contact && c.tr.trade > 0.4 && c.rel > -10 && Math.random() < 0.18 + c.tr.trade * 0.12) {
    const give = pick(surplus(c).length ? surplus(c) : ['food']), wants = (needOf(c).filter((k) => k !== give)[0]) || pick(['ammo', 'med', 'mat', 'food'].filter((k) => k !== give));
    const q = give === 'med' ? Math.round(rnd(3, 6)) : give === 'combustible' ? Math.round(rnd(2, 4)) : Math.round(rnd(15, 35));
    const fair = (q * BK.TRADE_VALUE[give]) / BK.TRADE_VALUE[wants] * (c.rel >= 50 ? 1 : c.rel >= 10 ? 1.15 : 1.35);
    return ev('oferta', { give, q: Math.min(q, Math.floor(c.stock[give] || 0)), take: wants, q2: Math.max(1, Math.round(fair)) }, 2);
  }
}

/* ======================= acciones del director con una comunidad ======================= */
BK.commRadio = (cid) => { const c = C(cid); if (!alive(c) || !c.known) return BK.fail('Comunidad no disponible.'); if (!okRoom('comunicaciones')) return BK.fail('Necesitas la sala de Comunicaciones.'); if (c.contact) return BK.fail('Ya están en contacto.'); if (c.rel < -40) return BK.fail(`${c.n} no responde a la radio.`); c.contact = true; c.knowsYou = true; BK.log('story', `Contacto por radio con <b>${c.n}</b>.`); BK.chron('map', `Contacto por radio con ${c.n}.`); BK.changed(); return { ok: true }; };
/* lo que pedirían por algo: devuelve si aceptan y por qué */
BK.tradeQuote = (cid, give, gq, take, tq) => {
  const c = C(cid); if (!alive(c)) return { ok: false, why: 'Comunidad no disponible.' };
  if (!c.contact) return { ok: false, why: 'Primero hay que establecer contacto.' };
  if (c.rel < -30) return { ok: false, why: `${c.n} no quiere comerciar contigo.` };
  if (give === take) return { ok: false, why: 'Elige recursos distintos.' };
  if (!(gq > 0) || !(tq > 0)) return { ok: false, why: 'Indica cantidades.' };
  if (youHave(give) < gq) return { ok: false, why: `No tienes ${gq} ${RES_N[give]}.` };
  const keep = c.pop * ({ food: 2, med: 0.3, mat: 1, ammo: 1, combustible: 0.1 })[take];
  if ((c.stock[take] || 0) - tq < keep) return { ok: false, why: `${c.n} no puede desprenderse de tanto (tiene ${BK.commStockTxt(c, take).toLowerCase()}).` };
  const wantsIt = needOf(c).includes(give) ? 1.3 : surplus(c).includes(give) ? 0.7 : 1;
  const margin = c.pact === 'alianza' ? 0.95 : c.rel >= 30 ? 1.05 : c.rel >= 0 ? 1.2 : 1.45;
  const v1 = gq * BK.TRADE_VALUE[give] * wantsIt * (1 + (BK.mod ? BK.mod('trade') : 0)), v2 = tq * BK.TRADE_VALUE[take] * margin;
  return v1 >= v2 ? { ok: true, why: `${c.n} acepta.` } : { ok: false, why: `Piden más: les falta un ${Math.round((1 - v1 / v2) * 100)} % de valor.` };
};
BK.commTrade = (cid, give, gq, take, tq) => {
  const q = BK.tradeQuote(cid, give, gq, take, tq); if (!q.ok) return BK.fail(q.why);
  const c = C(cid), h = Math.max(1, Math.round(travelH(locP(c.home)) * (c.flags.boats ? 0.6 : 1)));
  youAdd(give, -gq); c.stock[give] = (c.stock[give] || 0) + gq; c.stock[take] -= tq; c.rel = clamp(c.rel + 2, -100, 100);
  W().deliveries.push({ t: S().time + h * 60, res: take, q: tq, cid });
  BK.log('good', `Trato con <b>${c.n}</b>: entregas ${gq} ${RES_N[give]}; su caravana traerá ${tq} ${RES_N[take]} en ${h} h.`);
  BK.changed(); return { ok: true, h };
};
BK.commGift = (cid, res, q) => {
  const c = C(cid); if (!alive(c) || !c.contact) return BK.fail('Primero hay que establecer contacto.');
  if (youHave(res) < q || !(q > 0)) return BK.fail('No tienes suficiente.');
  youAdd(res, -q); c.stock[res] = (c.stock[res] || 0) + q;
  const gain = clamp((q * BK.TRADE_VALUE[res]) / Math.max(4, c.pop * 0.6) * (needOf(c).includes(res) ? 1.6 : 1), 1, 15);
  c.rel = clamp(c.rel + gain, -100, 100);
  BK.log('good', `Regalas ${q} ${RES_N[res]} a <b>${c.n}</b> (+${Math.round(gain)}).`); BK.changed(); return { ok: true, gain };
};
BK.commAskHelp = (cid) => {
  const c = C(cid), t = S().time; if (!alive(c) || !c.contact) return BK.fail('Primero hay que establecer contacto.');
  if (c.helpT > t) return BK.fail(`Ya les pediste ayuda hace poco. Podrás volver a pedir en ${Math.ceil((c.helpT - t) / 60)} h.`);
  if (c.rel < 25) return BK.fail(`${c.n} no te ayudará sin una relación de 25 o más.`);
  c.helpT = t + 2 * DAY;
  const k = (S().res.food < S().people.length * 3 ? 'food' : S().res.med < 3 ? 'med' : 'food'), give = surplus(c).includes(k) ? (k === 'med' ? 5 : 25) : 0;
  if (!give || Math.random() > c.tr.help + (c.pact === 'alianza' ? 0.3 : 0)) { c.rel = clamp(c.rel - 3, -100, 100); BK.log('conflict', `<b>${c.n}</b> no puede o no quiere ayudar ahora.`); BK.changed(); return { ok: true, got: 0 }; }
  c.stock[k] -= give; c.rel = clamp(c.rel - 8, -100, 100);
  W().deliveries.push({ t: t + travelH(locP(c.home)) * 60, res: k, q: give, cid, gift: true });
  BK.log('good', `<b>${c.n}</b> enviará ${give} ${RES_N[k]}.`); BK.changed(); return { ok: true, got: give, res: k };
};
BK.commPact = (cid, kind) => {
  const c = C(cid); if (!alive(c) || !c.contact) return BK.fail('Primero hay que establecer contacto.');
  if (kind === 'romper') { const was = c.pact; c.pact = null; c.rel = clamp(c.rel - 20, -100, 100); BK.log('conflict', `Rompes el ${was === 'alianza' ? 'pacto de alianza' : 'pacto'} con <b>${c.n}</b>.`); BK.chron('map', `Se rompe el pacto con ${c.n}.`); BK.changed(); return { ok: true }; }
  if (kind === 'paz') { if (c.rel < 15) return BK.fail('Necesitas una relación de 15 o más.'); c.pact = 'paz'; }
  if (kind === 'alianza') { if (c.pact !== 'paz' && c.pact !== 'alianza') return BK.fail('Antes hace falta un pacto de no agresión.'); if (c.rel < 50) return BK.fail('Necesitas una relación de 50 o más.'); c.pact = 'alianza';
    for (const o of BK.comms()) if (alive(o) && o.id !== c.id && (o.rels[c.id] || 0) < -30 && o.known) { o.rel = clamp(o.rel - 15, -100, 100); BK.log('conflict', `<b>${o.n}</b>, enemigos de ${c.n}, se fían menos de ti.`); } }
  BK.log('good', `${kind === 'alianza' ? 'Alianza' : 'Pacto de no agresión'} con <b>${c.n}</b>.`); BK.chron('map', `${kind === 'alianza' ? 'Alianza' : 'Pacto de no agresión'} con ${c.n}.`);
  BK.emit('pact', c); BK.changed(); return { ok: true };
};
BK.repairVehicle = () => {
  const v = W().vehicle; if (!v) return BK.fail('No tienes vehículo.');
  if (!okRoom('taller')) return BK.fail('Necesitas un Taller.');
  if (v.cond >= 100) return BK.fail('Está en perfecto estado.');
  if (S().res.mat < 25) return BK.fail('Hacen falta 25 materiales.');
  S().res.mat -= 25; v.cond = Math.min(100, v.cond + 40); BK.log('good', `Reparan la camioneta (estado ${Math.round(v.cond)} %).`); BK.changed(); return { ok: true };
};

/* ======================= asaltos de otras comunidades al refugio ======================= */
function humanRaid(c) {
  const s = S(), str = strOf(c) * rnd(0.8, 1.2), def = yourDef() * rnd(0.85, 1.15), res = { cid: c.id, n: c.n, str: Math.round(str), def: Math.round(def), stolen: [], hurt: [] };
  if (str > def) {
    for (const k of ['food', 'ammo', 'med', 'mat']) { const v = Math.floor((s.res[k] || 0) * 0.25); if (v > 0) { s.res[k] -= v; c.stock[k] = (c.stock[k] || 0) + v; res.stolen.push(`${v} ${RES_N[k]}`); } }
    const pool = s.people.filter((p) => !p.away && !BK.isChild(p.id)); if (pool.length) { const p = pick(pool); p.needs.salud = clamp(p.needs.salud - 30 - Math.random() * 20, 0, 100); res.hurt.push(p.id); BK.psychNote(p.id, `Herido en el asalto de ${c.n}.`); if (p.needs.salud <= 0) BK.die(p.id, `en el asalto de ${c.n}`, { kind: 'ataque' }); }
    s._moraleHit = (s._moraleHit || 0) - 10;
    BK.chron('attack', `${c.n} asalta el refugio y se lleva provisiones (${res.str} contra ${res.def}).`);
  } else {
    c.pop = Math.max(0, c.pop - 2); c.rel = clamp(c.rel - 5, -100, 100);
    BK.chron('attack', `El refugio rechaza el asalto de ${c.n} (${res.str} contra ${res.def}).`);
  }
  res.win = str <= def;
  news(`${c.n} ${res.win ? 'fracasa al asaltar' : 'asalta'} el refugio.`, { cid: c.id, force: true });
  BK.emit('human-raid', res); BK.changed();
  if (c.pop < 3) disperse(c, 'tras su asalto fallido');
}

/* ======================= el mundo vive por su cuenta (cada día) ======================= */
function disperse(c, why) {
  if (c.gone) return;
  c.gone = S().time; c.pact = null; c.state = 'Dispersada';
  const near = BK.comms().filter((o) => alive(o) && o.id !== c.id && (o.rels[c.id] || 0) >= 0).sort((a, b) => dist(locP(a.home)) - dist(locP(b.home)))[0];
  if (near && c.pop > 0) { near.pop += c.pop; news(`${c.n} se dispersa ${why}. Sus supervivientes se unen a ${near.n}.`, { cid: c.id, region: regionOfC(c) }); }
  else news(`${c.n} se dispersa ${why}. Nadie sabe qué fue de ellos.`, { cid: c.id, region: regionOfC(c) });
  c.pop = 0;
  if (c.known) BK.chron('map', `${c.n} ya no existe (${why}).`);
}
const SPAWN_AT = () => Object.keys(BK.LOCATIONS).filter((id) => ['pueblo', 'supermercado', 'estacion', 'fabrica', 'carretera', 'abandonada'].includes(L(id).type) && !BK.comms().some((c) => alive(c) && c.home === id) && BK.MAP_PLACES[id]);
function spawnShelter() {
  const at = SPAWN_AT(); if (!at.length) return;
  const home = pick(at), id = 'ind_' + Math.floor(S().time) + '_' + home, pop = Math.round(rnd(5, 13));
  const def = { n: `Supervivientes de ${locName(home)}`, home, kind: 'refugio', d: `Un grupo pequeño que se hizo fuerte en ${locName(home)}.`, wants: 'Sobrevivir; comercian lo que pueden.',
    pop, stock: { food: pop * rnd(2, 5), med: rnd(0, 3), mat: pop * 3, ammo: pop * rnd(0.5, 2) }, prod: { food: pop * rnd(0.3, 0.55), mat: 1 }, tr: { agr: Math.random() * 0.7, trade: 0.3 + Math.random() * 0.6, help: Math.random() * 0.6 }, rel: Math.round(rnd(-5, 15)) };
  W().cs[id] = mkComm(id, def);
  commExps(id);
  news(`Un grupo de supervivientes se instala en ${locName(home)}.`, { region: L(home).region });
  if (W().places[home]) setKnown(W().cs[id], 'se instalaron en un lugar conocido');
}
function daily() {
  const w = W(), t = S().time;
  // regiones: las hordas migran a regiones vecinas y se disipan; tormentas; emisiones de radio
  const next = {};
  for (const id of Object.keys(BK.REGIONS)) { const r = reg(id); next[id] = r.press * 0.75; }
  for (const id of Object.keys(BK.REGIONS)) { const r = reg(id); if (r.press > 20) for (const nb of R(id).nb) next[nb] += r.press * 0.12; }
  for (const id of Object.keys(BK.REGIONS)) reg(id).press = clamp(next[id], 0, 100);
  if (Math.random() < 0.14) { const id = pick(Object.keys(BK.REGIONS)); reg(id).press = clamp(reg(id).press + rnd(45, 70), 0, 100); news(`Una horda migratoria cruza ${R(id).n}.`, { region: id, force: id === 'bajo' || id === 'talami' }); if (id === 'bajo') BK.S.story.world.threat += 0.6; }
  if (Math.random() < 0.12) { const id = Math.random() < 0.4 ? 'arnes' : pick(Object.keys(BK.REGIONS)); reg(id).storm = t + rnd(0.8, 2) * DAY; news(`Tormenta en ${R(id).n}: los caminos se vuelven lentos.`, { region: id, force: true }); }
  if (Math.random() < 0.15 + (okRoom('comunicaciones') ? 0.2 : 0) + (BK.mod ? BK.mod('radio') : 0)) {
    const hid = Object.keys(BK.LOCATIONS).filter((id) => !w.places[id] && BK.MAP_PLACES[id] && L(id).type !== 'especial');
    if (hid.length) { const id = pick(hid); reveal(id, 'por la radio'); news(`Una emisión de radio menciona ${locName(id)} (${R(L(id).region).n}).`, { force: true }); }
  }
  // comunidades: comen, producen, crecen o pasan hambre, se relacionan entre ellas
  const live = BK.comms().filter(alive);
  for (const c of live) {
    const r = reg(regionOfC(c)), k = c.pop / Math.max(1, c.base);
    for (const [res, v] of Object.entries(c.prod)) c.stock[res] = (c.stock[res] || 0) + v * Math.min(1.5, k) * (r.press >= 50 ? 0.5 : 1);
    c.stock.food = (c.stock.food || 0) - c.pop * 0.45;
    if (r.press >= 50 && Math.random() < 0.4) { const l = Math.max(1, Math.round(c.pop * 0.08)); c.pop -= l; news(`La horda golpea a ${c.n}: pierden ${l} ${l === 1 ? 'persona' : 'personas'}.`, { cid: c.id, region: regionOfC(c) }); }
    if (c.stock.food < 0) { c.stock.food = 0; c.hunger++; c.pop -= Math.max(1, Math.round(c.pop * 0.06)); c.state = 'Pasan hambre'; if (c.hunger === 2) news(`${c.n} pasa hambre.`, { cid: c.id, region: regionOfC(c) }); }
    else { c.hunger = 0; if (c.stock.food > c.pop * 6 && Math.random() < 0.3) { c.pop += 1; c.state = 'Creciendo'; } else c.state = 'Estable'; }
    if (c.pop < 3) disperse(c, c.hunger ? 'por el hambre' : 'tras perder a casi todos');
  }
  for (const c of BK.comms().filter(alive)) {
    // comercio entre comunidades
    for (const o of BK.comms().filter(alive)) if (o.id < c.id && c.tr.trade > 0.4 && o.tr.trade > 0.4 && (c.rels[o.id] || 0) >= 0 && Math.random() < 0.15) {
      const a = surplus(c).find((k) => needOf(o).includes(k)), b = surplus(o).find((k) => needOf(c).includes(k));
      if (a || b) { const q = 10; if (a) { c.stock[a] -= q; o.stock[a] = (o.stock[a] || 0) + q; } if (b) { o.stock[b] -= q; c.stock[b] = (c.stock[b] || 0) + q; } c.rels[o.id] = (c.rels[o.id] || 0) + 4; o.rels[c.id] = (o.rels[c.id] || 0) + 4; if (Math.random() < 0.4) news(`${c.n} y ${o.n} comercian.`, { cid: c.id }); }
    }
    // la Brigada «limpia» zonas y choca con el culto
    if (c.flags.cleans && Math.random() < 0.25) { const id = pick(Object.keys(BK.REGIONS)); reg(id).press = Math.max(0, reg(id).press - 30); news(`${c.n} barre ${R(id).n}.`, { cid: c.id, region: id }); const cult = BK.comms().find((o) => alive(o) && o.flags.cult && regionOfC(o) === id); if (cult && Math.random() < 0.35) { cult.pop = Math.max(0, cult.pop - 3); cult.rels[c.id] = (cult.rels[c.id] || 0) - 30; news(`${c.n} ataca a ${cult.n} durante la limpieza.`, { cid: cult.id, region: id }); if (cult.pop < 3) disperse(cult, `tras el ataque de ${c.n}`); } }
    // comunidades agresivas y hambrientas atacan a vecinos más débiles (o al refugio)
    if (c.tr.agr > 0.55 && (c.hunger || Math.random() < 0.06)) {
      const vict = BK.comms().filter((o) => alive(o) && o.id !== c.id && strOf(o) < strOf(c) && (c.rels[o.id] || 0) < 20).sort((a, b) => strOf(a) - strOf(b))[0];
      const youTarget = BK.day() >= (BK.D ? BK.D('grace') : 1) && c.knowsYou && c.pact !== 'paz' && c.pact !== 'alianza' && !(w.trib[c.id] > t) && yourDef() < strOf(c) && Math.random() < 0.35 * (BK.D ? BK.D('hostile') : 1);
      if (youTarget) w.retal.push({ cid: c.id, t: t + rnd(0.3, 1.5) * DAY });
      else if (vict) {
        const win = strOf(c) * Math.random() > strOf(vict) * Math.random();
        if (win) { for (const k of ['food', 'ammo', 'med']) { const v = Math.floor((vict.stock[k] || 0) * 0.3); vict.stock[k] -= v; c.stock[k] = (c.stock[k] || 0) + v; } vict.pop -= Math.max(1, Math.round(vict.pop * 0.12)); }
        else c.pop -= Math.max(1, Math.round(c.pop * 0.08));
        c.rels[vict.id] = (c.rels[vict.id] || 0) - 30; vict.rels[c.id] = (vict.rels[c.id] || 0) - 40;
        news(`${c.n} ataca a ${vict.n}${win ? ' y se lleva sus provisiones' : ', pero es rechazada'}.`, { cid: vict.known ? vict.id : c.id, region: regionOfC(vict) });
        if (vict.pop < 3) disperse(vict, `tras el ataque de ${c.n}`);
        if (vict.pact === 'alianza' && vict.known) { BK.log('conflict', `Tu aliado <b>${vict.n}</b> fue atacado por ${c.n}.`); c.rel = clamp(c.rel - 5, -100, 100); }
      }
    }
  }
  // aparecen grupos nuevos
  if (Math.random() < 0.1 && BK.comms().filter((c) => alive(c) && c.kind === 'refugio').length < 4) spawnShelter();
  for (const c of BK.comms()) commEvents(c);
}
/* entregas de caravanas y represalias (se comprueba cada 10 minutos de juego) */
let acc = 0, encAcc = 0;
BK.on('step', (dt) => {
  if (!S() || !S().story || !W().cs) return;
  encAcc += dt; if (encAcc >= 10) { encAcc = 0; checkEncounters(); }
  acc += dt; if (acc < 10) return; acc = 0;
  const w = W(), t = S().time;
  for (const d of [...w.deliveries]) if (t >= d.t) {
    w.deliveries = w.deliveries.filter((x) => x !== d); youAdd(d.res, d.q);
    const c = C(d.cid); BK.log('good', `Llega la caravana de <b>${c ? c.n : 'otra comunidad'}</b>: ${d.q} ${RES_N[d.res]}.`); BK.changed();
  }
  if (night()) for (const r of [...w.retal]) if (t >= r.t) { w.retal = w.retal.filter((x) => x !== r); const c = C(r.cid); if (alive(c) && c.pact !== 'paz' && c.pact !== 'alianza') humanRaid(c); }
});
BK.on('new-day', () => { if (S() && S().story && W().cs) daily(); });

/* ======================= estado inicial y partidas guardadas ======================= */
function initWorld() {
  const w = W();
  w.regions = w.regions || {}; w.locs = w.locs || {}; w.cs = w.cs || {}; w.news = w.news || []; w.deliveries = w.deliveries || []; w.retal = w.retal || []; w.trib = w.trib || {}; w.pend = w.pend || {};
  if (w.vehicle === undefined) w.vehicle = null;
  for (const id of Object.keys(BK.REGIONS)) reg(id);
  for (const [id, def] of Object.entries(BK.COMMUNITY_DEFS)) if (!w.cs[id]) w.cs[id] = mkComm(id, def);
  for (const c of Object.values(w.cs)) { commExps(c.id); if (c.known) w.communities[c.id] = w.communities[c.id] || { n: c.n, t: S().time }; }
  // comunidades que la campaña ya había descubierto (efecto community)
  for (const id of Object.keys(w.communities)) if (w.cs[id] && !w.cs[id].known) setKnown(w.cs[id]);
  // acontecimientos pendientes: se vuelven a definir
  for (const eid of [...BK.S.story.events.queue]) if (eid.startsWith('mundo:') && !BK.STORY_EVENTS[eid]) { if (!defineEvent(eid)) dropEvent(eid); }
  for (const eid of Object.keys(w.pend)) if (!BK.S.story.events.queue.includes(eid)) delete w.pend[eid];
}
BK.on('new-game', initWorld);
BK.on('load', initWorld);
})();
