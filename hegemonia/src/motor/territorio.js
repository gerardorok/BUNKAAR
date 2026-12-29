/* Sistema territorial: única vía por la que una provincia cambia de manos. Cada cambio queda en su historial. */
import { B } from '../datos/balance.js';
import { PROVINCES } from '../datos/provincias.js';
import { invalidateHoldings, NEIGHBORS, CAPITAL, controller, controlled, atWar, emit, rel, others, clamp } from './estado.js';

export const garrisonNeed = pid => Math.ceil(B.garrison.base + B.garrison.perEco * PROVINCES[pid].eco);

function setControl(s, pid, owner, occupier, how, by) {
  const p = s.provinces[pid];
  p.owner = owner; p.occupier = occupier; p.since = s.turn; p.resistance = 0; p.entrench = 0;
  invalidateHoldings(s);
  p.history.push({ turn: s.turn, owner, occupier, how, by });
}

/* Devuelve qué ocurrió: ocupada · recuperada · liberada */
export function conquer(s, pid, c) {
  const p = s.provinces[pid], origin = PROVINCES[pid].origin;
  if (p.owner === c || origin === c) { setControl(s, pid, c, null, 'recuperada', c); return 'recuperada'; }
  if (s.countries[p.owner].alive && !atWar(s, c, p.owner)) {      // era de un tercero: se le devuelve
    const owner = p.owner;
    setControl(s, pid, owner, null, 'liberada', c);
    const r = rel(s, c, owner); r.trust = clamp(r.trust + 18, 0, 100);
    s.countries[c].reputation = clamp(s.countries[c].reputation + 5, 0, 100);
    return 'liberada';
  }
  p.fort = Math.max(0, p.fort - 1);                                // el asalto deja daños
  setControl(s, pid, p.owner, c, 'ocupada', c);
  return 'ocupada';
}

/* Tropas que abandonan una provincia: vuelven a la más cercana que controle su país */
export function evacuate(s, pid, c) {
  const p = s.provinces[pid], n = p.troops;
  p.troops = 0;
  if (!n) return 0;
  const seen = new Set([pid]), q = [pid];
  while (q.length) {
    const x = q.shift();
    for (const nb of NEIGHBORS[x]) {
      if (seen.has(nb.id)) continue;
      seen.add(nb.id);
      if (controller(s, nb.id) === c && nb.id !== pid) { s.provinces[nb.id].troops += n; return n; }
      q.push(nb.id);
    }
  }
  return 0;
}

export function annexCheck(s, c, pid) {
  const p = s.provinces[pid];
  if (p.occupier !== c) return 'Solo se anexiona una provincia que ocupas.';
  const held = s.turn - p.since;
  if (held < B.annex.turns) { const n = B.annex.turns - held; return n === 1 ? 'Falta 1 turno de ocupación.' : `Faltan ${n} turnos de ocupación.`; };
  if (s.turn - p.battleTurn <= B.disputedTurns) return 'La provincia sigue en disputa.';
  if (p.troops < garrisonNeed(pid)) return `Hace falta una guarnición de ${garrisonNeed(pid)}.`;
  return null;
}
export function annex(s, c, pid) {
  const owner = s.provinces[pid].owner, dead = !s.countries[owner].alive;
  setControl(s, pid, c, null, 'anexionada', c);
  s.provinces[pid].entrench = 1;
  const k = 1 + B.effects.dip.penalty * s.countries[c].dev.dip;
  if (!dead) {
    s.countries[c].reputation = clamp(s.countries[c].reputation - B.annex.reputation * k, 0, 100);
    for (const o of others(c)) if (s.countries[o].alive) { const r = rel(s, c, o); r.trust = clamp(r.trust - B.annex.trust * k * (o === owner ? 3 : 1), 0, 100); }
  }
  emit(s, 'anexion', 'militar', 2, { who: [c, owner], prov: pid });
}

/* Paz: cede (o devuelve) lo ocupado entre dos países. winner = quien se queda lo que ocupa, o null */
export function settle(s, a, b, winner) {
  const moved = [];
  for (const pid in s.provinces) {
    const p = s.provinces[pid];
    const occ = p.occupier;
    if (!((occ === a && p.owner === b) || (occ === b && p.owner === a))) continue;
    if (occ === winner) { setControl(s, pid, occ, null, 'cedida', occ); moved.push(pid); }
    else { evacuate(s, pid, occ); setControl(s, pid, p.owner, null, 'devuelta', occ); }
    p.battleTurn = -9;
  }
  return moved;
}

/* Resistencia: una ocupación sin guarnición suficiente acaba en sublevación */
export function resistance(s) {
  for (const pid in s.provinces) {
    const p = s.provinces[pid];
    if (!p.occupier || p.since === s.turn) continue;
    if (p.troops >= garrisonNeed(pid)) { p.resistance = Math.max(0, p.resistance - 1); continue; }
    p.resistance++;
    if (p.resistance >= B.resistLimit) {
      const occ = p.occupier;
      evacuate(s, pid, occ);
      setControl(s, pid, p.owner, null, 'sublevada', p.owner);
      emit(s, 'sublevacion', 'militar', 3, { who: [p.owner, occ], prov: pid });
    } else emit(s, 'resistencia', 'militar', 2, { who: [p.occupier, p.owner], prov: pid, need: garrisonNeed(pid) }, [p.occupier]);
  }
}

/* Países sin territorio: colapsan. Si una sublevación les devuelve una provincia, renacen. */
export function census(s) {
  for (const c in s.countries) {
    const st = s.countries[c], has = controlled(s, c).length > 0;
    if (st.alive && !has) {
      st.alive = false;
      for (const o of others(c)) { const r = rel(s, c, o); r.war = null; r.treaty = null; r.trade = false; }
      s.proposals = s.proposals.filter(p => p.from !== c && p.to !== c);
      s.calls = s.calls.filter(k => k.by !== c && k.to !== c && k.against !== c);
      emit(s, 'colapso', 'critica', 3, { who: [c], prov: CAPITAL[c] });
    } else if (!st.alive && has) {
      st.alive = true;
      emit(s, 'renacer', 'critica', 3, { who: [c], prov: controlled(s, c)[0] });
    }
  }
}

/* Resumen territorial de un país: parte del territorio nacional que controla, lo perdido y lo ganado */
export function territory(s, c, homeIds, km2) {
  const sum = l => l.reduce((a, p) => a + km2(p), 0), total = sum(homeIds) || 1, mine = controlled(s, c);
  const home = homeIds.filter(p => controller(s, p) === c), lost = homeIds.filter(p => controller(s, p) !== c);
  const occ = mine.filter(p => s.provinces[p].occupier === c), ann = mine.filter(p => PROVINCES[p].origin !== c && !s.provinces[p].occupier);
  return { homePct: 100 * sum(home) / total, lostPct: 100 * sum(lost) / total, occupiedPct: 100 * sum(occ) / total, annexedPct: 100 * sum(ann) / total, home, lost, occupied: occ, annexed: ann, area: sum(mine) };
}
