import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/motor/index.js';
import { B } from '../src/datos/balance.js';
import { PROVINCE_LIST, PROVINCES, SEA_LINKS, KEYS } from '../src/datos/provincias.js';
import { COUNTRY_LIST, COUNTRY_IDS, COUNTRIES } from '../src/datos/paises.js';
import { MAP, LAND_LINKS } from '../src/datos/mapa.js';

const game = (cfg = {}) => M.newGame({ humans: ['COL'], ...cfg });
const troops = (s, pid, n) => { s.provinces[pid].troops = n; };
const turn = (s, orders = {}) => M.resolveTurn(s, orders).state;
/* Deja una guerra declarada sin combates */
const atWar = (a = 'COL', b = 'VEN') => { const s = game({ humans: [a] }); s.turn = 3; M.declareWar(s, a, b); s.calls = []; return s; };

test('datos: 24 países, provincias completas y geometría coherente', () => {
  assert.equal(COUNTRY_LIST.length, 24);
  assert.equal(new Set(COUNTRY_LIST.map(c => c.color)).size, 24);
  for (const c of COUNTRY_IDS) {
    assert.ok(M.HOME[c].length >= 3, c + ' tiene pocas provincias');
    assert.ok(M.CAPITAL[c], c + ' no tiene capital');
    for (const x of [...COUNTRIES[c].rivals, ...COUNTRIES[c].friends]) assert.ok(COUNTRIES[x], `${c} menciona a ${x}`);
  }
  for (const p of PROVINCE_LIST) {
    assert.ok(MAP.prov[p.id]?.length, 'sin geometría: ' + p.id);
    assert.ok(MAP.geo[p.id].km2 > 0);
    assert.ok(B.terrain[p.terrain], 'terreno desconocido: ' + p.id);
    assert.ok(M.NEIGHBORS[p.id].length, 'aislada: ' + p.id);
    for (const ring of MAP.prov[p.id]) for (const a of ring) assert.ok(MAP.sides[a < 0 ? ~a : a].includes(p.id));
  }
  for (const k in KEYS) assert.ok(PROVINCES[k]);
  for (const [a, b] of [...LAND_LINKS, ...SEA_LINKS]) { assert.ok(M.link(a, b)); assert.ok(M.link(b, a)); }
});
test('Bolivia y Paraguay no tienen rutas marítimas', () => {
  for (const c of ['BOL', 'PRY']) for (const p of M.HOME[c]) assert.ok(!M.NEIGHBORS[p].some(n => n.sea));
});

test('sin azar ni reloj en el motor y la IA', () => {
  for (const dir of ['motor', 'ia', 'partida']) for (const f of fs.readdirSync(new URL(`../src/${dir}/`, import.meta.url)))
    assert.doesNotMatch(fs.readFileSync(new URL(`../src/${dir}/${f}`, import.meta.url), 'utf8'), /Math\.random|Date\.now|new Date|performance\.now|document\.|window\./, `${dir}/${f}`);
});
test('resolver no modifica el estado recibido y da siempre lo mismo', () => {
  const s = game(), before = M.stateHash(s);
  const o = { COL: [{ t: 'invertir', area: 'eco' }, { t: 'reclutar', prov: 'col-bogota', n: 2 }] };
  const a = turn(s, o), b = turn(JSON.parse(JSON.stringify(s)), o);
  assert.equal(M.stateHash(s), before);
  assert.equal(M.stateHash(a), M.stateHash(b));
  assert.equal(a.turn, 2);
});

