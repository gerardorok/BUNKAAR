/* Estado de la partida: creación y consultas básicas. Sin DOM, sin reloj y sin azar. */
import { B, PERSONALITY_ORDER } from '../datos/balance.js';
import { COUNTRIES, COUNTRY_IDS, COUNTRY_LIST } from '../datos/paises.js';
import { PROVINCES, PROVINCE_LIST, SEA_LINKS } from '../datos/provincias.js';
import { LAND_LINKS, MAP } from '../datos/mapa.js';

export const VERSION = 2;

/* ───────── Vecindades (fijas) ───────── */
export const NEIGHBORS = Object.fromEntries(PROVINCE_LIST.map(p => [p.id, []]));
for (const [a, b] of LAND_LINKS) { NEIGHBORS[a].push({ id: b, sea: false }); NEIGHBORS[b].push({ id: a, sea: false }); }
for (const [a, b] of SEA_LINKS) { NEIGHBORS[a].push({ id: b, sea: true }); NEIGHBORS[b].push({ id: a, sea: true }); }
for (const k in NEIGHBORS) NEIGHBORS[k].sort((x, y) => (x.id < y.id ? -1 : 1));
export const link = (a, b) => NEIGHBORS[a]?.find(n => n.id === b) || null;

export const HOME = Object.fromEntries(COUNTRY_IDS.map(c => [c, PROVINCE_LIST.filter(p => p.origin === c).map(p => p.id)]));
export const CAPITAL = Object.fromEntries(COUNTRY_IDS.map(c => [c, HOME[c].find(p => PROVINCES[p].tags.includes('capital'))]));
export const HOME_ECO = Object.fromEntries(COUNTRY_IDS.map(c => [c, HOME[c].reduce((s, p) => s + PROVINCES[p].eco, 0)]));
export const HOME_CAP = Object.fromEntries(COUNTRY_IDS.map(c => [c, B.capacityBase + HOME[c].reduce((s, p) => s + PROVINCES[p].ind, 0)]));
export const MAP_ECO = PROVINCE_LIST.reduce((s, p) => s + p.eco, 0);
export const km2 = pid => MAP.geo[pid].km2;

/* Escala nacional: desarrollarse cuesta a todos un esfuerzo parecido */
export const sizeOf = c => Math.max(B.invest.sizeMin, HOME_ECO[c] / B.invest.sizeRef);

/* Países que se tocan al empezar */
export const TOUCH = Object.fromEntries(COUNTRY_IDS.map(c => [c, [...new Set(HOME[c].flatMap(p => NEIGHBORS[p].map(n => PROVINCES[n.id].origin)))].filter(x => x !== c).sort()]));

/* ───────── Consultas ───────── */
export const relKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
export const rel = (s, a, b) => s.relations[relKey(a, b)];
export const atWar = (s, a, b) => a !== b && !!rel(s, a, b)?.war;
export const allied = (s, a, b) => a !== b && rel(s, a, b)?.treaty === 'alianza';
export const controller = (s, pid) => s.provinces[pid].occupier || s.provinces[pid].owner;
/* Provincias que controla cada país. El índice se guarda por estado y se descarta cada vez que una provincia cambia de manos
   (solo ocurre en territorio.js), así que nunca es una segunda fuente de verdad. */
const holdings = new WeakMap();
export const invalidateHoldings = s => holdings.delete(s);
export function controlled(s, c) {
  let ix = holdings.get(s);
  if (!ix) {
    ix = Object.fromEntries(COUNTRY_IDS.map(k => [k, []]));
    for (const p of PROVINCE_LIST) ix[controller(s, p.id)].push(p.id);
    for (const k in ix) Object.freeze(ix[k]);
    holdings.set(s, ix);
  }
  return ix[c];
}
export const others = c => COUNTRY_IDS.filter(x => x !== c);
export const aliveIds = s => COUNTRY_IDS.filter(c => s.countries[c].alive);
export const enemies = (s, c) => others(c).filter(x => s.countries[x].alive && atWar(s, c, x));
export const allies = (s, c) => others(c).filter(x => s.countries[x].alive && allied(s, c, x));
export const armyOf = (s, c) => { let n = 0; for (const p of controlled(s, c)) n += s.provinces[p].troops; return n; };

/* Situación territorial: se calcula siempre, nunca se guarda */
export const legalStatus = (s, pid) => {
  const p = s.provinces[pid];
  return p.occupier ? 'ocupado' : p.owner === PROVINCES[pid].origin ? 'nacional' : 'anexionado';
};
export const isDisputed = (s, pid) => s.turn - s.provinces[pid].battleTurn <= B.disputedTurns;
export const provinceStatus = (s, pid) => (isDisputed(s, pid) ? 'disputado' : legalStatus(s, pid));

