/* Objetivos y victoria. Todo se recalcula desde el estado: los puntos se ganan y se pierden. */
import { B } from '../datos/balance.js';
import { PROVINCES, KEYS } from '../datos/provincias.js';
import { HOME, HOME_ECO, MAP_ECO, CAPITAL, controlled, controller, aliveIds, allies, rel, armyOf, emit } from './estado.js';
import { economyReport } from './economia.js';

const O = B.objectives;
const tier = (v, o) => o.tiers.reduce((n, t, i) => (v >= t - 1e-9 ? i + 1 : n), 0);

/* Tecnología e influencia se miden contra la media continental: si todos corren hacia lo mismo, deja de puntuar */
const mean = (s, f) => { const l = aliveIds(s); return l.reduce((a, c) => a + f(s.countries[c]), 0) / l.length; };

/* Medida de cada objetivo público para un país */
export const METRICS = {
  crecimiento: (s, c) => economyReport(s, c).gross / (s.countries[c].baseIncome || 1),
  vanguardia: (s, c) => s.countries[c].dev.tec - mean(s, x => x.dev.tec),
  expansion: (s, c) => controlled(s, c).filter(p => PROVINCES[p].origin !== c).reduce((a, p) => a + PROVINCES[p].eco * (s.provinces[p].occupier ? O.expansion.occupied : 1), 0) / HOME_ECO[c],
  llaves: (s, c) => controlled(s, c).filter(p => KEYS[p] && PROVINCES[p].origin !== c).length,
  influencia: (s, c) => (s.countries[c].influence + O.influencia.pad) / (mean(s, x => x.influence) + O.influencia.pad),
  coalicion: (s, c) => allies(s, c).filter(x => s.turn - rel(s, c, x).since >= O.coalicion.minTurns).length
};
const LEAD = {
  ingresos: (s, c) => economyReport(s, c).gross,
  ejercito: (s, c) => armyOf(s, c),
  tecnologia: (s, c) => s.countries[c].dev.tec,
  influencia: (s, c) => s.countries[c].influence
};

/* Primer puesto mundial en cada liderazgo; si hay empate, queda vacante */
export function leaders(s) {
  const out = {};
  for (const k in LEAD) {
    let best = null, top = 0, tie = false;
    for (const c of aliveIds(s)) { const v = LEAD[k](s, c); if (v > top + 1e-9) { top = v; best = c; tie = false; } else if (Math.abs(v - top) < 1e-9) tie = true; }
    out[k] = { id: tie ? null : best, value: top };
  }
  return out;
}

export function scoreOf(s, c, lead = leaders(s)) {
  const parts = [];
  if (!s.countries[c].alive) return { total: 0, parts };
  for (const k in O) {
    const v = METRICS[k](s, c), t = tier(v, O[k]);
    parts.push({ k, v, tier: t, next: O[k].tiers[t] ?? null, pts: t ? O[k].pts[t - 1] : 0 });
  }
  for (const k in lead) if (lead[k].id === c) parts.push({ k: 'lider_' + k, v: lead[k].value, pts: B.leaders[k] });
  const lost = HOME[c].filter(p => controller(s, p) !== c).length;
  if (lost) parts.push({ k: 'perdidas', v: lost, pts: -lost * B.lost.province - (controller(s, CAPITAL[c]) !== c ? B.lost.capital : 0) });
  return { total: Math.max(0, parts.reduce((a, p) => a + p.pts, 0)), parts };
}
export function allScores(s) {
  const lead = leaders(s);
  return Object.fromEntries(aliveIds(s).map(c => [c, scoreOf(s, c, lead).total]));
}
/* Clasificación con desempates fijos: PH, ingresos, provincias, identificador */
export function ranking(s) {
  const sc = allScores(s);
  return aliveIds(s).map(c => ({ c, ph: sc[c], income: economyReport(s, c).gross, provs: controlled(s, c).length }))
    .sort((a, b) => b.ph - a.ph || b.income - a.income || b.provs - a.provs || (a.c < b.c ? -1 : 1));
}
export const mapShare = (s, c) => controlled(s, c).reduce((a, p) => a + PROVINCES[p].eco, 0) / MAP_ECO;

export function checkVictory(s) {
  const table = ranking(s), top = table[0];
  s.scores[s.turn] = Object.fromEntries(table.map(r => [r.c, r.ph]));
  const end = (winner, how) => { s.over = { winner, how, turn: s.turn }; emit(s, 'final', 'critica', 3, { who: [winner], how }); };
  if (table.length === 1) return end(top.c, 'ultimo');
  const dom = aliveIds(s).find(c => mapShare(s, c) >= B.domination);
  if (dom) return end(dom, 'dominacion');
  if (top.ph >= s.config.goal) {
    if (s.claim?.c === top.c) { if (s.turn - s.claim.since >= B.hold) return end(top.c, 'hegemonia'); }
    else { s.claim = { c: top.c, since: s.turn }; emit(s, 'aspirante', 'critica', 3, { who: [top.c], ph: top.ph }); }
  } else if (s.claim) { emit(s, 'aspirante_cae', 'critica', 2, { who: [s.claim.c] }); s.claim = null; }
  const humans = s.config.humans;
  if (humans.length && humans.every(h => !s.countries[h].alive)) return end(top.c, 'derrota');
  if (s.turn >= s.config.turns) return end(top.c, 'tiempo');
}
