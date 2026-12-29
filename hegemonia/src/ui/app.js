/* Aplicación: conecta anfitrión, mapa, paneles y reloj. Traduce toques en órdenes; nunca aplica reglas. */
import { B, DIFFICULTIES } from '../datos/balance.js';
import { COUNTRIES, COUNTRY_IDS } from '../datos/paises.js';
import { PROVINCES } from '../datos/provincias.js';
import { N, ENDING, TREATY, headline } from '../datos/textos.js';
import * as M from '../motor/index.js';
import { Host } from '../partida/anfitrion.js';
import { evaluate } from '../ia/diplomatico.js';
import { MapView, mapAt, radius } from './mapa.js';
import { icon } from './iconos.js';
import * as V from './paneles.js';

const $ = id => document.getElementById(id);
const SAVE = 'hegemonia.partida.v1', PREFS = 'hegemonia.opciones.v2';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* sin almacenamiento: se juega igual */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* nada */ } } };

const u = { s: null, me: 'COL', host: null, sel: null, country: null, tab: 'provincia', draft: { kind: null, parts: {} }, allNews: false, tips: true, seen: 0, orders: [],
  opinion: (c, kind, terms) => evaluate(u.s, c, { from: u.me, to: c, kind, terms }),
  /* Provincias desde las que pueden salir tropas hacia la seleccionada */
  sources(kind) {
    const { s, me, sel } = u, used = M.budget(s, me, u.orders).used, free = p => s.provinces[p].troops - (used[p] || 0);
    const list = kind === 'atacar' ? M.NEIGHBORS[sel].filter(n => M.controller(s, n.id) === me).map(n => ({ from: n.id, sea: n.sea })) : Object.keys(M.reach(s, me, sel, M.moveRange(s, me))).filter(p => p !== sel).map(p => ({ from: p }));
    return list.map(x => ({ ...x, free: free(x.from) })).filter(x => x.free > 0).sort((a, b) => b.free - a.free || (a.from < b.from ? -1 : 1));
  } };
const opt = { difficulty: 'normal', seconds: B.seconds, turns: B.turns, activeRivals: COUNTRY_IDS.length, start: 'normales', variant: 0, goal: B.goal, ...store.get(PREFS) };
let preview = M.newGame({ humans: ['COL'] }), screen = 'inicio', timer = { left: 0, last: 0, paused: false, hold: false };

const map = new MapView($('mapa'), { onTap: pid => (screen === 'inicio' ? pid && choose(PROVINCES[pid].origin) : screen === 'juego' && select(pid)) });
window.HEGEMONIA = { u, map, M, radius, get timer() { return timer; } };   // para inspección y pruebas de navegador

