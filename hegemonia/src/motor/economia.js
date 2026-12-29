/* Sistema económico: ingresos, producción, capacidad industrial, estabilidad y costes. */
import { B } from '../datos/balance.js';
import { PROVINCES } from '../datos/provincias.js';
import {
  HOME, HOME_CAP, controlled, controller, holdsCapital, legalStatus, isDisputed, others, rel, sizeOf, armyOf, clamp, round1, emit, CAPITAL
} from './estado.js';

const E = B.effects;
export const provinceYield = (s, pid) => B.yields[legalStatus(s, pid)] * (isDisputed(s, pid) ? B.disputed : 1);
export const foreignHeld = (s, c) => controlled(s, c).filter(p => PROVINCES[p].origin !== c);
export const occupiedBy = (s, c) => controlled(s, c).filter(p => s.provinces[p].occupier === c);

/* Estabilidad 0–100: se deduce de la situación, con el desglose que la explica */
export function stability(s, c) {
  const k = B.stability, lostN = HOME[c].filter(p => controller(s, p) !== c).length;
  const parts = [];
  if (!holdsCapital(s, c)) parts.push(['Capital perdida', -k.capital]);
  if (lostN) parts.push([`Provincias perdidas (${lostN})`, -Math.min(k.provinceMax, lostN * k.province)]);
  const w = s.countries[c].warTurns - k.warFree;
  if (w > 0) parts.push(['Cansancio de guerra', -Math.min(k.warMax, w * k.warTurn)]);
  return { value: clamp(100 + parts.reduce((a, p) => a + p[1], 0), 0, 100), parts };
}
const stabFactor = v => B.stability.floor + (1 - B.stability.floor) * v / 100;

export const tradePartners = (s, c) => others(c).filter(x => rel(s, c, x).trade && s.countries[x].alive);
export const tradeSlots = (s, c) => B.trade.slots + s.countries[c].dev.dip * E.dip.tradeSlots;
const tradeValue = (s, x) => B.trade.flat + B.trade.share * controlled(s, x).reduce((a, p) => a + PROVINCES[p].eco, 0);

export function upkeepPerTroop(s, c) {
  return B.upkeep * (1 + E.mil.upkeep * s.countries[c].dev.mil) * (1 + B.overextend * foreignHeld(s, c).length);
}

/* Balance de un país por turno, desglosado. La interfaz y la IA leen exactamente estas cifras. */
export function economyReport(s, c) {
  const st = s.countries[c], d = st.dev, provs = controlled(s, c);
  const dev = 1 + d.eco * E.eco.income + d.tec * E.tec.income;
  const stab = stability(s, c).value, sf = stabFactor(stab);
  const produce = provs.reduce((a, p) => a + PROVINCES[p].eco * provinceYield(s, p), 0) * dev * sf;
  const trade = tradePartners(s, c).reduce((a, x) => a + tradeValue(s, x), 0);
  const troops = armyOf(s, c), upkeep = troops * upkeepPerTroop(s, c);
  const occupation = occupiedBy(s, c).length * B.occupyCost;
  const res = provs.reduce((a, p) => a + PROVINCES[p].res * provinceYield(s, p), 0) * B.resYield * (1 + d.tec * E.tec.production + d.inf * E.inf.production);
  const gross = produce + trade;
  return {
    produce: round1(produce), trade: round1(trade), gross: round1(gross), upkeep: round1(upkeep), occupation: round1(occupation),
    net: round1(gross - upkeep - occupation), res: round1(res), troops, stability: stab
  };
}
export function capacity(s, c) {
  const ind = controlled(s, c).reduce((a, p) => a + PROVINCES[p].ind * provinceYield(s, p), 0);
  return Math.floor((B.capacityBase + ind) * (1 + s.countries[c].dev.inf * E.inf.capacity));
}

export function investCost(s, c, area) {
  const lvl = s.countries[c].dev[area];
  if (lvl >= B.maxLevel) return null;
  return {
    money: Math.round((B.invest.base + B.invest.step * lvl) * sizeOf(c) * B.invest.factor[area]),
    cap: Math.ceil(HOME_CAP[c] * B.buildCap[area])
  };
}
export const annexCost = pid => B.annex.base + B.annex.perEco * PROVINCES[pid].eco;
export const aidAmount = c => Math.max(4, Math.round(B.aid.amount * sizeOf(c) * 0.6));

/* Fin de turno: cobra, paga y, si no alcanza, las tropas desertan. El dinero nunca queda negativo. */
export function collect(s, c) {
  const st = s.countries[c], r = economyReport(s, c);
  st.res = round1(st.res + r.res);
  st.money = round1(st.money + r.net);
  if (st.money < 0) {
    let quit = Math.ceil(-st.money / B.desertion);
    st.money = 0;
    const provs = [...controlled(s, c)].sort((a, b) => s.provinces[b].troops - s.provinces[a].troops || (a < b ? -1 : 1));
    let gone = 0;
    while (quit > 0) {
      const p = provs.reduce((m, x) => (s.provinces[x].troops > s.provinces[m].troops ? x : m), provs[0]);
      if (!p || !s.provinces[p].troops) break;
      s.provinces[p].troops--; quit--; gone++;
    }
    if (gone) emit(s, 'desercion', 'economica', 3, { who: [c], n: gone, prov: CAPITAL[c] });
  }
}
