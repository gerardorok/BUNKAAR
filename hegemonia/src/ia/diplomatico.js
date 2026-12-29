/* IA · diplomacia: evalúa ofertas, decide si acude a una llamada y propone acuerdos. */

import { B } from '../datos/balance.js';
import { PROVINCES } from '../datos/provincias.js';
import { COUNTRIES } from '../datos/paises.js';
import * as M from '../motor/index.js';
import { analyze } from './analisis.js';

const MAX_OFFERS = { principiante: 1, normal: 2, experto: 3, extremo: 4 };

/* Puntúa una oferta de x desde el punto de vista de me. Acepta con score ≥ 0. Los factores explican el porqué. */
export function evaluate(s, me, offer, ctx = analyze(s, me)) {
  const x = offer.from === me ? offer.to : offer.from;
  const r = M.rel(s, me, x), { P, power, st } = ctx, f = [];
  const add = (why, v) => { if (Math.abs(v) >= 0.5) f.push([why, Math.round(v)]); };
  const mem = st.ai.memory, planned = mem.plan?.target === x;
  const force = power(x) / Math.max(1, power(me));

  if (offer.kind === 'paz') return evaluatePeace(ctx, x, offer.terms || {});
  if (offer.kind === 'alianza') {
    add('Confianza', r.trust - 67);
    add('Carácter', P.sociable);
    add('Ya tiene aliados', -9 * ctx.friends.length);
    add('Enemigos comunes', 14 * M.enemies(s, x).filter(e => M.atWar(s, me, e)).length);
    add('Guerras ajenas', -9 * M.enemies(s, x).filter(e => !M.atWar(s, me, e)).length);
    if (force > 1.2) add('Un aliado fuerte conviene', 6);
    if (s.countries[x].reputation < 45) add('Mala reputación', -(45 - s.countries[x].reputation) * 0.8);
    const danger = strongestThreat(ctx);
    if (danger && danger !== x && M.TOUCH[x].includes(danger)) add('Vecino temido en común', 7);
  } else if (offer.kind === 'pacto') {
    add('Confianza', r.trust - 50);
    add('Carácter', P.sociable * 0.6);
    add('Respeto a su ejército', Math.max(-6, Math.min(16, (force - 1) * 11)));
    if (P.agg > 1 && force < 0.6 && ctx.contact[x]) add('Lo ve como presa', -11 * P.agg);
  } else if (offer.kind === 'comercio') {
    add('Confianza', r.trust - 38);
    add('Carácter', P.sociable * 0.8 + (P.eco - 1) * 12);
  }
  if (ctx.D.contain && x === ctx.leader && ctx.leaderDanger > 0.6) add('Va ganando la partida', -16);
  if (planned) add('Tiene otros planes', -45);
  if (!st.ai.active && offer.kind === 'alianza') add('Prefiere la neutralidad', -30);
  return { score: f.reduce((a, p) => a + p[1], 0), factors: f };
}

function evaluatePeace(ctx, x, terms) {
  const { s, me, P, power } = ctx, f = [];
  const add = (why, v) => { if (Math.abs(v) >= 0.5) f.push([why, Math.round(v * 10) / 10]); };
  const eco = l => l.reduce((a, p) => a + PROVINCES[p].eco * (p === M.CAPITAL[PROVINCES[p].origin] ? 2.2 : 1), 0);   // una capital no se regala
  const mine = eco(M.occupiedBetween(s, me, x)), theirs = eco(M.occupiedBetween(s, x, me));
  if (terms.winner === me) add('Lo que gana', mine + 1);
  else if (terms.winner === x) add('Lo que pierde', -theirs + mine * -1);
  else add('Volver a las fronteras', theirs - mine * 1.7);
  const ratio = power(me) / Math.max(1, power(x));
  add(ratio > 1 ? 'Cree que puede ganar más' : 'Teme perder más', -Math.max(-12, Math.min(12, (ratio - 1) * (ratio > 1 ? 8 * P.agg : 16))));
  add('Cansancio de guerra', Math.min(12, ctx.st.warTurns * 0.9));
  add('Inestabilidad', (100 - ctx.eco.stability) * 0.07);
  add('Otros frentes', (ctx.foes.length - 1) * 2.5);
  if (ctx.D.contain && x === ctx.leader && ctx.leaderDanger > 0.75) add('Hay que frenar al líder', -8);
  if (ctx.left <= 2 && theirs) add('Queda poco tiempo', 2);
  return { score: Math.round(f.reduce((a, p) => a + p[1], 0) * 10) / 10, factors: f };
}

