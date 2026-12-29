/* IA · lectura del tablero: poder, amenazas, debilidades y líder. */
import { B, PERSONALITIES, DIFFICULTIES } from '../datos/balance.js';
import { PROVINCES } from '../datos/provincias.js';
import * as M from '../motor/index.js';

export function analyze(s, me) {
  const st = s.countries[me], P = PERSONALITIES[st.ai.personality], D = DIFFICULTIES[st.ai.difficulty];
  const provs = M.controlled(s, me), memo = {};
  const power = c => (memo[c] ??= M.armyOf(s, c) * M.quality(s, c));
  const foes = M.enemies(s, me), friends = M.allies(s, me);
  const scores = M.allScores(s), order = Object.keys(scores).sort((a, b) => scores[b] - scores[a] || (a < b ? -1 : 1));
  const leader = order[0], leaderDanger = scores[leader] / s.config.goal;

  const hostility = c => {
    if (c === me || M.allied(s, me, c)) return 0;
    const r = M.rel(s, me, c);
    if (r.war) return 1;
    if (r.treaty === 'pacto' || s.turn < r.truceUntil) return 0.14;
    /* Un vecino mucho más fuerte inquieta aunque caiga bien */
    const big = Math.min(0.2, Math.max(0, power(c) / Math.max(1, power(me)) - 1) * 0.12);
    return Math.max(0.16, Math.min(0.85, (74 - r.trust) / 74)) * 0.65 + big;
  };
  /* Países vecinos: controladores de provincias que tocan las mías, con las provincias de contacto */
  const contact = {};
  for (const p of provs) for (const n of M.NEIGHBORS[p]) { const c = M.controller(s, n.id); if (c !== me) (contact[c] ??= new Set()).add(n.id); }

  /* Amenaza por provincia: tropas ajenas vecinas, repartidas entre los sitios que podrían atacar */
  const threat = {};
  for (const p of provs) {
    let t = 0;
    for (const n of M.NEIGHBORS[p]) {
      const c = M.controller(s, n.id), h = hostility(c);
      if (!h) continue;
      const doors = M.NEIGHBORS[n.id].filter(x => M.controller(s, x.id) === me).length;
      t += s.provinces[n.id].troops * M.quality(s, c) * h * (n.sea ? B.sea * 0.7 : 1) / Math.sqrt(doors);
    }
    threat[p] = t;
  }
  /* Tropas que hacen falta en cada provincia para que atacarla salga caro */
  const need = {};
  const q = M.quality(s, me);
  for (const p of provs) {
    const info = PROVINCES[p], pr = s.provinces[p];
    const mult = q * B.terrain[info.terrain] * (1 + pr.fort * B.fort.bonus) * 1.1;
    const capital = p === M.CAPITAL[me] ? 1.25 : 1;
    let n = Math.max(0, threat[p] / mult - M.militia(s, p)) * D.reserve * capital * (0.75 + 0.25 * P.army);
    if (p === M.CAPITAL[me]) n = Math.max(n, 1 + M.armyOf(s, me) * 0.14);        // la capital nunca se queda vacía
    if (pr.occupier) n = Math.max(n, M.garrisonNeed(p));
    need[p] = Math.ceil(n);
  }
  const eco = M.economyReport(s, me);
  /* Riqueza ociosa: turnos de ingresos guardados. Potencial: tropas que se podrían levantar en dos turnos */
  const wealth = st.money / Math.max(8, eco.gross);
  const potential = Math.min(M.capacity(s, me) * 2, st.money / (B.recruit.money + 1), st.res) * q;
  return { wealth, potential, s, me, st, P, D, provs, power, foes, friends, scores, order, leader, leaderDanger, hostility, contact, threat, need, eco, left: s.config.turns - s.turn };
}

/* Fuerza que opondría un país si se le atacara: la suya, su milicia fronteriza y parte de sus aliados */
export function resistanceOf(ctx, x) {
  const { s, me, power } = ctx;
  const touch = [...(ctx.contact[x] || [])];
  const terrain = touch.length ? touch.reduce((a, p) => a + B.terrain[PROVINCES[p].terrain] * (1 + s.provinces[p].fort * B.fort.bonus), 0) / touch.length : 1.2;
  const helpers = M.allies(s, x).filter(a => a !== me && !M.allied(s, a, me)).reduce((a, c) => a + power(c) * 0.35, 0);
  const busy = M.enemies(s, x).filter(e => e !== me).reduce((a, c) => a + power(c), 0);
  return Math.max(1, (power(x) * 0.6 + 2.5) * terrain * Math.max(0.55, 1 - 0.25 * busy / (power(x) + 1)) + helpers);
}
