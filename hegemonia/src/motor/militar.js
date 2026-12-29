/* Sistema militar: poder de cada bando, pronóstico y resolución de combates. Sin dados. */
import { B } from '../datos/balance.js';
import { PROVINCES } from '../datos/provincias.js';
import {
  NEIGHBORS, CAPITAL, link, controller, controlled, atWar, allied, allies, holdsCapital, reach, emit, legalStatus, round1
} from './estado.js';
import { conquer } from './territorio.js';
import { moveRange } from './ordenes.js';

const E = B.effects;
export const quality = (s, c) => {
  const d = s.countries[c].dev;
  return (1 + d.mil * E.mil.combat + d.tec * E.tec.combat) * (holdsCapital(s, c) ? 1 : B.noCapital);
};
export const militia = (s, pid) => (legalStatus(s, pid) === 'nacional' ? round1(B.militia.base + B.militia.perEco * PROVINCES[pid].eco) : 0);

/* parts = [{from, n}] · devuelve el poder y los factores que lo explican */
export function attackPower(s, c, target, parts) {
  const cap = CAPITAL[c], hasCap = controller(s, cap) === c, linked = hasCap ? reach(s, c, cap) : {};
  const q = quality(s, c) * (1 + s.countries[c].dev.inf * E.inf.logistics);
  let sum = 0, troops = 0, sea = false, cut = false;
  for (const { from, n } of parts) {
    const l = link(from, target), isolated = !(from in linked);
    if (l.sea) sea = true;
    if (isolated) cut = true;
    sum += n * (l.sea ? B.sea : 1) * (isolated ? B.isolated : 1);
    troops += n;
  }
  const flanks = Math.min(B.flank.max, new Set(parts.map(p => p.from)).size - 1);
  const flank = 1 + flanks * B.flank.bonus;
  return { power: sum * q * flank, troops, factors: { calidad: q, flanqueo: flank, desembarco: sea, aislado: cut } };
}

export function defensePower(s, target, { surprise = false, troops = null, against = null } = {}) {
  const p = s.provinces[target], c = controller(s, target), info = PROVINCES[target];
  const n = troops ?? p.troops, mil = militia(s, target), q = quality(s, c);
  const terrain = B.terrain[info.terrain], fort = 1 + p.fort * B.fort.bonus;
  const inf = legalStatus(s, target) === 'nacional' ? 1 + s.countries[c].dev.inf * E.inf.defense : 1;
  const ent = surprise ? 1 : 1 + p.entrench * B.entrench.bonus;
  let support = 0;
  const helpers = [];
  if (against) for (const a of allies(s, c)) {
    if (!atWar(s, a, against)) continue;
    const near = NEIGHBORS[target].filter(x => controller(s, x.id) === a).reduce((t, x) => t + s.provinces[x.id].troops, 0);
    if (near) { support += near * B.allySupport * quality(s, a); helpers.push(a); }
  }
  return { power: (n + mil) * q * terrain * fort * inf * ent + support, troops: n, militia: mil, helpers,
    factors: { calidad: q, terreno: terrain, fortificacion: fort, infraestructura: inf, atrincheramiento: ent, apoyo: round1(support) } };
}

/* Resultado de enfrentar A contra D: ley cuadrática de Lanchester */
export function outcome(A, D, attackers, defenders) {
  if (A > D) {
    const left = Math.max(1, Math.round(attackers * Math.sqrt(1 - (D / A) ** 2)));
    return { win: true, attackersLeft: left, defendersLeft: Math.floor(defenders * B.defenderRetreat * (D / A)) };
  }
  const r = D > 0 ? A / D : 0;
  return { win: false, attackersLeft: Math.floor(attackers * (B.attackerRetreat[0] + B.attackerRetreat[1] * r)), defendersLeft: Math.ceil(defenders * (1 - B.defenderLoss * r * r)) };
}

/* Pronóstico exacto si el rival no cambia nada en su turno */
export function forecast(s, c, target, parts, { surprise = null } = {}) {
  const foe = controller(s, target);
  const sur = surprise ?? !atWar(s, c, foe);
  const a = attackPower(s, c, target, parts), d = defensePower(s, target, { surprise: sur, against: c });
  return { attack: a, defense: d, surprise: sur, ratio: d.power ? a.power / d.power : 99, ...outcome(a.power, d.power, a.troops, d.troops) };
}

/* Porcentaje de éxito: el combate es exacto, pero los refuerzos del rival llegan antes y no se ven venir.
   need = divisiones de más (o de menos, si es negativo) con las que cambiaría el resultado; max = las que el rival tiene a su alcance. */
export function odds(s, c, target, parts) {
  const f = forecast(s, c, target, parts), foe = controller(s, target), O = B.odds, n0 = s.provinces[target].troops;
  const holds = n => f.attack.power <= defensePower(s, target, { surprise: f.surprise, against: c, troops: n }).power;
  let max = 0;
  for (const p of Object.keys(reach(s, foe, target, moveRange(s, foe)))) if (p !== target) max += s.provinces[p].troops;
  /* Quien defiende refuerza antes la provincia con más tropas tuyas enfrente */
  const press = p => NEIGHBORS[p].reduce((t, x) => t + (controller(s, x.id) === c ? s.provinces[x.id].troops : 0), 0) - s.provinces[p].troops;
  const own = press(target), first = !controlled(s, foe).some(p => p !== target && NEIGHBORS[p].some(x => controller(s, x.id) === c) && press(p) > own);
  let need = 0, p;
  if (f.win) {
    do need++; while (need <= max && !holds(n0 + need));
    p = need > max ? O.max : 1 - O[f.surprise ? 'peace' : 'war'][first ? 'first' : 'other'] * (1 - (need - 1) / max) ** O.curve;
  } else {
    do need--; while (n0 + need >= 0 && holds(n0 + need));
    p = n0 + need < 0 ? 0 : O.luck * Math.exp(O.fade * (need + 1));
  }
  return { ...f, foe, need, max, first, hopeless: n0 + need < 0, odds: Math.max(O.min, Math.min(O.max, p)) };
}