test('economía: ingresos, inversión y costes cuadran', () => {
  const s = game(); s.countries.COL.money = 60;
  const r = M.economyReport(s, 'COL'), k = M.investCost(s, 'COL', 'eco');
  const n = turn(s, { COL: [{ t: 'invertir', area: 'eco' }] });
  assert.equal(n.countries.COL.dev.eco, s.countries.COL.dev.eco + 1);
  const r2 = M.economyReport({ ...n, turn: 1 }, 'COL');
  assert.ok(r2.gross > r.gross);
  assert.equal(n.countries.COL.money, M.round1(s.countries.COL.money - k.money + r2.net));
});
test('economía: sin dinero las tropas desertan y nunca hay saldo negativo', () => {
  const s = game(); s.countries.COL.money = 0; troops(s, 'col-bogota', 200);
  const { state: n, events } = M.resolveTurn(s, {});
  assert.equal(n.countries.COL.money, 0);
  assert.ok(M.armyOf(n, 'COL') < M.armyOf(s, 'COL'));
  assert.ok(events.some(e => e.kind === 'desercion'));
});

test('órdenes: el motor rechaza lo imposible', () => {
  const s = game(), bad = (o, list) => assert.ok(M.checkOrder(s, 'COL', o, list), JSON.stringify(o));
  bad({ t: 'reclutar', prov: 'ven-zulia', n: 1 });
  bad({ t: 'reclutar', prov: 'col-bogota', n: 9999 });
  bad({ t: 'reclutar', prov: 'col-bogota', n: -3 });
  bad({ t: 'reclutar', prov: 'col-bogota', n: 1.5 });
  bad({ t: 'atacar', from: 'col-guajira', to: 'ven-zulia', n: 1 });                    // sin guerra
  bad({ t: 'atacar', from: 'col-guajira', to: 'arg-bsas', n: 1 }, [{ t: 'guerra', target: 'ARG' }]);   // no es vecina
  bad({ t: 'mover', from: 'col-guajira', to: 'ven-zulia', n: 1 });
  bad({ t: 'mover', from: 'col-guajira', to: 'col-bogota', n: 999 });
  bad({ t: 'invertir', area: 'magia' });
  bad({ t: 'invertir', area: 'eco' }, [{ t: 'invertir', area: 'eco' }]);
  bad({ t: 'anexionar', prov: 'ven-zulia' });
  bad({ t: 'romper', target: 'VEN', kind: 'alianza' });
  bad({ t: 'guerra', target: 'COL' });
  bad({ t: 'bomba' });
  assert.equal(M.checkOrder(s, 'COL', { t: 'atacar', from: 'col-guajira', to: 'ven-zulia', n: 1 }, [{ t: 'guerra', target: 'VEN' }]), null);
});
test('órdenes: el presupuesto se comparte y no se duplican tropas', () => {
  const s = game(); troops(s, 'col-guajira', 5);
  const list = [{ t: 'guerra', target: 'VEN' }, { t: 'atacar', from: 'col-guajira', to: 'ven-zulia', n: 4 }];
  assert.ok(M.checkOrder(s, 'COL', { t: 'mover', from: 'col-guajira', to: 'col-caribe', n: 2 }, list));
  assert.equal(M.sanitize(s, 'COL', [...list, list[1]]).ok.length, 2);
  /* Órdenes manipuladas: se descartan sin romper el turno */
  const r = M.resolveTurn(s, { COL: [{ t: 'reclutar', prov: 'col-bogota', n: 500 }, null && 0, { t: 'x' }].filter(Boolean), MEX: 'basura' });
  assert.equal(r.rejected.COL.length, 2);
});