export function strongestThreat(ctx) {
  let best = null, top = 0;
  for (const c in ctx.contact) { const v = ctx.power(c) * ctx.hostility(c); if (v > top) { top = v; best = c; } }
  return best;
}

/* ¿Acude en auxilio de un aliado? */
export function answersCall(ctx, call) {
  const { s, me, P, power } = ctx;
  if (M.warCheck(s, me, call.against)) return false;
  const near = ctx.contact[call.against] ? 0 : -10;
  const odds = power(call.against) / Math.max(1, power(me) + power(call.by));
  return M.rel(s, me, call.by).trust - 52 + P.loyalty * 14 - Math.max(0, odds - 1) * 25 - 14 * ctx.foes.length + near >= 0;
}

/* Iniciativas diplomáticas al empezar el turno: devuelve mandos «proponer», del más al menos valioso */
export function initiatives(s, me) {
  const ctx = analyze(s, me), { st, P, D } = ctx;
  if (!st.ai.active && !ctx.foes.length) return [];
  const mem = st.ai.memory, asked = mem.asked ?? {}, out = [];
  const fresh = (x, k) => s.turn - (asked[x + k] ?? -9) >= 4;
  const push = (to, kind, value, terms = {}) => { if (fresh(to, kind) && !M.checkCommand(s, me, { t: 'proponer', to, kind, terms })) out.push({ t: 'proponer', to, kind, terms, value }); };

  for (const x of ctx.foes) {
    const mine = M.occupiedBetween(s, me, x).length, theirs = M.occupiedBetween(s, x, me).length;
    const options = [{ winner: null }];
    if (mine) options.unshift({ winner: me });
    if (theirs) options.push({ winner: x });
    /* Ofrece la mejor paz que él mismo aceptaría y que tiene alguna opción de prosperar */
    const pick = options.find(t => evaluatePeace(ctx, x, t).score >= 0 && (t.winner !== me || ctx.power(me) > ctx.power(x) * 0.9));
    if (pick && s.turn - M.rel(s, me, x).war.since >= 2) push(x, 'paz', 60, pick);
  }
  if (st.ai.active) {
    const danger = strongestThreat(ctx);
    let courted = null;
    for (const x of M.others(me)) {
      if (!s.countries[x].alive || M.atWar(s, me, x)) continue;
      const near = !!ctx.contact[x], human = s.countries[x].human;
      const a = evaluate(s, me, { from: x, to: me, kind: 'alianza' }, ctx).score;
      const friend = COUNTRIES[me].friends.includes(x) || COUNTRIES[x].friends.includes(me);
      const useful = near || friend || (!ctx.friends.length && a > 5) || M.enemies(s, x).some(e => ctx.foes.includes(e)) || (danger && M.TOUCH[x].includes(danger));
      /* Le falta poco para fiarse: se le puede ganar con ayuda económica */
      if (useful && a < 0 && a > -14 && ctx.wealth > 1.3 && ctx.friends.length < B.slots.alianza && !M.treatyCheck(s, me, x, 'alianza') && (!courted || a > courted.a)) courted = { x, a };
      if (a >= 0 && useful) push(x, 'alianza', 30 + a * 0.5 + (P.dip - 1) * 14 + (D.coordinate ? 8 : 0));
      const p = evaluate(s, me, { from: x, to: me, kind: 'pacto' }, ctx).score;
      if (p >= 0 && near && ctx.power(x) > ctx.power(me) * 0.55) push(x, 'pacto', 24 + p * 0.3 + (x === danger ? 14 : 0));
      const c = evaluate(s, me, { from: x, to: me, kind: 'comercio' }, ctx).score;
      if (c >= 0) push(x, 'comercio', 16 + M.HOME_ECO[x] * 0.3 + c * 0.2 + (P.eco - 1) * 12 + (human ? 1 : 0));
    }
    if (courted && P.dip >= 0.8) out.push({ t: 'ayuda', to: courted.x, value: 40 });
  }
  return out.sort((a, b) => b.value - a.value || (a.to + a.t + a.kind < b.to + b.t + b.kind ? -1 : 1)).slice(0, MAX_OFFERS[st.ai.difficulty] + (P.dip > 1.2 ? 1 : 0));
}