/* Reparte supervivientes entre las provincias de salida */
function sendHome(s, group, left) {
  const total = group.parts.reduce((t, p) => t + p.n, 0) || 1;
  let rest = left;
  const back = group.parts.map(p => { const n = Math.floor(left * p.n / total); rest -= n; return { from: p.from, n }; });
  for (let i = 0; rest > 0; i = (i + 1) % back.length) { back[i].n++; rest--; }
  for (const b of back) {
    if (controller(s, b.from) === group.c) s.provinces[b.from].troops += b.n;
    else { const alt = refuge(s, group.c, b.from); if (alt) s.provinces[alt].troops += b.n; }
  }
}
/* Provincia propia vecina adonde replegarse: la capital primero, luego la mejor guarnecida */
export function refuge(s, c, from) {
  const opts = NEIGHBORS[from].filter(n => !n.sea && controller(s, n.id) === c).map(n => n.id);
  return opts.sort((a, b) => (b === CAPITAL[c]) - (a === CAPITAL[c]) || s.provinces[b].troops - s.provinces[a].troops || (a < b ? -1 : 1))[0] || null;
}

/* attacks = [{c, from, to, n}], con las tropas todavía en su provincia de salida */
export function resolveBattles(s, attacks, surprises) {
  /* 1. Choques de frente: si dos ejércitos se atacan mutuamente, solo avanza el más fuerte */
  const live = [...attacks];
  for (const a of attacks) for (const b of attacks) {
    if (a.c >= b.c || a.from !== b.to || a.to !== b.from || !live.includes(a) || !live.includes(b)) continue;
    const pa = a.n * quality(s, a.c), pb = b.n * quality(s, b.c);
    const loser = pa > pb || (pa === pb && a.c < b.c) ? b : a;
    live.splice(live.indexOf(loser), 1);
    emit(s, 'choque', 'militar', 1, { who: [loser === a ? b.c : a.c, loser.c], prov: loser.from });
  }
  for (const a of live) s.provinces[a.from].troops -= a.n;

  /* 2. Un grupo por país y objetivo; los aliados que atacan juntos se suman */
  const groups = {};
  for (const a of live) {
    const g = groups[a.to + '>' + a.c] ??= { c: a.c, to: a.to, parts: [], foe: controller(s, a.to) };
    const same = g.parts.find(p => p.from === a.from);
    if (same) same.n += a.n; else g.parts.push({ from: a.from, n: a.n });
  }
  const list = Object.values(groups).map(g => ({ ...g, ...attackPower(s, g.c, g.to, g.parts) }));
  list.sort((x, y) => y.power - x.power || (x.c + x.to < y.c + y.to ? -1 : 1));

  const done = new Set(), reports = [];
  for (const g of list) {
    if (done.has(g)) continue;
    done.add(g);
    const foe = controller(s, g.to);
    if (foe === g.c || !atWar(s, g.c, foe)) { sendHome(s, g, g.troops); continue; }   // otro llegó antes o ya hay paz
    const team = [g];
    for (const h of list) if (!done.has(h) && h.to === g.to && allied(s, h.c, g.c) && atWar(s, h.c, foe)) { team.push(h); done.add(h); }
    const A = team.reduce((t, x) => t + x.power, 0);
    const surprise = team.every(x => surprises.has(x.c + '>' + foe));
    const d = defensePower(s, g.to, { surprise, against: g.c });
    const prov = s.provinces[g.to], capitalHit = Object.values(CAPITAL).includes(g.to);
    const report = { kind: 'batalla', prov: g.to, attacker: g.c, defender: foe, team: team.map(x => x.c), parts: team.flatMap(x => x.parts.map(p => ({ ...p, c: x.c }))),
      A: round1(A), D: round1(d.power), surprise, sent: team.reduce((t, x) => t + x.troops, 0), held: d.troops, attack: g.factors, defense: d.factors, helpers: d.helpers };
    const r = outcome(A, d.power, report.sent, d.troops);
    Object.assign(report, { win: r.win, attackersLeft: r.attackersLeft, defendersLeft: r.defendersLeft });
    if (r.win) {
      const alt = refuge(s, foe, g.to);
      if (alt) s.provinces[alt].troops += r.defendersLeft; else report.defendersLeft = 0;
      report.retreat = alt;
      prov.troops = 0;
      const mine = Math.max(1, Math.round(r.attackersLeft * g.power / A));
      let rest = r.attackersLeft - mine;
      for (const h of team.slice(1)) { const n = Math.min(rest, Math.round(r.attackersLeft * h.power / A)); rest -= n; sendHome(s, h, n); }
      report.change = conquer(s, g.to, g.c);
      if (report.change === 'liberada') sendHome(s, g, mine); else prov.troops = mine;
    } else {
      prov.troops = r.defendersLeft;
      let rest = r.attackersLeft;
      team.forEach((h, i) => { const n = i === team.length - 1 ? rest : Math.min(rest, Math.floor(r.attackersLeft * h.troops / report.sent)); rest -= n; sendHome(s, h, n); });
    }
    prov.battleTurn = s.turn;
    prov.entrench = 0;
    emit(s, 'batalla', r.win && capitalHit ? 'critica' : 'militar', r.win ? (capitalHit ? 3 : 2) : 1, { ...report, who: [g.c, foe] });
    reports.push(report);
  }
  return reports;
}
