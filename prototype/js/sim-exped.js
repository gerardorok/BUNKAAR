/* BUNKAAR · Expediciones completas (v0.11): equipamiento y transporte por tren y mar.
   El equipamiento sale del inventario al enviar la expedición y vuelve con el equipo (puede perderse si fracasa).
   La draisina y la lancha se consiguen en su lugar, gastan combustible, se desgastan y se reparan en el taller. */
(function () {
'use strict';
const S = () => BK.S;
const W = () => BK.S.story.world;
const G = () => BK.GEAR;
const P = Object.fromEntries(BK.PEOPLE.map((p) => [p.id, p]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const nm = (id) => (P[id] ? P[id].name : id);
const okRoom = (t) => S().rooms.some((r) => r.type === t && r.state === 'ok');
const gearOf = (o) => (o && o.gear) || [];
const destOf = (m) => m.loc || m.place || null;

/* ======================= equipamiento ======================= */
BK.gearCount = (g) => S().items['g_' + g] || 0;
BK.gearList = () => Object.keys(G()).filter((g) => BK.gearCount(g) > 0);
/* efectos sumados del equipamiento elegido */
function gearFx(list) {
  const fx = { odds: 0, infRisk: 0, lootAll: 0, loot: {}, death: 0, stir: 0, explore: 0 };
  for (const g of list) {
    const d = G()[g]; if (!d) continue;
    fx.odds += d.odds || 0; fx.infRisk += d.infRisk || 0; fx.lootAll += d.lootAll || 0; fx.death += d.death || 0; fx.stir += d.stir || 0; fx.explore += d.explore || 0;
    for (const [k, v] of Object.entries(d.loot || {})) fx.loot[k] = (fx.loot[k] || 0) + v;
  }
  return fx;
}
BK.gearFx = gearFx;
BK.expRiskMul = (a) => 1 - Math.min(0.8, gearFx(gearOf(a && a.opt)).infRisk);
BK.expDeathMul = (a) => 1 - Math.min(0.8, gearFx(gearOf(a && a.opt)).death);
BK.expExploreBonus = (a) => gearFx(gearOf(a && a.opt)).explore;

/* ======================= flota: draisina y lancha ======================= */
const F = () => (W().fleet || (W().fleet = { rail: null, sea: null }));
BK.fleet = F;
const fuelNeed = (h) => Math.max(1, Math.ceil(h * 0.6 / 3));
const regOf = (id) => (BK.LOCATIONS[id] ? BK.LOCATIONS[id].region : null);
function fleetFor(m) {
  const out = [], d = destOf(m), f = F();
  if (!d || m.dyn === 'explore') return out;
  if (f.rail && BK.RAIL_LINE.includes(d)) {
    const k = BK.FLEET.rail, fu = Math.max(1, Math.ceil(fuelNeed(m.hours) * k.fuel)), r = regOf(d), st = r && BK.regionState ? BK.regionState(r) : null;
    out.push({ k: 'rail', n: 'Ir en draisina', d: `Por la línea férrea: mucho más rápido, silencioso y con más carga. Gasta ${fu} de combustible (estado ${Math.round(f.rail.cond)} %).`,
      why: f.rail.cond <= 0 ? 'La draisina está averiada: repárala en el taller' : (S().items.combustible || 0) < fu ? `Necesitas ${fu} de combustible` : st && st.press >= 50 ? 'Una horda bloquea las vías en esa región' : null });
  }
  if (f.sea && BK.COAST.includes(d)) {
    const k = BK.FLEET.sea, fu = Math.max(1, Math.ceil(fuelNeed(m.hours) * k.fuel)), r = regOf(d), st = r && BK.regionState ? BK.regionState(r) : null;
    out.push({ k: 'sea', n: 'Ir en lancha', d: `Por la costa: evita los caminos. Gasta ${fu} de combustible (estado ${Math.round(f.sea.cond)} %).`,
      why: f.sea.cond <= 0 ? 'La lancha está averiada: repárala en el taller' : (S().items.combustible || 0) < fu ? `Necesitas ${fu} de combustible` : st && st.storm ? 'Mar picado: hay tormenta en la costa' : null });
  }
  return out;
}
const baseTransport = BK.transportFor;
BK.transportFor = (m) => [...baseTransport(m), ...fleetFor(m)];
const baseHours = BK.expHours;
BK.expHours = (m, opt = {}) => { let h = baseHours(m, opt); if (opt.rail) h *= BK.FLEET.rail.hours; if (opt.sea) h *= BK.FLEET.sea.hours; return Math.max(1, Math.round(h)); };
const baseCheck = BK.expOptCheck;
BK.expOptCheck = (m, opt = {}) => {
  const n = ['veh', 'boat', 'rail', 'sea'].filter((k) => opt[k]).length; if (n > 1) return 'Elige un solo transporte';
  for (const t of BK.transportFor(m)) if (opt[t.k] && t.why) return t.why;
  for (const k of ['rail', 'sea']) if (opt[k] && !fleetFor(m).some((t) => t.k === k)) return 'Transporte no disponible';
  for (const g of gearOf(opt)) if (BK.gearCount(g) < 1) return `No tienes ${G()[g].n.toLowerCase()}`;
  return baseCheck({ ...m }, { ...opt, rail: false, sea: false });
};
const baseOdds = BK.worldOdds;
BK.worldOdds = (m, team, sup, ap, opt = {}) => {
  const o = baseOdds(m, team, sup, ap, opt);
  for (const k of ['rail', 'sea']) if (opt[k]) { o.mod += BK.FLEET[k].odds; o.notes.push(`${BK.FLEET[k].short}: viaje más seguro (+${BK.FLEET[k].odds} %).`); }
  const list = gearOf(opt);
  if (list.length) {
    let add = 0;
    for (const g of list) { const d = G()[g]; if (g === 'fuego' && (sup.ammo || 0) < d.ammo) { o.notes.push(`Armas de fuego sin munición suficiente (${d.ammo}): no suman.`); continue; } add += d.odds || 0; }
    if (add) { o.mod += add; o.notes.push(`Equipamiento (+${add} %): ${list.map((g) => G()[g].n.toLowerCase()).join(', ')}.`); }
    const fx = gearFx(list);
    if (fx.infRisk) o.notes.push(`Ropa de protección: −${Math.round(fx.infRisk * 100)} % de riesgo de contagio.`);
    if (fx.stir) o.notes.push('Los disparos agitarán la zona.');
  }
  return o;
};
const baseRew = BK.expRew;
BK.expRew = (m, a) => {
  const r = baseRew(m, a), opt = (a && a.opt) || {}, fx = gearFx(gearOf(opt));
  const cargo = opt.rail ? BK.FLEET.rail.cargo : opt.sea ? BK.FLEET.sea.cargo : 1;
  if (cargo === 1 && !fx.lootAll && !Object.keys(fx.loot).length) return r;
  const out = {};
  for (const [k, v] of Object.entries(r)) out[k] = k === 'items' ? v : Math.round(v * cargo * (1 + fx.lootAll + (fx.loot[k] || 0)));
  return out;
};

/* ======================= salida y regreso ======================= */
const baseSend = BK.sendExpedition;
BK.sendExpedition = (id, team, sup, ap, opt = {}) => {
  const list = gearOf(opt);
  for (const g of list) if (BK.gearCount(g) < 1) return BK.fail(`No tienes ${G()[g].n.toLowerCase()}.`);
  const r = baseSend(id, team, sup, ap, opt);
  if (r.ok) {
    for (const g of list) S().items['g_' + g] -= 1; // viaja con el equipo
    const a = S().expeditions.active[S().expeditions.active.length - 1], m = BK.EXPEDITIONS.find((x) => x.id === id);
    for (const k of ['rail', 'sea']) if (opt[k]) { const fu = Math.max(1, Math.ceil(fuelNeed(m.hours) * BK.FLEET[k].fuel)); S().items.combustible -= fu; F()[k].trips = (F()[k].trips || 0) + 1; }
    const stir = gearFx(list).stir + (opt.rail ? BK.FLEET.rail.stir : 0);
    if (stir) { const z = S().zones || (S().zones = {}); const zk = m.place || m.zone; if (zk) z[zk] = (z[zk] || 0) + stir; }
    if (a) a.gear = list.slice();
  }
  return r;
};
BK.on('expedition-result', (r) => {
  const { m, out, a } = r; if (!a) return;
  const lines = [], f = out === 'ok' ? 1 : out === 'partial' ? 0.5 : 0, s = S();
  // el equipamiento vuelve (o se pierde)
  const lost = [];
  for (const g of a.gear || []) {
    const back = r.dead.length >= a.team.length ? false : Math.random() > (out === 'fail' ? 0.4 : out === 'partial' ? 0.1 : 0.02);
    if (back) s.items['g_' + g] = (s.items['g_' + g] || 0) + 1; else lost.push(G()[g].n.toLowerCase());
  }
  if (lost.length) lines.push(`Se perdió: ${lost.join(', ')}.`);
  // desgaste de la flota
  for (const k of ['rail', 'sea']) if (a.opt && a.opt[k] && F()[k]) { const v = F()[k]; v.cond = clamp(v.cond - (rnd(4, 10) + (out === 'fail' ? 8 : 0)) * (1 - (BK.mod ? BK.mod('vehWear') : 0)), 0, 100); if (v.cond <= 0) lines.push(`La ${BK.FLEET[k].short.toLowerCase()} volvió averiada.`); }
  // equipamiento encontrado
  const L = m.loc && BK.LOCATIONS[m.loc];
  if (L && f > 0 && BK.GEAR_FINDS[L.type] && Math.random() < 0.35 * f) { const g = BK.GEAR_FINDS[L.type][Math.floor(Math.random() * BK.GEAR_FINDS[L.type].length)]; s.items['g_' + g] = (s.items['g_' + g] || 0) + 1; lines.push(`Encuentran equipamiento: ${G()[g].n.toLowerCase()}.`); }
  // draisina y lancha
  for (const [k, d] of Object.entries(BK.FLEET)) {
    if (F()[k] || m.loc !== d.where || f <= 0) continue;
    const who = a.team.find((id) => P[id] && P[id].skills[d.skill[0]] >= d.skill[1]);
    const needOk = Object.entries(d.need.items || {}).every(([i, q]) => (s.items[i] || 0) >= q);
    if (!who) { lines.push(`${d.n}: podría ponerse en marcha, pero nadie del equipo sabe hacerlo (${d.skill[0] === 'ingenieria' ? 'Ingeniería' : d.skill[0]} ${d.skill[1]}).`); continue; }
    if (!needOk) { lines.push(`${d.n}: ${nm(who)} sabe repararla, pero hace falta ${Object.entries(d.need.items).map(([i, q]) => `${q} ${BK.ITEMS[i].n.toLowerCase()}`).join(' y ')} en el refugio.`); continue; }
    for (const [i, q] of Object.entries(d.need.items || {})) s.items[i] -= q;
    F()[k] = { cond: 60, trips: 0 };
    lines.push(`${nm(who)} pone en marcha una ${d.n.toLowerCase()}.`);
    BK.chron('map', `El refugio consigue una ${d.n.toLowerCase()}.`);
  }
  if (lines.length) { r.worldLines = [...(r.worldLines || []), ...lines]; BK.log('story', lines.join(' ')); }
});
BK.repairFleet = (k) => {
  const v = F()[k]; if (!v) return BK.fail('No la tienes.');
  if (!okRoom('taller')) return BK.fail('Necesitas un Taller.');
  if (v.cond >= 100) return BK.fail('Está en perfecto estado.');
  if (S().res.mat < 25) return BK.fail('Hacen falta 25 materiales.');
  S().res.mat -= 25; v.cond = Math.min(100, v.cond + 40); BK.log('good', `Reparan la ${BK.FLEET[k].short.toLowerCase()} (estado ${Math.round(v.cond)} %).`); BK.changed(); return { ok: true };
};

/* equipamiento inicial de una partida nueva: lo que llevaban encima los fundadores */
BK.on('new-game', () => { S().items.g_cuerpo = 1; S().items.g_linternas = 1; });
BK.on('load', () => { if (S().story && S().story.world) F(); });
})();