test('combate: el pronóstico coincide con el resultado si el rival no se mueve', () => {
  const s = atWar(); troops(s, 'col-guajira', 14); troops(s, 'col-santander', 10); troops(s, 'ven-zulia', 6);
  const parts = [{ from: 'col-guajira', n: 14 }, { from: 'col-santander', n: 10 }];
  const f = M.forecast(s, 'COL', 'ven-zulia', parts);
  const { state: n, events } = M.resolveTurn(s, { COL: parts.map(p => ({ t: 'atacar', to: 'ven-zulia', ...p })) });
  const b = events.find(e => e.kind === 'batalla');
  assert.equal(b.win, f.win); assert.equal(b.attackersLeft, f.attackersLeft);
  assert.equal(n.provinces['ven-zulia'].troops, f.attackersLeft);
});
test('combate: concentrar, flanquear, el terreno, la fortificación y la sorpresa cuentan', () => {
  const s = atWar(); troops(s, 'col-guajira', 30); troops(s, 'col-santander', 30); troops(s, 'ven-zulia', 6);
  const one = M.attackPower(s, 'COL', 'ven-zulia', [{ from: 'col-guajira', n: 10 }]).power;
  const two = M.attackPower(s, 'COL', 'ven-zulia', [{ from: 'col-guajira', n: 5 }, { from: 'col-santander', n: 5 }]).power;
  assert.ok(two > one);
  const base = M.defensePower(s, 'ven-zulia').power;
  assert.ok(M.defensePower(s, 'ven-zulia', { surprise: true }).power < base);
  s.provinces['ven-zulia'].fort++; assert.ok(M.defensePower(s, 'ven-zulia').power > base);
  assert.ok(M.outcome(20, 10, 20, 10).attackersLeft > M.outcome(12, 10, 12, 10).attackersLeft);
});
test('combate: los refuerzos llegan antes y pueden salvar la provincia', () => {
  const s = atWar(); troops(s, 'col-guajira', 12); troops(s, 'ven-zulia', 3); troops(s, 'ven-occidente', 20);
  const attack = { COL: [{ t: 'atacar', from: 'col-guajira', to: 'ven-zulia', n: 12 }] };
  assert.equal(M.controller(turn(s, attack), 'ven-zulia'), 'COL');
  assert.equal(M.controller(turn(s, { ...attack, VEN: [{ t: 'mover', from: 'ven-occidente', to: 'ven-zulia', n: 20 }] }), 'ven-zulia'), 'VEN');
});
test('combate: si dos ejércitos se atacan entre sí, avanza solo el más fuerte', () => {
  const s = atWar(); troops(s, 'col-guajira', 20); troops(s, 'ven-zulia', 9);
  const { state: n, events } = M.resolveTurn(s, { COL: [{ t: 'atacar', from: 'col-guajira', to: 'ven-zulia', n: 20 }], VEN: [{ t: 'atacar', from: 'ven-zulia', to: 'col-guajira', n: 9 }] });
  assert.ok(events.some(e => e.kind === 'choque'));
  assert.equal(events.filter(e => e.kind === 'batalla').length, 1);
  assert.equal(M.controller(n, 'col-guajira'), 'COL');
});

test('porcentaje de éxito: sube con la fuerza, baja con los refuerzos del rival y no toca el combate', () => {
  const s = atWar(); troops(s, 'col-guajira', 40); troops(s, 'ven-zulia', 6); troops(s, 'ven-occidente', 8);
  const pct = (n, st = s) => M.odds(st, 'COL', 'ven-zulia', [{ from: 'col-guajira', n }]);
  const list = Array.from({ length: 40 }, (_, i) => pct(i + 1));
  list.forEach((o, i) => { assert.ok(o.odds >= B.odds.min && o.odds <= B.odds.max); if (i) assert.ok(o.odds >= list[i - 1].odds, 'más tropas nunca empeoran'); assert.equal(o.odds > 0.2, o.win, 'por debajo solo quedan los ataques que ya se pierden'); });
  assert.ok(list[0].odds < 0.05 && !list[0].win); assert.ok(list[39].odds > 0.85);
  /* «Falla si lleva need divisiones más»: con una menos se gana y con esas se pierde */
  const o = list.find(x => x.win && x.need <= x.max), k = list.indexOf(o) + 1, fight = extra => { const t = M.clone(s); t.provinces['ven-zulia'].troops += extra; return M.forecast(t, 'COL', 'ven-zulia', [{ from: 'col-guajira', n: k }]).win; };
  assert.equal(fight(o.need - 1), true); assert.equal(fight(o.need), false);
  /* Sin tropas a su alcance no hay reacción posible */
  const alone = M.clone(s); for (const p of M.controlled(alone, 'VEN')) if (p !== 'ven-zulia') alone.provinces[p].troops = 0;
  assert.equal(pct(k, alone).odds, B.odds.max); assert.ok(pct(k, alone).odds > o.odds);
  /* Atacar por sorpresa es más seguro que en plena guerra */
  const calm = M.clone(s); M.rel(calm, 'COL', 'VEN').war = null; assert.ok(pct(k, calm).odds > o.odds);
});

