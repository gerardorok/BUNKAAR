/* Sistema diplomático: tratados, guerra, paz, confianza y reputación. */
import { B } from '../datos/balance.js';
import { PROVINCES } from '../datos/provincias.js';
import { rel, relKey, others, atWar, allied, allies, aliveIds, clamp, emit } from './estado.js';
import { tradePartners, tradeSlots, foreignHeld, aidAmount } from './economia.js';
import { settle } from './territorio.js';

const T = B.effects.dip;
const soften = (s, c) => 1 + T.penalty * s.countries[c].dev.dip;
export const addTrust = (s, a, b, v) => { const r = rel(s, a, b); r.trust = Math.round(clamp(r.trust + v, 0, 100) * 10) / 10; };

/* Pérdida de reputación: el mundo toma nota y cada testigo confía menos */
function shame(s, c, points, against) {
  const p = points * soften(s, c);
  s.countries[c].reputation = Math.round(clamp(s.countries[c].reputation - p, 0, 100) * 10) / 10;
  for (const o of others(c)) if (o !== against && s.countries[o].alive) addTrust(s, c, o, -p * B.penalties.witness * (allied(s, o, against) ? 2 : 1));
}

export const occupiedBetween = (s, by, from) => HOME_ALL.filter(pid => s.provinces[pid].occupier === by && s.provinces[pid].owner === from);
export const pacts = (s, c) => others(c).filter(x => s.countries[x].alive && rel(s, c, x).treaty === 'pacto');
const HOME_ALL = Object.keys(PROVINCES);

/* ¿Puede existir este acuerdo? Devuelve el motivo si no. */
export function treatyCheck(s, a, b, kind, terms = {}) {
  if (a === b || !s.countries[a]?.alive || !s.countries[b]?.alive) return 'Ese país no puede negociar.';
  const r = rel(s, a, b);
  if (kind === 'paz') {
    if (!r.war) return 'No están en guerra.';
    if (terms.winner && terms.winner !== a && terms.winner !== b) return 'Condiciones no válidas.';
    if (terms.winner && !occupiedBetween(s, terms.winner, terms.winner === a ? b : a).length) return 'No ocupa ninguna provincia que pueda quedarse.';
    return null;
  }
  if (r.war) return 'Primero hay que firmar la paz.';
  if (kind === 'comercio') {
    if (r.trade) return 'Ya hay un tratado comercial.';
    for (const x of [a, b]) if (tradePartners(s, x).length >= tradeSlots(s, x)) return 'Uno de los dos no admite más tratados comerciales.';
    return null;
  }
  if (kind === 'pacto') {
    if (r.treaty) return 'Ya hay un acuerdo de seguridad.';
    return [a, b].some(x => pacts(s, x).length >= B.slots.pacto) ? 'Uno de los dos ya tiene el máximo de pactos.' : null;
  }
  if (kind === 'alianza') {
    if (r.treaty === 'alianza') return 'Ya son aliados.';
    for (const x of [a, b]) if (allies(s, x).length >= B.slots.alianza) return 'Uno de los dos ya tiene el máximo de alianzas.';
    const clash = others(a).find(x => (atWar(s, a, x) && allied(s, b, x)) || (atWar(s, b, x) && allied(s, a, x)));
    return clash ? 'Uno está en guerra con un aliado del otro.' : null;
  }
  return 'Acuerdo desconocido.';
}

export function sign(s, a, b, kind, terms = {}) {
  const r = rel(s, a, b);
  if (kind === 'paz') {
    const loser = terms.winner ? (terms.winner === a ? b : a) : null;
    const moved = settle(s, a, b, terms.winner || null);
    r.war = null; r.truceUntil = s.turn + B.truce; r.treaty = null;
    r.trust = Math.max(r.trust, 25);
    s.calls = s.calls.filter(k => !((k.by === a && k.against === b) || (k.by === b && k.against === a)));
    if (loser) for (const o of others(terms.winner)) if (o !== loser && s.countries[o].alive) addTrust(s, terms.winner, o, -2 * moved.length);
    emit(s, 'paz', 'critica', 3, { who: [a, b], winner: terms.winner || null, moved });
    return;
  }
  if (kind === 'comercio') { r.trade = true; addTrust(s, a, b, 6); }
  else { r.treaty = kind; r.since = s.turn; addTrust(s, a, b, kind === 'alianza' ? 12 : 6); }
  emit(s, 'tratado', kind === 'comercio' ? 'economica' : 'diplomatica', 2, { who: [a, b], treaty: kind });
}