/* ───────── Inicio ───────── */
const OPTIONS = [
  ['difficulty', 'Dificultad', Object.entries(DIFFICULTIES).map(([k, d]) => [k, d.name])],
  ['seconds', 'Tiempo por turno', [[60, '1 minuto'], [90, '1 min 30 s'], [120, '2 minutos'], [180, '3 minutos'], [0, 'Sin límite']]],
  ['turns', 'Duración', [[12, '12 turnos'], [20, '20 turnos'], [28, '28 turnos']]],
  ['activeRivals', 'Rivales con ambición', [[5, '5 vecinos'], [10, '10'], [COUNTRY_IDS.length, 'Todos']]],
  ['start', 'Recursos iniciales', [['escasos', 'Escasos'], ['normales', 'Normales'], ['abundantes', 'Abundantes']]],
  ['goal', 'Meta de hegemonía', [[55, '55 PH'], [70, '70 PH'], [85, '85 PH']]],
  ['variant', 'Personalidades de la IA', [[0, 'Clásicas'], ...Array.from({ length: 8 }, (_, i) => [i + 1, 'Reparto ' + (i + 1)])]]
];
function choose(c) { u.me = c; $('ficha').innerHTML = V.pickCard(preview, c); $('jugar').firstChild.textContent = `Gobernar ${N(c)}`; map.outline = M.HOME[c]; map.dirty = true; $('pais').value = c; }
function showStart() {
  screen = 'inicio'; document.body.dataset.screen = 'inicio'; map.outline = null; map.sel = null; map.targets = null; map.orders = [];
  $('final').hidden = true; $('inicio').hidden = false;
  $('pais').innerHTML = COUNTRY_IDS.map(c => `<option value="${c}">${N(c)}</option>`).join('');
  $('opciones').innerHTML = OPTIONS.map(([k, n, list]) => `<label><span>${n}</span><select id="op-${k}">${list.map(([v, t]) => `<option value="${v}" ${String(opt[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('') + `<p class="note" id="op-nota"></p>`;
  $('op-nota').textContent = DIFFICULTIES[opt.difficulty].hint;
  const sv = loadSaved(); $('seguir').hidden = !sv; if (sv) $('seguir').textContent = `Continuar con ${N(sv.state.config.humans[0])}, turno ${sv.state.turn}`;
  map.setMode('politico'); map.setState(preview, null); choose(u.me); pads(); map.focus(Object.keys(PROVINCES), 1.04, true);
}
function loadSaved() { const t = store.get(SAVE); if (!t) return null; try { return Host.load(JSON.stringify(t)); } catch { return null; } }
function begin(host) {
  u.host = host; u.s = host.state; u.me = host.state.config.humans[0]; u.orders = host.orders[u.me]; u.sel = M.CAPITAL[u.me]; u.country = null; u.tab = 'gobierno'; u.draft = { kind: null, parts: {} }; u.seen = 0;
  screen = 'juego'; document.body.dataset.screen = 'juego'; $('inicio').hidden = true; $('final').hidden = true;
  map.outline = null; map.setMode('politico'); map.setState(u.s, u.me); sheet(innerWidth >= 900);
  timer = { left: u.s.config.seconds, last: performance.now(), paused: false, hold: false }; alerts = []; showAlert();
  render();
  /* Encuadre inicial: tu país y los vecinos pequeños con frontera terrestre. Una isla se ve sola, con algo de mar alrededor */
  const next = [...new Set(M.HOME[u.me].flatMap(p => M.NEIGHBORS[p].filter(n => !n.sea).map(n => PROVINCES[n.id].origin)))].filter(c => c !== u.me && M.HOME[c].length < 9);
  map.focus([u.me, ...next].flatMap(c => M.HOME[c]), next.length ? 1.1 : 2);
  if (u.s.over) showEnd();
}

/* ───────── Selección y pintado ───────── */
function resetDraft() {
  u.more = false;  u.draft = { kind: null, parts: {} }; if (!u.sel) return;
  const mine = M.controller(u.s, u.sel) === u.me; u.draft.kind = mine ? 'mover' : 'atacar';
  if (!mine) { const src = u.sources('atacar'), landed = src.some(x => !x.sea); for (const x of src) u.draft.parts[x.from] = x.sea && landed ? 0 : Math.max(0, x.free - (x.from === M.CAPITAL[u.me] ? Math.ceil(x.free / 2) : 1)); }
}
function select(pid, { tab = null, fly = false } = {}) {
  u.sel = pid; u.country = null; resetDraft();
  if (pid) { u.tab = tab || 'provincia'; sheet(true); }
  render(); if (pid && fly) { pads(); map.focus([pid, ...M.NEIGHBORS[pid].filter(n => !n.sea).map(n => n.id)], 1.3); }
}
const VIEWS = { provincia: V.provinceView, pais: V.countryView, gobierno: V.governmentView, mundo: V.worldView, ordenes: V.ordersView };
function render() {
  if (screen !== 'juego') return;
  u.orders = u.host.orders[u.me] ?? []; const s = u.s, body = $('cuerpo'), key = u.tab + (u.tab === 'provincia' || u.tab === 'pais' ? (u.country ?? u.sel) : ''), top = body.dataset.key === key ? body.scrollTop : 0;
  $('recursos').innerHTML = V.topBar(u);
  body.innerHTML = VIEWS[u.tab](u); body.dataset.key = key; body.scrollTop = top;
  for (const b of $('pestanas').children) { b.classList.toggle('on', b.dataset.tab === u.tab); b.setAttribute('aria-selected', b.dataset.tab === u.tab); }
  $('n-ordenes').textContent = u.orders.length || '';
  const news = $('avisos-lista'); news.innerHTML = V.newsView(u); $('todo').textContent = u.allNews ? 'Solo lo relevante' : 'Todo el continente';
  const pend = s.proposals.filter(p => p.to === u.me).length + s.calls.filter(k => k.to === u.me).length; $('n-avisos').textContent = pend || '';
  const urgent = s.log.filter(e => e.turn >= s.turn - 1 && V.relevant(s, u.me, e)).sort((a, b) => (b.kind === 'oferta' || b.kind === 'llamada') - (a.kind === 'oferta' || a.kind === 'llamada') || b.who?.includes(u.me) - a.who?.includes(u.me) || b.imp - a.imp || b.id - a.id)[0];
  $('ultimo').textContent = urgent ? headline(urgent, u.me).title : 'Sin novedades en el frente';
  map.sel = u.sel; map.orders = u.orders; map.targets = null;
  if (u.sel && u.tab === 'provincia' && M.controller(s, u.sel) === u.me) map.targets = Object.fromEntries(M.NEIGHBORS[u.sel].filter(n => M.atWar(s, u.me, M.controller(s, n.id))).map(n => [n.id, 'ataque']));
  map.dirty = true; banner();
}
function sheet(open) { document.body.classList.toggle('abierto', open); pads(); }
/* Espacio del mapa que tapan los paneles: la cámara centra en lo que queda libre */
function pads() {
  const wide = innerWidth >= 900, r = id => $(id).getBoundingClientRect();
  if (screen === 'inicio') map.pad = wide ? { l: r('inicio').width + 10, r: 10, t: 10, b: 10 } : { l: 6, r: 6, t: r('portada').bottom + 4, b: Math.max(0, innerHeight - r('eleccion').top) + 4 };
  else map.pad = wide ? { l: r('avisos').right + 10, r: innerWidth - r('panel').left + 10, t: Math.max(r('barra').bottom, r('aviso-meta').bottom) + 8, b: 14 } : { l: 8, r: 8, t: Math.max(r('ticker').bottom, r('aviso-meta').bottom) + 6, b: innerHeight - r('panel').top + 6 };
}
let toastId; function toast(t, bad = false) { const e = $('toast'); e.textContent = t; e.className = bad ? 'bad on' : 'on'; clearTimeout(toastId); toastId = setTimeout(() => (e.className = ''), 3200); }
const save = () => (u.s.over ? store.del(SAVE) : store.set(SAVE, u.host.save()));
function order(o) {
  const r = u.host.addOrder(u.me, o); if (!r.ok) { toast(r.error, true); return false; }
  u.orders = u.host.orders[u.me]; save(); return true;
}
function commit(kind) {
  const parts = Object.entries(u.draft.parts).filter(([, n]) => n > 0), foe = M.controller(u.s, u.sel), before = [...u.orders];
  if (kind === 'atacar' && !M.atWar(u.s, u.me, foe) && !u.orders.some(o => o.t === 'guerra' && o.target === foe) && !order({ t: 'guerra', target: foe })) return;
  for (const [from, n] of parts) if (!order({ t: kind, from, to: u.sel, n })) { u.host.orders[u.me] = before; render(); return; }
  toast(kind === 'atacar' ? 'Ataque ordenado. Se resuelve al terminar el turno.' : 'Movimiento ordenado.'); resetDraft(); u.draft.parts = {}; render();
}

/* ───────── Turno ───────── */
function endTurn() {
  if (screen !== 'juego' || u.s.over || timer.hold) return;
  if (!u.host.finish(u.me)) return;
  const { events } = u.host.resolve(); u.s = u.host.state; u.orders = u.host.orders[u.me] ?? [];
  timer.left = u.s.config.seconds; timer.last = performance.now(); save();
  map.setState(u.s, u.me, { events }); resetDraft(); render();
  if (u.s.over) return setTimeout(showEnd, map.calm ? 0 : 1900);
  /* Alguien está por ganar: el reloj espera a que se lea la alerta. Se avisa al llegar a la meta y otra vez en el último turno */
  alerts = M.claimants(u.s).filter(k => k.left === 1 || events.some(e => e.kind === 'aspirante' && e.who[0] === k.c)).map(k => k.c).sort((a, b) => (a === u.me) - (b === u.me));
  if (alerts.length) { timer.hold = true; setTimeout(showAlert, map.calm ? 0 : 900); }
  const fell = events.filter(e => e.kind === 'aspirante_cae').map(e => headline(e, u.me).title);
  const mine = events.filter(e => e.kind === 'batalla' && e.who.includes(u.me)), lost = mine.filter(e => e.defender === u.me && e.win).length, won = mine.filter(e => e.attacker === u.me && e.win).length;
  if (lost || won || fell.length) toast([...fell, won && `Conquistas: ${won}`, lost && `Provincias perdidas: ${lost}`].filter(Boolean).join(' · '), !!lost);
}
setInterval(() => {
  const now = performance.now(), dt = (now - timer.last) / 1000; timer.last = now;
  if (screen !== 'juego' || !u.s || u.s.over) return;
  const free = !u.s.config.seconds, el = $('reloj');
  if (!free && !timer.paused && !timer.hold && !document.hidden) timer.left -= Math.min(dt, 1.5);
  el.querySelector('b').textContent = free ? '∞' : clock(Math.max(0, Math.ceil(timer.left))); el.classList.toggle('prisa', !free && timer.left <= 10 && !timer.paused);
  $('gasto').style.width = free ? '100%' : Math.max(0, 100 * timer.left / u.s.config.seconds) + '%';
  if (!free && timer.left <= 0) { toast('Se acabó el tiempo: el turno termina con tus órdenes.'); endTurn(); }
}, 200);
const clock = t => (t < 60 ? String(t) : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
function pause(v = !timer.paused) { timer.paused = v; $('pausa').innerHTML = icon(v ? 'sigue' : 'pausa'); $('pausa').setAttribute('aria-label', v ? 'Reanudar el reloj' : 'Pausar el reloj'); document.body.classList.toggle('pausa', v); }

/* ───────── Alerta de hegemonía ───────── */
let alerts = [];
function showAlert() {
  const c = alerts[0], el = $('alerta'), open = !!c && screen === 'juego' && c in u.s.claims;
  el.hidden = !open; timer.hold = open; timer.last = performance.now(); document.body.classList.toggle('espera', open);
  for (const x of document.body.children) if (x !== el && x.id !== 'toast') x.inert = open;       // solo se puede tocar la alerta
  if (!open) return;
  $('alerta-caja').innerHTML = V.claimAlert(u, c); el.classList.toggle('mia', c === u.me); $('alerta-caja').scrollTop = 0; el.querySelector('footer button').focus({ preventScroll: true });
}
function banner() {
  const b = V.claimBanner(u), el = $('aviso-meta'); el.hidden = !b; document.body.classList.toggle('meta', !!b);
  if (b) { el.innerHTML = b.html; el.dataset.c = b.c; el.className = b.mine ? 'mia' : b.last ? 'ultima' : ''; }
}

/* ───────── Final: la historia de la partida sobre el mapa ───────── */
let replay = null;
function showEnd() {
  const s = u.s, o = s.over, won = o.winner === u.me, table = M.ranking(s); screen = 'final'; document.body.dataset.screen = 'final'; store.del(SAVE);
  $('final').hidden = false; map.pad = { l: innerWidth >= 900 ? 420 : 8, r: 10, t: 10, b: innerWidth >= 900 ? 10 : innerHeight * 0.52 };
  const pos = table.findIndex(r => r.c === u.me) + 1, wars = s.log.filter(e => e.kind === 'batalla' && e.win && e.attacker === u.me).length;
  $('final-texto').innerHTML = `<h1>${won ? `${N(u.me)} alcanza la hegemonía` : o.how === 'derrota' ? `${N(u.me)} sale del mapa` : `Gana ${N(o.winner)}`}</h1><p>${ENDING[o.how]} ${won ? 'Se decreta feriado continental.' : pos ? `Terminaste en el puesto ${pos} con ${table[pos - 1].ph} PH y ${wars} ${wars === 1 ? 'conquista' : 'conquistas'}.` : ''}</p>
    <div class="rank">${table.slice(0, 6).map((r, i) => `<div class="${r.c === u.me ? 'me' : ''}"><span>${i + 1}</span><i class="sw" style="background:${COUNTRIES[r.c].color}"></i><b>${N(r.c)}</b><i>${r.ph} PH</i></div>`).join('')}</div>`;
  const sl = $('linea'); sl.max = o.turn; sl.value = 0; map.sel = null; map.targets = null; map.orders = []; map.setMode('politico'); map.focus(Object.keys(PROVINCES), 1.04); playHistory();
}
function historyAt(t) { $('linea').value = t; $('linea-n').textContent = t ? `Turno ${t}` : 'Inicio'; map.battles = []; map.setState(mapAt(u.s, +t), u.me, { events: u.s.log.filter(e => e.turn === +t) }); }
function playHistory() { clearInterval(replay); let t = 0; historyAt(0); replay = setInterval(() => { if (++t > u.s.over.turn || screen !== 'final') return clearInterval(replay); historyAt(t); }, 1100); }

/* ───────── Eventos ───────── */
let armed = null;
const ACT = {
  tab(d) { if (innerWidth < 900 && u.tab === d.tab && document.body.classList.contains('abierto')) sheet(false); else { u.tab = d.tab; sheet(true); } document.body.classList.remove('leyendo'); render(); },
  sel(d) { document.body.classList.remove('leyendo'); select(d.p, { fly: true }); },
  country(d) { document.body.classList.remove('leyendo'); u.sel = M.controlled(u.s, d.c)[0] ? (M.holdsCapital(u.s, d.c) ? M.CAPITAL[d.c] : M.controlled(u.s, d.c)[0]) : u.sel; u.country = d.c; u.tab = 'pais'; resetDraft(); sheet(true); render(); const l = M.controlled(u.s, d.c); if (l.length) map.focus(l, 1.5); },
  home() { const l = M.controlled(u.s, u.me); if (l.length) { pads(); map.focus(l, 1.3); } },
  order(d) { if (order(JSON.parse(decodeURIComponent(d.o)))) { resetDraft(); render(); } },
  cancel(d) { const bad = u.host.removeOrder(u.me, +d.i); if (bad.length) toast('También se cancelaron órdenes que dependían de esa.'); save(); resetDraft(); render(); },
  step(d) { const x = u.sources(u.draft.kind).find(k => k.from === d.from), n = u.draft.parts; n[d.from] = Math.max(0, Math.min(x.free, (n[d.from] || 0) + +d.d)); render(); },
  commit(d) { commit(d.kind); }, more() { u.more = true; render(); },
  propose(d) {
    const r = u.host.command(u.me, { t: 'proponer', to: d.to, kind: d.kind, terms: d.kind === 'paz' ? { winner: d.w || null } : {} });
    if (!r.ok) return toast(r.error, true);
    const why = r.verdict && [...r.verdict.factors].sort((a, b) => a[1] - b[1])[0];
    toast(r.accepted ? `${N(d.to)} acepta: ${TREATY[d.kind]}.` : `${N(d.to)} no acepta.${why && why[1] < 0 ? ` Lo que más pesó: ${why[0].toLowerCase()}.` : ''}`, !r.accepted); refresh();
  },
  answer(d) { const r = u.host.command(u.me, { t: 'responder', id: +d.id, accept: !!d.yes }); if (!r.ok) toast(r.error, true); else toast(d.yes ? 'Acuerdo firmado.' : 'Oferta rechazada.'); refresh(); },
  aid(d) { const r = u.host.command(u.me, { t: 'ayuda', to: d.to }); toast(r.ok ? `Ayuda enviada a ${N(d.to)}.` : r.error, !r.ok); refresh(); },
  end: endTurn, pause: () => pause(), zoomin: () => map.zoom(1.5), zoomout: () => map.zoom(1 / 1.5),
  layer() { const m = map.mode === 'politico' ? 'relaciones' : 'politico'; map.setMode(m); $('leyenda').hidden = m === 'politico'; $('capas').classList.toggle('on', m !== 'politico'); },
  news() { document.body.classList.toggle('leyendo'); }, allnews() { u.allNews = !u.allNews; render(); }, notips() { u.tips = false; render(); },
  alert(d) { alerts = [d.c]; showAlert(); }, alertok() { alerts.shift(); showAlert(); }, alertgo(d) { alerts.shift(); showAlert(); if (!alerts.length) ACT.country(d); },
  play() { store.set(PREFS, opt); begin(Host.create({ humans: [u.me], ...opt })); save(); },
  resume() { const h = loadSaved(); if (h) begin(h); }, again() { clearInterval(replay); showStart(); }, replay: playHistory,
  menu() { $('menu').hidden = !$('menu').hidden; }, quit() { $('menu').hidden = true; showStart(); }
};
function refresh() { u.s = u.host.state; map.setState(u.s, u.me); save(); resetDraft(); render(); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) { if (!$('menu').hidden) $('menu').hidden = true; return; }
  if (b.disabled) return;
  if (b.dataset.confirm && armed !== b) { armed = b; b.classList.add('armed'); b.firstElementChild.textContent = b.dataset.confirm; setTimeout(() => { if (armed === b) { armed = null; if (b.isConnected) render(); } }, 4000); return; }
  armed = null; ACT[b.dataset.act]?.(b.dataset);
});
$('opciones').addEventListener('change', e => { const k = e.target.id.slice(3), v = e.target.value; opt[k] = isNaN(v) ? v : +v; store.set(PREFS, opt); $('op-nota').textContent = DIFFICULTIES[opt.difficulty].hint; });
$('pais').addEventListener('change', e => choose(e.target.value));
$('linea').addEventListener('input', e => { clearInterval(replay); historyAt(+e.target.value); });
addEventListener('resize', () => { pads(); if (screen === 'inicio') map.focus(Object.keys(PROVINCES), 1.04, true); });
addEventListener('keydown', e => {
  if (timer.hold) { if (e.key === 'Escape' && !$('alerta').hidden) ACT.alertok(); return; }
  if (e.target.matches('input,select') || screen !== 'juego' || e.ctrlKey || e.metaKey) return;
  const tabs = ['provincia', 'pais', 'gobierno', 'mundo', 'ordenes'];
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); pause(); } else if (e.key === 'Escape') select(null); else if (e.key === '+') map.zoom(1.4); else if (e.key === '-') map.zoom(1 / 1.4);
  else if (tabs[+e.key - 1]) ACT.tab({ tab: tabs[+e.key - 1] }); else if (e.key.toLowerCase() === 't') endTurn(); else if (e.key.toLowerCase() === 'r') ACT.layer();
});
for (const el of document.querySelectorAll('[data-i]')) if (!el.dataset.act || el.dataset.i.length > 2) el.insertAdjacentHTML('afterbegin', icon(el.dataset.i));
document.fonts?.ready.then(() => (map.dirty = true));
showStart();