/* ── Los ocho pasos obligatorios del sistema territorial, en el motor ── */
test('territorio: guerra → conquista → ocupación → anexión, con todas sus consecuencias', () => {
  let s = game(); troops(s, 'col-guajira', 24); troops(s, 'ven-zulia', 4);
  const before = { col: M.economyReport(s, 'COL'), ven: M.economyReport(s, 'VEN'), trust: M.rel(s, 'COL', 'VEN').trust, rep: s.countries.COL.reputation, cap: M.capacity(s, 'VEN') };
  assert.equal(M.provinceStatus(s, 'ven-zulia'), 'nacional');
  s = turn(s, { COL: [{ t: 'guerra', target: 'VEN' }, { t: 'atacar', from: 'col-guajira', to: 'ven-zulia', n: 24 }] });
  const p = s.provinces['ven-zulia'];
  assert.equal(p.owner, 'VEN'); assert.equal(p.occupier, 'COL');
  assert.equal(M.controller(s, 'ven-zulia'), 'COL');
  assert.equal(M.provinceStatus(s, 'ven-zulia'), 'disputado');
  assert.deepEqual(p.history.map(h => h.how), ['ocupada']);
  assert.ok(M.rel(s, 'COL', 'VEN').war);
  assert.ok(M.rel(s, 'COL', 'VEN').trust < before.trust);
  assert.ok(s.countries.COL.reputation < before.rep);
  assert.ok(M.economyReport(s, 'VEN').gross < before.ven.gross);
  assert.ok(M.capacity(s, 'VEN') < before.cap);
  assert.ok(M.economyReport(s, 'COL').occupation > 0);
  assert.ok(M.checkOrder(s, 'COL', { t: 'reclutar', prov: 'ven-zulia', n: 1 }), 'no se recluta en territorio ocupado');
  assert.ok(M.annexCheck(s, 'COL', 'ven-zulia'), 'no se anexiona de inmediato');
  for (let i = 0; i < 5 && M.annexCheck(s, 'COL', 'ven-zulia'); i++) { troops(s, 'ven-zulia', 9); s.countries.COL.money = 90; s = turn(s); }
  assert.equal(M.provinceStatus(s, 'ven-zulia'), 'ocupado');
  const income = M.economyReport(s, 'COL').produce;
  s.countries.COL.money = 90;
  s = turn(s, { COL: [{ t: 'anexionar', prov: 'ven-zulia' }] });
  assert.equal(M.provinceStatus(s, 'ven-zulia'), 'anexionado');
  assert.equal(s.provinces['ven-zulia'].owner, 'COL');
  assert.ok(M.economyReport(s, 'COL').produce > income);
  assert.ok(M.territory(s, 'VEN', M.HOME.VEN, M.km2).lostPct > 0);
  assert.ok(M.territory(s, 'COL', M.HOME.COL, M.km2).annexedPct > 0);
});
test('territorio: el país original recupera lo suyo y queda registrado', () => {
  let s = atWar(); Object.assign(s.provinces['ven-zulia'], { owner: 'COL', occupier: null, troops: 1 }); troops(s, 'ven-occidente', 25); M.invalidateHoldings(s);
  s = turn(s, { VEN: [{ t: 'atacar', from: 'ven-occidente', to: 'ven-zulia', n: 25 }] });
  assert.equal(M.legalStatus(s, 'ven-zulia'), 'nacional');
  assert.equal(s.provinces['ven-zulia'].history.at(-1).how, 'recuperada');
});
test('territorio: sin guarnición la provincia ocupada se subleva', () => {
  let s = atWar(); Object.assign(s.provinces['ven-zulia'], { occupier: 'COL', troops: 1, since: 1 }); M.invalidateHoldings(s);
  s = turn(s); assert.equal(M.controller(s, 'ven-zulia'), 'COL');
  s = turn(s); assert.equal(M.controller(s, 'ven-zulia'), 'VEN');
});
test('territorio: perder la capital castiga, pero no elimina al país', () => {
  const s = atWar(), full = M.economyReport(s, 'VEN');
  Object.assign(s.provinces['ven-caracas'], { occupier: 'COL', troops: 9 }); M.invalidateHoldings(s);
  assert.ok(M.stability(s, 'VEN').value <= 75);
  assert.ok(M.quality(s, 'VEN') < M.quality(atWar(), 'VEN'));
  assert.ok(M.economyReport(s, 'VEN').gross < full.gross - PROVINCES['ven-caracas'].eco);
  assert.ok(turn(s).countries.VEN.alive);
});
test('territorio: un país sin provincias colapsa y puede renacer', () => {
  let s = atWar();
  for (const p of M.HOME.VEN) Object.assign(s.provinces[p], { occupier: 'COL', troops: 9 });
  M.invalidateHoldings(s);
  s = turn(s); assert.equal(s.countries.VEN.alive, false); assert.ok(!M.rel(s, 'COL', 'VEN').war);
  troops(s, 'ven-andes', 0); s = turn(s); troops(s, 'ven-andes', 0); s = turn(s);
  assert.equal(M.controller(s, 'ven-andes'), 'VEN'); assert.equal(s.countries.VEN.alive, true);
});