/* Romper un acuerdo tiene un precio proporcional a lo prometido */
export function breakTreaty(s, c, x, kind, quiet = false) {
  const r = rel(s, c, x), k = B.penalties[kind];
  if (kind === 'comercio') r.trade = false; else r.treaty = null;
  shame(s, c, k.reputation, x);
  addTrust(s, c, x, -k.trust);
  if (!quiet) emit(s, 'ruptura', 'diplomatica', kind === 'comercio' ? 1 : 2, { who: [c, x], treaty: kind });
}

/* Declaración de guerra. Si había tratado, es una traición; si se ataca el mismo turno, un ataque sorpresa. */
export function declareWar(s, c, x, { surprise = false } = {}) {
  const r = rel(s, c, x), helping = s.calls.some(k => k.to === c && k.against === x);
  const betrayed = r.treaty;
  if (r.treaty) breakTreaty(s, c, x, r.treaty, true);
  if (r.trade) r.trade = false;
  r.war = { since: s.turn, by: c };
  r.base = clamp(r.base - (betrayed ? B.grudge.betrayal : B.grudge.war), 0, 100);   // la memoria histórica no se borra
  addTrust(s, c, x, -B.penalties.war.trust);
  if (!helping) shame(s, c, B.penalties.war.reputation + (surprise ? B.penalties.surprise.reputation : 0), x);
  s.proposals = s.proposals.filter(p => relKey(p.from, p.to) !== relKey(c, x));
  emit(s, betrayed ? 'traicion' : 'guerra', betrayed ? 'critica' : 'militar', 3, { who: [c, x], treaty: betrayed, surprise, helping, prov: null });
  if (helping) {
    for (const k of s.calls) if (k.to === c && k.against === x) { addTrust(s, c, k.by, 15); rel(s, c, k.by).base = clamp(rel(s, c, k.by).base + B.grudge.help, 0, 100); emit(s, 'auxilio', 'diplomatica', 2, { who: [c, k.by, x] }); }
    s.calls = s.calls.filter(k => !(k.to === c && k.against === x));
    s.countries[c].reputation = clamp(s.countries[c].reputation + 3, 0, 100);
  } else {
    /* Los aliados del agredido reciben una petición de auxilio con plazo */
    for (const a of allies(s, x)) if (a !== c && !atWar(s, a, c)) {
      s.calls.push({ by: x, to: a, against: c, until: s.turn + B.callTurns });
      emit(s, 'llamada', 'critica', 3, { who: [x, c], against: c, by: x, until: s.turn + B.callTurns }, [a]);
    }
  }
}
export function warCheck(s, c, x) {
  if (c === x || !s.countries[x]?.alive) return 'Ese país no existe ya.';
  const r = rel(s, c, x);
  if (r.war) return 'Ya están en guerra.';
  if (s.turn < r.truceUntil) return `Hay tregua hasta el turno ${r.truceUntil}.`;
  return null;
}

