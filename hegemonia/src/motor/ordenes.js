/* Órdenes planificadas: validación y presupuesto. Se comprueban al darlas y otra vez al resolver el turno. */
import { B } from '../datos/balance.js';
import { PROVINCES } from '../datos/provincias.js';
import { controller, atWar, link, reach, rel, round1 } from './estado.js';
import { capacity, investCost, annexCost } from './economia.js';
import { annexCheck } from './territorio.js';
import { warCheck } from './diplomacia.js';

export const attackSupply = n => Math.ceil(n / B.attackSupply);
export const moveRange = (s, c) => B.range + s.countries[c].dev.inf * B.effects.inf.range;

/* Coste de una orden (negativo = ingresa) */
export function orderCost(s, c, o) {
  switch (o.t) {
    case 'invertir': { const k = investCost(s, c, o.area); return k ? { money: k.money, res: 0, cap: k.cap } : null; }
    case 'reclutar': return { money: o.n * B.recruit.money, res: o.n * B.recruit.res, cap: o.n * B.recruit.cap };
    case 'fortificar': return { money: B.fort.money, res: B.fort.res, cap: B.fort.cap };
    case 'comprar': return { money: round1(o.n * B.market.buy), res: -o.n, cap: 0 };
    case 'vender': return { money: -round1(o.n * B.market.sell), res: o.n, cap: 0 };
    case 'atacar': return { money: 0, res: attackSupply(o.n), cap: 0 };
    case 'anexionar': return { money: annexCost(o.prov), res: 0, cap: 0 };
    default: return { money: 0, res: 0, cap: 0 };
  }
}
/* Lo que queda disponible después de las órdenes ya dadas */
export function budget(s, c, orders) {
  const st = s.countries[c], b = { money: st.money, res: st.res, cap: capacity(s, c), used: {} };
  for (const o of orders) {
    const k = orderCost(s, c, o);
    if (k) { b.money -= k.money; b.res -= k.res; b.cap -= k.cap; }
    if (o.t === 'mover' || o.t === 'atacar') b.used[o.from] = (b.used[o.from] || 0) + o.n;
  }
  b.money = round1(b.money); b.res = round1(b.res);
  return b;
}

const int = n => Number.isInteger(n) && n > 0;

/* Devuelve null si la orden es válida, o el motivo por el que no lo es */
export function checkOrder(s, c, o, orders = []) {
  const st = s.countries[c];
  if (s.over) return 'La partida ha terminado.';
  if (!st || !st.alive) return 'Tu país ha colapsado.';
  const declared = x => orders.some(q => q.t === 'guerra' && q.target === x);
  const mine = pid => s.provinces[pid] && controller(s, pid) === c;
  switch (o.t) {
    case 'guerra': return declared(o.target) ? 'La guerra ya está en tus órdenes.' : warCheck(s, c, o.target);
    case 'romper': {
      const r = s.countries[o.target] && o.target !== c && rel(s, c, o.target);
      if (!r || !(o.kind === 'comercio' ? r.trade : r.treaty === o.kind)) return 'No existe ese acuerdo.';
      if (orders.some(q => q.t === 'romper' && q.target === o.target && q.kind === o.kind)) return 'Ya está en tus órdenes.';
      break;
    }
    case 'invertir':
      if (!B.areas.includes(o.area)) return 'Área desconocida.';
      if (!investCost(s, c, o.area)) return 'Nivel máximo alcanzado.';
      if (orders.some(q => q.t === 'invertir' && q.area === o.area)) return 'Solo un nivel por área y turno.';
      break;
    case 'reclutar':
      if (!int(o.n)) return 'Cantidad no válida.';
      if (!mine(o.prov)) return 'No controlas esa provincia.';
      if (s.provinces[o.prov].occupier) return 'No se recluta en territorio ocupado.';
      break;
    case 'fortificar':
      if (!mine(o.prov)) return 'No controlas esa provincia.';
      if (s.provinces[o.prov].fort >= B.fort.max) return 'Fortificación máxima.';
      if (orders.some(q => q.t === 'fortificar' && q.prov === o.prov)) return 'Ya hay una obra en marcha ahí.';
      break;
    case 'comprar': case 'vender': {
      if (!int(o.n)) return 'Cantidad no válida.';
      const done = orders.filter(q => q.t === o.t).reduce((a, q) => a + q.n, 0);
      if (done + o.n > B.market.limit) return `El mercado admite ${B.market.limit} por turno.`;
      break;
    }
    case 'mover': {
      if (!int(o.n)) return 'Cantidad no válida.';
      if (o.from === o.to || !mine(o.from) || !mine(o.to)) return 'Solo se mueve entre provincias propias.';
      if (!(o.to in reach(s, c, o.from, moveRange(s, c)))) return 'Está fuera de alcance.';
      break;
    }
    case 'atacar': {
      if (!int(o.n)) return 'Cantidad no válida.';
      if (!mine(o.from)) return 'No controlas la provincia de salida.';
      if (!s.provinces[o.to]) return 'Objetivo desconocido.';
      const foe = controller(s, o.to);
      if (foe === c) return 'Ya controlas esa provincia.';
      if (!link(o.from, o.to)) return 'El objetivo no es vecino.';
      if (!atWar(s, c, foe) && !declared(foe)) return 'Hay que declarar la guerra primero.';
      break;
    }
    case 'anexionar': {
      if (!s.provinces[o.prov]) return 'Provincia desconocida.';
      if (orders.some(q => q.t === 'anexionar' && q.prov === o.prov)) return 'Ya está en tus órdenes.';
      const e = annexCheck(s, c, o.prov);
      if (e) return e;
      break;
    }
    default: return 'Orden desconocida.';
  }
  const b = budget(s, c, orders), k = orderCost(s, c, o);
  if (o.t === 'mover' || o.t === 'atacar') {
    const free = s.provinces[o.from].troops - (b.used[o.from] || 0);
    if (o.n > free) return free > 0 ? `Solo quedan ${free} divisiones libres.` : 'No quedan divisiones libres ahí.';
  }
  if (k.money > 0 && k.money > b.money + 1e-9) return 'No alcanza el dinero.';
  if (k.res > 0 && k.res > b.res + 1e-9) return 'No alcanzan los recursos.';
  if (k.cap > 0 && k.cap > b.cap) return 'No queda capacidad industrial este turno.';
  return null;
}

/* Filtra una lista: conserva las órdenes válidas en su orden e informa de las demás */
export function sanitize(s, c, orders) {
  const ok = [], bad = [];
  for (const o of Array.isArray(orders) ? orders : []) {
    const e = checkOrder(s, c, o, ok);
    if (e) bad.push({ order: o, error: e }); else ok.push(o);
  }
  return { ok, bad };
}