/* Provincias controladas conectadas por tierra o mar con el origen */
export function reach(s, c, from, max = Infinity) {
  const dist = { [from]: 0 }, q = [from];
  while (q.length) {
    const p = q.shift();
    if (dist[p] >= max) continue;
    for (const n of NEIGHBORS[p]) if (!(n.id in dist) && controller(s, n.id) === c) { dist[n.id] = dist[p] + 1; q.push(n.id); }
  }
  return dist;
}
export const holdsCapital = (s, c) => controller(s, CAPITAL[c]) === c;

/* ───────── Reparto determinista de n unidades según pesos ───────── */
export function apportion(n, weights) {
  const ids = Object.keys(weights), sum = ids.reduce((a, i) => a + weights[i], 0) || 1;
  const out = {}, rest = [];
  let left = n;
  for (const i of ids) { const q = n * weights[i] / sum; out[i] = Math.floor(q); left -= out[i]; rest.push([q - out[i], i]); }
  rest.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1));
  for (let k = 0; k < left; k++) out[rest[k % rest.length][1]]++;
  return out;
}

/* ───────── Partida nueva ───────── */
export const DEFAULT_CONFIG = {
  humans: ['COL'], turns: B.turns, seconds: B.seconds, difficulty: 'normal', perCountry: {},
  activeRivals: COUNTRY_IDS.length, start: 'normales', variant: 0, goal: B.goal
};

/* Rivales activos: los más próximos a los humanos por número de fronteras. El resto solo se defiende. */
function pickActive(humans, count) {
  const dist = Object.fromEntries(humans.map(h => [h, 0])), q = [...humans];
  while (q.length) { const c = q.shift(); for (const n of TOUCH[c]) if (!(n in dist)) { dist[n] = dist[c] + 1; q.push(n); } }
  return new Set(COUNTRY_IDS.filter(c => !humans.includes(c)).sort((a, b) => (dist[a] ?? 99) - (dist[b] ?? 99) || (a < b ? -1 : 1)).slice(0, count));
}
export const personalityFor = (c, variant) => {
  if (!variant) return COUNTRIES[c].personality;
  const i = COUNTRY_IDS.indexOf(c);
  return PERSONALITY_ORDER[(i * (2 * (variant % 4) + 1) + variant) % PERSONALITY_ORDER.length];
};

export function createGame(cfg = {}) {
  const config = { ...DEFAULT_CONFIG, ...cfg };
  for (const h of config.humans) if (!COUNTRIES[h]) throw new Error('País desconocido: ' + h);
  const active = pickActive(config.humans, config.activeRivals), f = B.startFactor[config.start] ?? 1;
  const s = { v: VERSION, config, turn: 1, over: null, countries: {}, provinces: {}, relations: {}, proposals: [], calls: [], log: [], nextId: 1, scores: {}, claims: {} };
  for (const p of PROVINCE_LIST) s.provinces[p.id] = { owner: p.origin, occupier: null, since: 1, troops: 0, fort: p.fort, entrench: 1, battleTurn: -9, resistance: 0, history: [] };
  invalidateHoldings(s);
  for (const c of COUNTRY_LIST) {
    const human = config.humans.includes(c.id);
    s.countries[c.id] = {
      id: c.id, alive: true, human, money: Math.round(c.money * f), res: Math.round(c.res * f), dev: { ...c.dev },
      reputation: B.reputation.start, influence: 0, warTurns: 0, aidSent: 0, baseIncome: 0,
      ai: human ? null : { personality: personalityFor(c.id, config.variant), difficulty: config.perCountry[c.id] || config.difficulty, active: active.has(c.id), memory: {} }
    };
    const w = {};
    for (const pid of HOME[c.id]) w[pid] = PROVINCES[pid].tags.includes('capital') ? 3 : NEIGHBORS[pid].some(n => PROVINCES[n.id].origin !== c.id) ? 2 : 0.7;
    const share = apportion(c.troops, w);
    for (const pid in share) s.provinces[pid].troops = share[pid];
  }
  for (const a of COUNTRY_IDS) for (const b of COUNTRY_IDS) if (a < b) {
    const rival = COUNTRIES[a].rivals.includes(b) || COUNTRIES[b].rivals.includes(a);
    const friend = COUNTRIES[a].friends.includes(b) || COUNTRIES[b].friends.includes(a);
    const base = B.trust.start + (rival ? B.trust.rival : 0) + (friend ? B.trust.friend : 0);
    s.relations[relKey(a, b)] = { trust: base, base, treaty: null, since: 0, trade: false, war: null, truceUntil: 0 };
  }
  return s;
}

export const clone = s => structuredClone(s);

/* Huella del estado: dos copias idénticas dan la misma. Sirve para detectar desincronizaciones. */
export function stateHash(s) {
  const text = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const round1 = v => Math.round(v * 10) / 10;

/* Registro de acontecimientos. El texto lo redacta datos/textos.js a partir de kind y data. */
export function emit(s, kind, cat, imp, data = {}, to = null) {
  const ev = { id: s.nextId++, turn: s.turn, kind, cat, imp, to, ...data };
  s.log.push(ev);
  return ev;
}
