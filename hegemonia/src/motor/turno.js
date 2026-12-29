/* Motor de turnos: resuelve a la vez las órdenes de todos en un orden fijo. Función pura: no modifica el estado recibido. */
import { B } from '../datos/balance.js';
import { COUNTRY_IDS, } from '../datos/paises.js';
import { clone, createGame, controller, emit, aliveIds, round1 } from './estado.js';
import { economyReport, collect } from './economia.js';
import { sanitize, orderCost } from './ordenes.js';
import { declareWar, breakTreaty, diplomacyTick } from './diplomacia.js';
import { resolveBattles } from './militar.js';
import { annex, annexCheck, resistance, census, evacuate } from './territorio.js';
import { checkVictory } from './objetivos.js';
import { rel, atWar } from './estado.js';

export function newGame(cfg) {
  const s = createGame(cfg);
  for (const c of COUNTRY_IDS) s.countries[c].baseIncome = economyReport(s, c).gross;
  emit(s, 'inicio', 'informativa', 2, { who: [...s.config.humans] });
  return s;
}

/* ordersBy = { MEX: [...], … } · devuelve { state, events } */
export function resolveTurn(prev, ordersBy) {
  if (prev.over) return { state: prev, events: [], rejected: {} };
  const s = clone(prev), first = s.nextId, plan = {}, rejected = {};
  const ids = aliveIds(s);
  for (const c of ids) { const r = sanitize(s, c, ordersBy[c]); plan[c] = r.ok; if (r.bad.length) rejected[c] = r.bad; }
  const each = (t, fn) => { for (const c of ids) for (const o of plan[c]) if (o.t === t) fn(c, o); };

  /* 1 · Rupturas y declaraciones de guerra */
  each('romper', (c, o) => { const r = rel(s, c, o.target); if (o.kind === 'comercio' ? r.trade : r.treaty === o.kind) breakTreaty(s, c, o.target, o.kind); });
  const surprises = new Set();
  each('guerra', (c, o) => {
    if (atWar(s, c, o.target)) return;
    const surprise = plan[c].some(a => a.t === 'atacar' && controller(s, a.to) === o.target);
    declareWar(s, c, o.target, { surprise });
    if (surprise) surprises.add(c + '>' + o.target);
  });

  /* 2 · Pagos: mercado, inversión, obras, reclutas y suministros */
  for (const c of ids) for (const o of plan[c]) {
    const k = orderCost(s, c, o), st = s.countries[c];
    if (k) { st.money = round1(st.money - k.money); st.res = round1(st.res - k.res); }
  }

  /* 3 · Movimientos: los refuerzos llegan antes del combate */
  each('mover', (c, o) => { s.provinces[o.from].troops -= o.n; });
  each('mover', (c, o) => { s.provinces[o.to].troops += o.n; });

  /* 4 · Combates */
  const attacks = [];
  each('atacar', (c, o) => { if (atWar(s, c, controller(s, o.to))) attacks.push({ c, from: o.from, to: o.to, n: o.n }); });
  resolveBattles(s, attacks, surprises);

  /* 5 · Territorio: anexiones, resistencia, obras y reclutas */
  each('anexionar', (c, o) => { if (!annexCheck(s, c, o.prov)) annex(s, c, o.prov); });
  resistance(s);
  each('fortificar', (c, o) => { if (controller(s, o.prov) === c) s.provinces[o.prov].fort = Math.min(B.fort.max, s.provinces[o.prov].fort + 1); });
  each('reclutar', (c, o) => {
    if (controller(s, o.prov) === c) s.provinces[o.prov].troops += o.n;
    else { const p = s.provinces[o.prov], keep = p.troops; p.troops = o.n; evacuate(s, o.prov, c); p.troops = keep; }   // cayó en combate: se incorporan en la provincia más cercana
  });
  each('invertir', (c, o) => { s.countries[c].dev[o.area]++; emit(s, 'inversion', 'economica', 1, { who: [c], area: o.area, level: s.countries[c].dev[o.area] }, [c]); });
  for (const pid in s.provinces) { const p = s.provinces[pid]; if (p.battleTurn !== s.turn && p.since !== s.turn) p.entrench = Math.min(B.entrench.max, p.entrench + 1); }
  census(s);

  /* 6 · Economía */
  for (const c of aliveIds(s)) collect(s, c);

  /* 7 · Diplomacia, objetivos y final */
  diplomacyTick(s);
  checkVictory(s);
  const events = s.log.filter(e => e.id >= first);
  if (!s.over) s.turn++;
  return { state: s, events, rejected };
}
