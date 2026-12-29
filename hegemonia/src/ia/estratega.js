/* IA · decide las órdenes del turno: guerra, ofensivas, movimientos, tropas e inversión. */
import { B } from '../datos/balance.js';
import { PROVINCES, KEYS } from '../datos/provincias.js';
import { COUNTRIES } from '../datos/paises.js';
import * as M from '../motor/index.js';
import { analyze, resistanceOf } from './analisis.js';
import { answersCall } from './diplomatico.js';

/* Devuelve { orders, memory }. No modifica el estado. */
export function decide(s, me) {
  const ctx = analyze(s, me), mem = structuredClone(ctx.st.ai.memory), orders = [];
  const give = o => { if (M.checkOrder(s, me, o, orders)) return false; orders.push(o); return true; };
  const free = p => s.provinces[p].troops - orders.filter(o => o.from === p).reduce((a, o) => a + o.n, 0);
  Object.assign(ctx, { mem, orders, give, free });

  for (const k of s.calls) if (k.to === me && answersCall(ctx, k)) give({ t: 'guerra', target: k.against });
  annexations(ctx);
  if (ctx.st.ai.active) warPlan(ctx);
  offensives(ctx);
  redeploy(ctx);
  spend(ctx);
  return { orders, memory: mem };
}

/* Convertir ocupaciones en territorio propio es prioritario */
function annexations({ s, me, provs, give }) {
  for (const p of provs.filter(p => s.provinces[p].occupier === me).sort((a, b) => PROVINCES[b].eco - PROVINCES[a].eco || (a < b ? -1 : 1))) give({ t: 'anexionar', prov: p });
}

/* Deseo de iniciar una guerra contra cada vecino */
export function warDesire(ctx, x) {
  const { s, me, P, D, power, st } = ctx, r = M.rel(s, me, x);
  if (M.allied(s, me, x) && P.loyalty >= 0.8) return -9;
  const busy = ctx.foes.reduce((a, c) => a + power(c), 0);
  const ratio = Math.min(2.2, Math.max(0, power(me) * 0.72 - busy * 0.6) / resistanceOf(ctx, x));
  const tier = M.scoreOf(s, me).parts.find(p => p.k === 'expansion').tier;
  let v = (ratio - 1.05) * 0.75 * P.agg * D.warDesire;
  v += (52 - r.trust) / 90 + (COUNTRIES[me].rivals.includes(x) ? 0.07 : 0);
  v += D.score * 0.1 * P.agg * (tier < 3 ? 1 : 0);
  if ([...ctx.contact[x]].some(p => KEYS[p])) v += 0.1 * D.score * P.agg;
  if (D.contain && x === ctx.leader && ctx.leaderDanger > 0.55) v += (ctx.leaderDanger - 0.4) * 0.9;
  if (D.coordinate && ctx.friends.some(a => M.atWar(s, a, x))) v += 0.22;
  v += Math.min(0.15, Math.max(0, ctx.wealth - 1.5) * 0.06);                   // el dinero parado busca destino
  v -= r.treaty === 'alianza' ? 1.3 * P.loyalty : r.treaty === 'pacto' ? 0.62 * P.loyalty : 0;
  v -= r.trade ? 0.12 : 0;
  v -= ctx.foes.length * 0.45 + Math.max(0, 50 - st.reputation) * 0.012;
  v -= M.occupiedBy(s, me).length * 0.09;                                     // digerir antes de volver a comer
  return v;
}

