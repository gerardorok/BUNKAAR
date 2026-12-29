import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/motor/index.js';
import { Host } from '../src/partida/anfitrion.js';
import { decide } from '../src/ia/estratega.js';
import { evaluate } from '../src/ia/diplomatico.js';
import { B, DIFFICULTIES } from '../src/datos/balance.js';
import { PROVINCE_LIST } from '../src/datos/provincias.js';
import { COUNTRY_IDS } from '../src/datos/paises.js';
import { play as rehearse } from '../herramientas/calibrar.mjs';

/* Comprobaciones que deben cumplirse en cualquier estado de cualquier partida */
function invariants(s) {
  for (const c of COUNTRY_IDS) {
    const k = s.countries[c];
    assert.ok(k.money >= 0 && k.res >= 0, `${c} con saldo negativo`);
    assert.ok(Number.isFinite(k.influence) && k.reputation >= 0 && k.reputation <= 100);
    for (const a of B.areas) assert.ok(k.dev[a] >= 0 && k.dev[a] <= B.maxLevel);
    assert.equal(k.alive, M.controlled(s, c).length > 0);
    assert.ok(M.allies(s, c).length <= B.slots.alianza);
  }
  for (const p of PROVINCE_LIST) {
    const v = s.provinces[p.id];
    assert.ok(Number.isInteger(v.troops) && v.troops >= 0, `tropas de ${p.id}: ${v.troops}`);
    assert.notEqual(v.owner, v.occupier);
    const last = v.history.at(-1);
    if (last) { assert.equal(last.owner, v.owner); assert.equal(last.occupier, v.occupier); }
  }
  for (const k in s.relations) { const r = s.relations[k]; assert.ok(!(r.war && r.treaty), k + ': guerra y tratado a la vez'); assert.ok(r.trust >= 0 && r.trust <= 100); }
}

for (const difficulty of Object.keys(DIFFICULTIES)) test(`partida completa de IA en ${difficulty}: sin errores, sin órdenes ilegales y con final`, () => {
  const h = Host.create({ humans: [], difficulty, variant: 2 });
  while (!h.state.over) {
    const r = h.resolve();
    assert.deepEqual(r.rejected, {}, 'la IA dio órdenes no válidas');
    invariants(h.state);
    assert.ok(h.state.turn <= B.turns);
  }
  assert.ok(h.state.over.winner);
});
test('dos anfitriones con las mismas decisiones terminan en el mismo estado', () => {
  const play = () => { const h = Host.create({ humans: ['PER'], difficulty: 'experto' }); while (!h.state.over) { h.addOrder('PER', { t: 'invertir', area: 'eco' }); h.resolve(); } return M.stateHash(h.state); };
  assert.equal(play(), play());
});
test('las decisiones del jugador cambian la partida', () => {
  const play = area => { const h = Host.create({ humans: ['PER'], difficulty: 'normal' }); for (let i = 0; i < 6; i++) { h.addOrder('PER', { t: 'invertir', area }); h.resolve(); } return M.stateHash(h.state); };
  assert.notEqual(play('eco'), play('mil'));
});
test('guardar y cargar no altera la partida', () => {
  const h = Host.create({ humans: ['CHL'], difficulty: 'normal' }); h.resolve(); h.addOrder('CHL', { t: 'invertir', area: 'tec' });
  const g = Host.load(h.save());
  assert.equal(M.stateHash(g.state), M.stateHash(h.state)); assert.deepEqual(g.orders, h.orders);
  h.resolve(); g.resolve(); assert.equal(M.stateHash(g.state), M.stateHash(h.state));
  assert.equal(Host.load(JSON.stringify({ state: { v: 0 } })), null);
});
test('la IA no toca el estado al pensar ni recibe recursos por dificultad', () => {
  const a = Host.create({ humans: ['COL'], difficulty: 'principiante' }).state, b = Host.create({ humans: ['COL'], difficulty: 'extremo' }).state;
  const n = d => M.newGame({ humans: ['COL'], difficulty: d }).countries;
  for (const c of COUNTRY_IDS) assert.equal(n('principiante')[c].money, n('extremo')[c].money);
  const h = M.stateHash(b); for (const c of COUNTRY_IDS) if (c !== 'COL') { decide(b, c); evaluate(b, c, { from: 'COL', to: c, kind: 'pacto' }); }
  assert.equal(M.stateHash(b), h); assert.ok(a);
});
test('los rivales pasivos no declaran guerras', () => {
  const h = Host.create({ humans: ['URY'], difficulty: 'extremo', activeRivals: 0 });
  while (!h.state.over) h.resolve();
  assert.ok(!h.state.log.some(e => e.kind === 'guerra' || e.kind === 'traicion'));
});
test('dos humanos: la partida espera a ambos y las ofertas entre ellos se responden a mano', () => {
  const h = Host.create({ humans: ['ARG', 'CHL'], difficulty: 'normal' });
  assert.equal(h.finish('ARG'), false); assert.equal(h.finish('CHL'), true);
  const r = h.command('ARG', { t: 'proponer', to: 'CHL', kind: 'pacto' }); assert.ok(r.ok); assert.equal(r.accepted, undefined);
  assert.equal(h.command('ARG', { t: 'responder', id: r.proposal.id, accept: true }).ok, false, 'solo contesta el destinatario');
  assert.ok(h.command('CHL', { t: 'responder', id: r.proposal.id, accept: true }).ok);
  assert.equal(M.rel(h.state, 'ARG', 'CHL').treaty, 'pacto');
});
test('el porcentaje de éxito anunciado se cumple en partidas reales', () => {
  const rows = [['normal', 4], ['experto', 11]].flatMap(([difficulty, variant]) => rehearse({ difficulty, variant }, { war: 1, peace: 12 }));
  const check = (name, l, margin) => {
    const said = l.reduce((a, r) => a + r.odds, 0) / l.length, real = l.reduce((a, r) => a + r.win, 0) / l.length;
    assert.ok(l.length > 30, `${name}: muestra corta (${l.length})`); assert.ok(Math.abs(said - real) < margin, `${name}: anunciado ${said.toFixed(2)}, real ${real.toFixed(2)} en ${l.length}`);
    return real;
  };
  const low = check('casi perdidos', rows.filter(r => r.odds < 0.2), 0.05), mid = check('dudosos', rows.filter(r => r.odds >= 0.2 && r.odds < 0.8), 0.15), high = check('casi seguros', rows.filter(r => r.odds >= 0.8), 0.1);
  assert.ok(low < mid && mid < high);
});