test('diplomacia: paz blanca devuelve, paz con cesión anexiona', () => {
  for (const winner of [null, 'COL']) {
    const s = atWar(); Object.assign(s.provinces['ven-zulia'], { occupier: 'COL', troops: 5 }); M.invalidateHoldings(s);
    const total = M.armyOf(s, 'COL');
    M.sign(s, 'COL', 'VEN', 'paz', { winner });
    assert.equal(s.provinces['ven-zulia'].owner, winner || 'VEN');
    assert.equal(s.provinces['ven-zulia'].occupier, null);
    assert.equal(M.armyOf(s, 'COL'), total, 'las tropas vuelven a casa');
    assert.ok(M.warCheck(s, 'COL', 'VEN'), 'hay tregua');
  }
});
test('diplomacia: traicionar a un aliado cuesta más que declarar una guerra', () => {
  const a = game(), b = game(); M.sign(b, 'COL', 'VEN', 'alianza');
  M.declareWar(a, 'COL', 'VEN'); M.declareWar(b, 'COL', 'VEN');
  assert.ok(b.countries.COL.reputation < a.countries.COL.reputation);
  assert.ok(M.rel(b, 'COL', 'ECU').trust < M.rel(a, 'COL', 'ECU').trust);
  assert.ok(b.log.some(e => e.kind === 'traicion'));
});
test('diplomacia: el aliado agredido pide auxilio y no acudir rompe la alianza', () => {
  let s = game({ humans: ['ECU'] }); M.sign(s, 'COL', 'ECU', 'alianza');
  M.declareWar(s, 'VEN', 'COL');
  assert.equal(s.calls.length, 1);
  const helped = turn(s, { ECU: [{ t: 'guerra', target: 'VEN' }] });
  assert.ok(M.allied(helped, 'COL', 'ECU')); assert.ok(helped.countries.ECU.reputation >= 60);
  for (let i = 0; i < 3; i++) s = turn(s);
  assert.ok(!M.allied(s, 'COL', 'ECU')); assert.ok(s.log.some(e => e.kind === 'abandono'));
});
test('diplomacia: no se admiten acuerdos contradictorios', () => {
  const s = game(); M.sign(s, 'COL', 'ECU', 'alianza'); M.declareWar(s, 'VEN', 'ECU');
  assert.ok(M.treatyCheck(s, 'COL', 'VEN', 'alianza'));
  assert.ok(M.treatyCheck(s, 'ECU', 'VEN', 'comercio'));
  assert.ok(M.treatyCheck(s, 'COL', 'ECU', 'alianza'));
  assert.ok(M.treatyCheck(s, 'COL', 'PER', 'paz'));
});
test('diplomacia: los aliados vecinos apoyan la defensa', () => {
  const s = atWar('COL', 'ECU'); const alone = M.defensePower(s, 'ecu-oriente', { against: 'COL' }).power;
  M.sign(s, 'PER', 'ECU', 'alianza'); M.declareWar(s, 'PER', 'COL'); troops(s, 'per-loreto', 12);
  assert.ok(M.defensePower(s, 'ecu-oriente', { against: 'COL' }).power > alone);
});