function warPlan(ctx) {
  const { s, me, mem, D, contact, give } = ctx;
  if (mem.plan && (!s.countries[mem.plan.target].alive || M.warCheck(s, me, mem.plan.target) || !contact[mem.plan.target])) mem.plan = null;
  if (s.turn < 3 || ctx.left < 2) { mem.plan = null; return; }
  const list = Object.keys(contact).filter(x => !M.warCheck(s, me, x)).map(x => [x, warDesire(ctx, x)]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const [x, v] = list[0] || [];
  if (!x || v < 0.22) { if (mem.plan && s.turn - mem.plan.since > 2) mem.plan = null; return; }
  if (mem.plan?.target !== x) mem.plan = { target: x, since: s.turn };
  /* Con concentración previa se espera a tener fuerza reunida; sin ella se declara y ya se verá */
  const ready = bestAttacks(ctx, [x], true).length;
  const waited = s.turn - mem.plan.since;
  if (ready && (!D.mass || waited >= 1)) { if (give({ t: 'guerra', target: x })) mem.plan = null; }
  else if (!D.mass && waited >= 2) { if (give({ t: 'guerra', target: x })) mem.plan = null; }
  else if (waited > 3) mem.plan = null;
}

/* Ataques viables contra una lista de países, ordenados por provecho */
function bestAttacks(ctx, targets, hypothetical = false) {
  const { s, me, P, D, provs, free, need, threat } = ctx, out = [];
  const min = D.ratio * P.risk, set = new Set(targets), seen = new Set();
  for (const p of provs) for (const n of M.NEIGHBORS[p]) {
    const x = M.controller(s, n.id);
    if (!set.has(x) || seen.has(n.id)) continue;
    seen.add(n.id);
    let parts = M.NEIGHBORS[n.id].filter(k => M.controller(s, k.id) === me).map(k => {
      /* La guarnición necesaria baja si el propio ataque elimina la amenaza */
      const relief = threat[k.id] ? Math.min(1, s.provinces[n.id].troops * M.quality(s, x) / threat[k.id]) : 0;
      const keep = s.provinces[k.id].occupier ? Math.max(M.garrisonNeed(k.id), need[k.id] * (1 - relief)) : need[k.id] * (1 - relief) * 0.8;
      return { from: k.id, n: Math.floor(free(k.id) - keep) };
    }).filter(k => k.n > 0);
    if (!parts.length) continue;
    const f0 = q => M.forecast(s, me, n.id, q, { surprise: hypothetical ? true : null });
    if (!D.flank) parts = [parts.sort((a, b) => f0([b]).attack.power - f0([a]).attack.power || (a.from < b.from ? -1 : 1))[0]];
    /* Los niveles altos cuentan con que lleguen refuerzos */
    const wary = D.mass ? 0.22 * M.NEIGHBORS[n.id].filter(k => !k.sea && M.controller(s, k.id) === x).reduce((a, k) => a + s.provinces[k.id].troops, 0) : 0;
    const test = q => { const f = f0(q); return f.attack.power / (f.defense.power + wary); };
    if (test(parts) < min) continue;
    /* Recorta lo que sobra para poder abrir más frentes */
    for (let cut = true; cut;) {
      cut = false;
      for (const k of parts) if (k.n > 1) { k.n--; if (test(parts) >= min * 1.18) cut = true; else k.n++; }
    }
    const info = PROVINCES[n.id];
    let value = info.eco + info.res * 0.4 + (info.origin === me ? 5 : 0) + (n.id === M.CAPITAL[x] ? 5 : 0) + (KEYS[n.id] ? 5 * D.score : 0) + (s.provinces[n.id].occupier === x && info.origin !== x ? 1 : 0);
    if (M.link(p, n.id).sea) value *= 0.7;
    const total = parts.reduce((a, k) => a + k.n, 0);
    out.push({ to: n.id, parts, value: value * Math.min(1.6, test(parts)) / Math.pow(total + 2, 0.45) });
  }
  return out.sort((a, b) => b.value - a.value || (a.to < b.to ? -1 : 1));
}

function offensives(ctx) {
  const { s, me, D, orders, give } = ctx;
  const targets = [...ctx.foes, ...orders.filter(o => o.t === 'guerra').map(o => o.target)];
  if (!targets.length) return;
  for (let i = 0; i < D.maxAttacks; i++) {
    const a = bestAttacks(ctx, targets).find(a => !orders.some(o => o.t === 'atacar' && o.to === a.to));
    if (!a) return;
    const size = a.parts.reduce((x, k) => x + k.n, 0), have = M.budget(s, me, orders);
    const want = M.attackSupply(size) + a.parts.length;
    if (have.res < want) { const n = Math.ceil(want - have.res); if (n > B.market.limit || !give({ t: 'comprar', n })) return; }
    const mark = orders.length;
    for (const k of a.parts) if (!give({ t: 'atacar', from: k.from, to: a.to, n: k.n })) { orders.length = mark; return; }
  }
}

/* Lleva tropas de donde sobran a donde hacen falta */
function redeploy(ctx) {
  const { s, me, provs, need, threat, mem, free, give, foes, orders } = ctx;
  const aim = new Set([...foes, ...(mem.plan ? [mem.plan.target] : []), ...orders.filter(o => o.t === 'guerra').map(o => o.target)]);
  const front = provs.filter(p => M.NEIGHBORS[p].some(n => aim.has(M.controller(s, n.id))));
  const have = Object.fromEntries(provs.map(p => [p, free(p)])), range = M.moveRange(s, me);
  const lack = p => need[p] - have[p];
  const weight = p => Math.max(...M.NEIGHBORS[p].filter(n => aim.has(M.controller(s, n.id))).map(n => PROVINCES[n.id].eco * (n.sea ? 0.6 : 1) + (n.id === M.CAPITAL[M.controller(s, n.id)] ? 4 : 0)), 0);
  const needy = provs.filter(p => lack(p) > 0).sort((a, b) => lack(b) * (1 + PROVINCES[b].eco / 6) - lack(a) * (1 + PROVINCES[a].eco / 6) || (a < b ? -1 : 1));
  const send = (from, to, n) => { if (n > 0 && give({ t: 'mover', from, to, n })) { have[from] -= n; have[to] += n; } };
  for (const to of needy) {
    const near = M.reach(s, me, to, range);
    for (const from of Object.keys(near).filter(p => p !== to && lack(p) < 0).sort((a, b) => lack(a) - lack(b) || (a < b ? -1 : 1))) {
      if (lack(to) <= 0) break;
      send(from, to, Math.min(-lack(from), lack(to)));
    }
  }
  if (!front.length) return;
  /* El excedente interior avanza hacia el punto más valioso del frente */
  const goal = [...front].sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : 1))[0];
  const toGoal = M.reach(s, me, goal);
  for (const from of provs) {
    if (front.includes(from) && ctx.D.mass === false) continue;
    const extra = Math.floor(-lack(from) - (front.includes(from) ? have[from] * 0.4 : 0));
    if (extra <= 0 || from === goal || !(from in toGoal)) continue;
    const step = M.reach(s, me, from, range);
    const to = Object.keys(step).filter(p => p !== from && toGoal[p] < toGoal[from]).sort((a, b) => toGoal[a] - toGoal[b] || threat[b] - threat[a] || (a < b ? -1 : 1))[0];
    if (to) send(from, to, extra);
  }
}