/* Fin de turno: plazos, confianza, reputación e influencia */
export function diplomacyTick(s) {
  for (const k of s.calls.filter(k => s.turn >= k.until)) {
    if (!atWar(s, k.by, k.against) || !allied(s, k.by, k.to)) continue;
    shame(s, k.to, B.penalties.abandon.reputation, k.by);
    addTrust(s, k.to, k.by, -B.penalties.abandon.trust);
    rel(s, k.to, k.by).treaty = null;
    emit(s, 'abandono', 'diplomatica', 3, { who: [k.to, k.by, k.against] });
  }
  s.calls = s.calls.filter(k => s.turn < k.until && atWar(s, k.by, k.against));
  s.proposals = s.proposals.filter(p => s.turn < p.until && !treatyCheck(s, p.from, p.to, p.kind, p.terms));

  const ids = aliveIds(s);
  const threat = Object.fromEntries(ids.map(c => [c, foreignHeld(s, c).length]));
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i], b = ids[j], r = rel(s, a, b), ca = s.countries[a], cb = s.countries[b];
    if (r.war) { r.trust = Math.max(0, r.trust - 1); continue; }
    const target = clamp(r.base + (r.treaty === 'alianza' ? 22 : r.treaty === 'pacto' ? 10 : 0) + (r.trade ? 10 : 0)
      + (ca.reputation + cb.reputation - 120) * 0.25 - (threat[a] + threat[b]) * 1.5 + (ca.dev.dip + cb.dev.dip) * 2.5, 0, 100);
    const up = B.drift + (ca.dev.dip + cb.dev.dip) * T.trust;
    r.trust = Math.round((r.trust < target ? Math.min(target, r.trust + up) : Math.max(target, r.trust - B.drift)) * 10) / 10;
  }
  for (const c of ids) {
    const st = s.countries[c];
    st.reputation = Math.min(Math.max(st.reputation, B.reputation.start), st.reputation + B.reputation.recover);
    st.influence = Math.round((st.influence + influenceGain(s, c)) * 10) / 10;
    st.warTurns = others(c).some(x => atWar(s, c, x)) ? st.warTurns + 1 : Math.max(0, st.warTurns - 2);
    st.aidSent = 0;
  }
}
export function influenceGain(s, c) {
  const st = s.countries[c], I = B.influence;
  return Math.round((I.base + st.dev.dip * T.influence + allies(s, c).length * I.alianza + tradePartners(s, c).length * I.comercio + pacts(s, c).length * I.pacto) * (st.reputation / 60) * 10) / 10;
}

/* ───────── Mandos inmediatos: se aplican durante la planificación ───────── */
export function checkCommand(s, c, cmd) {
  if (s.over) return 'La partida ha terminado.';
  const st = s.countries[c];
  if (!st?.alive) return 'Tu país ha colapsado.';
  if (cmd.t === 'proponer') {
    const dup = s.proposals.some(p => p.from === c && p.to === cmd.to && p.kind === cmd.kind);
    return dup ? 'Ya hay una propuesta en estudio.' : treatyCheck(s, c, cmd.to, cmd.kind, cmd.terms);
  }
  if (cmd.t === 'responder') {
    const p = s.proposals.find(x => x.id === cmd.id);
    if (!p || p.to !== c) return 'La propuesta ya no está disponible.';
    return cmd.accept ? treatyCheck(s, p.from, p.to, p.kind, p.terms) : null;
  }
  if (cmd.t === 'ayuda') {
    if (!s.countries[cmd.to]?.alive || cmd.to === c) return 'Destino no válido.';
    if (atWar(s, c, cmd.to)) return 'No se envía ayuda a un enemigo.';
    if (st.aidSent >= B.aid.max) return `Máximo ${B.aid.max} envíos por turno.`;
    if (st.money - (cmd.reserved || 0) < aidAmount(c)) return 'No hay dinero disponible.';
    return null;
  }
  return 'Mando desconocido.';
}
export function applyCommand(s, c, cmd) {
  const err = checkCommand(s, c, cmd);
  if (err) return { ok: false, error: err };
  if (cmd.t === 'proponer') {
    const p = { id: s.nextId++, from: c, to: cmd.to, kind: cmd.kind, terms: cmd.terms || {}, until: s.turn + 2 };
    s.proposals.push(p);
    return { ok: true, proposal: p };
  }
  if (cmd.t === 'responder') {
    const p = s.proposals.find(x => x.id === cmd.id);
    s.proposals = s.proposals.filter(x => x !== p && !(relKey(x.from, x.to) === relKey(p.from, p.to) && x.kind === p.kind));
    if (cmd.accept) sign(s, p.from, p.to, p.kind, p.terms);
    else emit(s, 'rechazo', 'diplomatica', 1, { who: [p.to, p.from], treaty: p.kind, reason: cmd.reason || null }, [p.from, p.to]);
    return { ok: true, accepted: !!cmd.accept };
  }
  const n = aidAmount(c);
  s.countries[c].money = Math.round((s.countries[c].money - n) * 10) / 10;
  s.countries[cmd.to].money = Math.round((s.countries[cmd.to].money + n) * 10) / 10;
  s.countries[c].aidSent++;
  /* La gratitud depende de lo que la ayuda representa para quien la recibe */
  addTrust(s, c, cmd.to, Math.min(B.aid.trust * 1.5, B.aid.trust * n / aidAmount(cmd.to)));
  s.countries[c].influence += 1;
  emit(s, 'ayuda', 'economica', 1, { who: [c, cmd.to], n });
  return { ok: true };
}