test('victoria: la meta hay que sostenerla y el límite de turnos siempre cierra la partida', () => {
  let s = game({ goal: 1 }); s.countries.COL.dev.tec = 5;
  s = turn(s); assert.equal(M.claimants(s).find(k => k.c === 'COL').left, B.hold); assert.ok(!s.over);
  for (let i = 1; i < B.hold; i++) { s = turn(s); assert.ok(!s.over, 'aún hay tiempo de frenarlo'); assert.equal(M.claimants(s).find(k => k.c === 'COL').left, B.hold - i); }
  s = turn(s); assert.equal(s.over.how, 'hegemonia');
  let t = game({ goal: 999, turns: 3 }); for (let i = 0; i < 5; i++) t = turn(t);
  assert.equal(t.over.how, 'tiempo'); assert.equal(t.over.turn, 3);
  assert.equal(M.resolveTurn(t, {}).state, t, 'una partida terminada no avanza');
});
test('victoria: que otro país te adelante no reinicia tu cuenta, y bajar de la meta la borra', () => {
  const total = (s, c) => M.scoreOf(s, c).total;
  let s = game({ goal: 25 }); s.countries.COL.dev.tec = 5; s = turn(s);
  assert.ok('COL' in s.claims); const since = s.claims.COL;
  s.countries.BRA.influence = 500; s.countries.BRA.dev.tec = 5; s.countries.BRA.dev.eco = 5; s.countries.COL.dev.tec = 5;
  s = turn(s); assert.ok(total(s, 'BRA') > total(s, 'COL') && total(s, 'COL') >= 25, 'Brasil va primero y Colombia aguanta'); assert.equal(s.claims.COL, since);
  const low = M.clone(s); for (const p of M.HOME.COL.slice(1)) Object.assign(low.provinces[p], { occupier: 'VEN', troops: 9 }); M.invalidateHoldings(low); const n = turn(low);
  assert.ok(!('COL' in n.claims)); assert.ok(n.log.some(e => e.kind === 'aspirante_cae' && e.who[0] === 'COL'));
  s = turn(s); assert.equal(s.over.winner, 'COL', 'gana quien completó antes los turnos');
});
test('victoria: dominar el mapa gana y perder territorio resta', () => {
  const s = game();
  for (const c of ['BRA', 'ARG', 'VEN', 'PER', 'ECU', 'CHL']) for (const p of M.HOME[c]) Object.assign(s.provinces[p], { owner: 'COL', troops: 5 });
  M.invalidateHoldings(s);
  assert.equal(turn(s).over.how, 'dominacion');
  const l = atWar(); l.countries.VEN.dev.tec = 5; const ph = M.scoreOf(l, 'VEN').total;
  Object.assign(l.provinces['ven-andes'], { occupier: 'COL' }); M.invalidateHoldings(l);
  assert.ok(M.scoreOf(l, 'VEN').total < ph);
});