/* Reparto del dinero entre tropas, obras e inversión */
function spend(ctx) {
  const { s, me, st, P, D, provs, need, eco, left, give, orders, power, foes } = ctx;
  const bud = () => M.budget(s, me, orders), size = M.sizeOf(me);
  const war = foes.length > 0 || orders.some(o => o.t === 'guerra');

  /* Reserva para anexionar en cuanto se cumpla el plazo */
  const soon = provs.filter(p => s.provinces[p].occupier === me && s.turn - s.provinces[p].since >= B.annex.turns - 1 && !orders.some(o => o.prov === p)).reduce((a, p) => a + M.annexCost(p), 0);
  const purse = () => (bud().money - soon) - st.money * (1 - D.spend);

  /* Ejército deseado: el mayor entre su tradición y lo que exige la amenaza */
  const strongest = Math.max(0, ...Object.keys(ctx.contact).map(c => power(c) * ctx.hostility(c)));
  const total = provs.reduce((a, p) => a + need[p], 0);
  let army = Math.max(M.HOME_ECO[me] * 0.8 * P.army, strongest * 0.95 * P.army / M.quality(s, me), total);
  if (war) army *= 1.45; else if (ctx.mem.plan) army *= 1.25;
  if (left < 3 && !war) army *= 0.8;
  else if (ctx.wealth > 1.6) army *= 1 + Math.min(0.9, (ctx.wealth - 1.6) * 0.3) * P.army;   // con la caja llena, el cuartel crece
  const danger = war && (provs.length < M.HOME[me].length || strongest > power(me));
  const recruit = max => {
    const b = bud(), short = Math.ceil(army - eco.troops - orders.filter(o => o.t === 'reclutar').reduce((a, o) => a + o.n, 0));
    const floor = eco.gross * (danger ? 0 : war ? 0.1 : 0.3) - Math.max(0, bud().money - eco.gross) / Math.max(3, left);
    const afford = Math.floor((eco.net - floor) / M.upkeepPerTroop(s, me)) + (war ? 3 : 0);
    let n = Math.min(short, b.cap, Math.floor(b.res), Math.floor(purse() / B.recruit.money), afford, max);
    if (n <= 0) return;
    /* Los reclutas aparecen donde más falta hacen */
    const spots = provs.filter(p => !s.provinces[p].occupier).sort((a, b) => (need[b] - s.provinces[b].troops) - (need[a] - s.provinces[a].troops) || (a < b ? -1 : 1));
    if (spots.length) { const half = Math.ceil(n / 2); give({ t: 'reclutar', prov: spots[0], n: half }); if (n > half) give({ t: 'reclutar', prov: spots[1] || spots[0], n: n - half }); }
  };
  if (war) recruit(danger ? 99 : Math.ceil(M.capacity(s, me) * 0.7));

  /* Obra defensiva en el punto más expuesto */
  const weak = provs.filter(p => !s.provinces[p].occupier && s.provinces[p].fort < B.fort.max && need[p] > s.provinces[p].troops).sort((a, b) => PROVINCES[b].eco - PROVINCES[a].eco || (a < b ? -1 : 1))[0];
  if (weak && (P.risk > 1.05 || danger) && purse() > B.fort.money * 1.5 && bud().res > 5) give({ t: 'fortificar', prov: weak });

  /* Inversión: valor de cada nivel en lo que queda de partida, según el carácter */
  const phValue = 3.2 * size * D.score, produce = eco.produce / (1 + st.dev.eco * 0.12 + st.dev.tec * 0.05);
  const alive = M.aliveIds(s), pad = B.objectives.influencia.pad;
  const infGain = M.influenceGain(s, me), infEnd = pad + alive.reduce((a, c) => a + s.countries[c].influence + M.influenceGain(s, c) * left, 0) / alive.length;
  const infPts = extra => progress('influencia', (st.influence + pad + (infGain + extra) * left) / infEnd);
  const lead = M.METRICS.vanguardia(s, me);
  const value = {
    eco: 0.12 * produce * left * 0.85 + growthBonus(ctx) * phValue,
    tec: 0.05 * produce * left + eco.troops * 0.25 + (progress('vanguardia', lead + 0.95) - progress('vanguardia', lead)) * phValue,
    mil: eco.troops * (war ? 0.75 : 0.35) + 2 * size,
    inf: M.capacity(s, me) * 0.8 + eco.res * 0.3 + size * 2,
    dip: (infPts(B.effects.dip.influence) - infPts(0)) * phValue + 4 * size
  };
  const areas = () => B.areas.filter(a => M.investCost(s, me, a) && !orders.some(o => o.area === a)).map(a => ({ a, v: value[a] * P[a] / M.investCost(s, me, a).money, k: M.investCost(s, me, a) })).sort((x, y) => y.v - x.v || (x.a < y.a ? -1 : 1));
  for (let i = 0; i < D.projects; i++) {
    const best = areas()[0];
    if (!best || best.v < (ctx.wealth > 1.5 ? 0.15 : 0.4) || left < 1) break;
    if (best.k.money > purse() || best.k.cap > bud().cap) {
      const alt = areas().slice(1).find(x => x.v > best.v * 0.7 && x.k.money <= purse() && x.k.cap <= bud().cap);
      if (!alt || !give({ t: 'invertir', area: alt.a })) break;
    } else if (!give({ t: 'invertir', area: best.a })) break;
  }
  if (!war) recruit(Math.ceil(M.capacity(s, me) * 0.8));
  const extra = Math.floor(bud().res - 14 - eco.troops * 0.5);
  if (extra >= 3) give({ t: 'vender', n: Math.min(B.market.limit, extra) });
}
/* Puntos de un objetivo interpolados entre niveles: mide cuánto acerca cada paso aunque no complete el siguiente */
function progress(k, v) {
  const o = B.objectives[k], t = [k === 'vanguardia' ? -0.8 : 0.8, ...o.tiers], p = [0, ...o.pts];
  if (v <= t[0]) return 0;
  for (let i = 1; i < t.length; i++) if (v < t[i]) return p[i - 1] + (p[i] - p[i - 1]) * (v - t[i - 1]) / (t[i] - t[i - 1]);
  return p[p.length - 1];
}
/* Puntos que acerca un nivel más de economía */
function growthBonus({ s, me }) {
  const p = M.scoreOf(s, me).parts.find(x => x.k === 'crecimiento');
  return p.next ? Math.min(10, 10 * 0.12 / Math.max(0.12, p.next - p.v)) : 0;
}
