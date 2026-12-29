/* Paneles: convierten el estado en HTML. No calculan reglas: todas las cifras vienen del motor. */
import { B, PERSONALITIES } from '../datos/balance.js';
import { COUNTRIES, COUNTRY_LIST } from '../datos/paises.js';
import { PROVINCES, KEYS } from '../datos/provincias.js';
import { N, AREA, TERRAIN, TAG, STATUS, HOW, OBJECTIVE, STOP, TREATY, TIPS, headline, peaceTerms } from '../datos/textos.js';
import * as M from '../motor/index.js';
import { icon } from './iconos.js';

export const nf = (v, d = 0) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d).replace('.', ',');
const sg = (v, d = 0) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d).replace('.', ',');
const flag = c => `<i class="sw" style="background:${COUNTRIES[c].color}"></i>`;
const pips = (n, max) => `<span class="pips" aria-label="${n} de ${max}">${Array.from({ length: max }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</span>`;
const btn = (act, label, { cls = '', data = {}, off = null, sub = '', confirm = '' } = {}) =>
  `<button class="b ${cls}" data-act="${act}" ${Object.entries(data).map(([k, v]) => `data-${k}="${v}"`).join(' ')} ${off ? `disabled title="${off}"` : ''} ${confirm ? `data-confirm="${confirm}"` : ''}><span>${label}</span>${off || sub ? `<small>${off || sub}</small>` : ''}</button>`;
const row = (k, v, cls = '') => `<div class="row ${cls}"><span>${k}</span><b>${v}</b></div>`;
const costText = k => [k.money > 0 && `${nf(k.money)} dinero`, k.res > 0 && `${nf(k.res)} ${k.res === 1 ? 'recurso' : 'recursos'}`, k.cap > 0 && `${k.cap} industria`].filter(Boolean).join(' · ');
const bar = (pct, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;

/* ───────── Barra superior ───────── */
export function topBar(u) {
  const { s, me } = u, b = M.budget(s, me, u.orders), r = M.economyReport(s, me), cap = M.capacity(s, me);
  return `<button class="who" data-act="home" aria-label="Centrar en ${N(me)}">${flag(me)}<span>${N(me)}</span></button>
  <div class="st" title="Dinero disponible tras tus órdenes e ingreso neto por turno">${icon('dinero')}<b>${nf(b.money)}</b><small class="${r.net < 0 ? 'bad' : ''}">${sg(r.net)}</small></div>
  <div class="st" title="Recursos disponibles y producción por turno">${icon('recursos')}<b>${nf(b.res)}</b><small>${sg(r.res)}</small></div>
  <div class="st" title="Capacidad industrial libre este turno">${icon('industria')}<b>${b.cap}</b><small>/${cap}</small></div>
  <div class="st turn" title="Turno actual"><span>Turno</span><b>${s.turn}</b><small>/${s.config.turns}</small></div>`;
}

/* ───────── Provincia ───────── */
export function provinceView(u) {
  const { s, me, sel } = u;
  if (!sel) return `<div class="empty">${icon('mundo')}<h2>Toca una provincia</h2><p>Verás a quién pertenece, qué produce y qué puedes hacer con ella.</p></div>`;
  const p = PROVINCES[sel], v = s.provinces[sel], c = M.controller(s, sel), st = M.provinceStatus(s, sel), legal = M.legalStatus(s, sel);
  const yieldNow = p.eco * M.provinceYield(s, sel), d = M.defensePower(s, sel);
  const threat = M.NEIGHBORS[sel].filter(n => M.atWar(s, c, M.controller(s, n.id)));
  return `<header class="ph" style="--c:${COUNTRIES[c].color}"><h2>${p.name}</h2>
    <p>${legal === 'nacional' ? `${N(c)}` : `Origen: ${N(p.origin)} · la controla ${N(c)}`}</p>
    <span class="tag ${st}">${STATUS[st].name}</span>${st === 'disputado' && legal !== 'nacional' ? `<span class="tag ${legal}">${STATUS[legal].name}</span>` : ''}</header>
  ${KEYS[sel] ? `<p class="key">${icon('llave')}<span><b>Llave del continente:</b> ${KEYS[sel]}</span></p>` : ''}
  ${c === me ? ownActions(u) : foreignActions(u, c)}
  <section><h3>Datos del territorio</h3><div class="facts">
    ${row('Economía', `${nf(yieldNow, 1)} de ${p.eco} por turno`)}${row('Recursos', `${p.resKind}, ${nf(p.res * M.provinceYield(s, sel) * B.resYield, 1)} por turno`)}
    ${row('Industria', p.ind || 'Sin industria')}${row('Infraestructura', `Fortificación ${v.fort} de ${B.fort.max}`)}
    ${row('Terreno', `${TERRAIN[p.terrain]}, defensa ×${nf(B.terrain[p.terrain], 2)}`)}${row('Presencia militar', `${v.troops} ${v.troops === 1 ? 'división' : 'divisiones'}${d.militia ? ` + milicia ${nf(d.militia, 1)}` : ''}`)}
    ${row('Poder defensivo', nf(d.power, 1))}${row('Atrincheramiento', v.entrench ? `+${v.entrench * B.entrench.bonus * 100} %` : 'Ninguno')}
    ${row('Importancia', p.tags.map(t => TAG[t]).join(', ') || 'Sin rasgos especiales')}${threat.length ? row('Enemigos al lado', threat.map(n => PROVINCES[n.id].name).join(', '), 'bad') : ''}
  </div><p class="note">${STATUS[st].does}${v.occupier && v.resistance ? ' <b class="bad">Hay resistencia: falta guarnición.</b>' : ''}</p></section>
  <section><h3>Historial de control</h3><ol class="hist"><li><b>Inicio</b> ${flag(p.origin)} ${N(p.origin)}</li>${v.history.map(h => `<li><b>Turno ${h.turn}</b> ${flag(h.by)} ${HOW[h.how]} ${N(h.by)}</li>`).join('')}</ol></section>`;
}

function stepper(from, n, max) {
  return `<div class="stp"><button data-act="step" data-from="${from}" data-d="-1" ${n <= 0 ? 'disabled' : ''} aria-label="Una menos">${icon('menos')}</button><b>${n}</b><button data-act="step" data-from="${from}" data-d="1" ${n >= max ? 'disabled' : ''} aria-label="Una más">${icon('mas')}</button><button class="all" data-act="step" data-from="${from}" data-d="${n >= max ? -999 : 999}">${n >= max ? 'Nada' : 'Todas'}</button></div>`;
}
/* Mismo gesto para atacar y para reforzar: tocas el destino y eliges de dónde salen las tropas */
function composer(u, kind) {
  const src = u.sources(kind);
  if (!src.length) return `<p class="note">${kind === 'atacar' ? 'No tienes provincias vecinas a esta.' : 'No hay tropas propias a su alcance.'}</p>`;
  const cut = u.more ? 99 : 5;
  return `<div class="src">${src.slice(0, cut).map(x => `<div><span>${PROVINCES[x.from].name}<small>${x.free} ${x.free === 1 ? 'libre' : 'libres'}${x.sea ? ' · desembarco' : ''}</small></span>${stepper(x.from, u.draft.parts[x.from] || 0, x.free)}</div>`).join('')}${src.length > cut ? `<button class="b" data-act="more"><span>Ver las ${src.length} provincias</span></button>` : ''}</div>`;
}

function ownActions(u) {
  const { s, me, sel, orders } = u, v = s.provinces[sel], cap = M.budget(s, me, orders), occ = v.occupier === me;
  const try_ = o => M.checkOrder(s, me, o, orders);
  const rec = n => btn('order', `Reclutar ${n}`, { data: { o: enc({ t: 'reclutar', prov: sel, n }) }, off: try_({ t: 'reclutar', prov: sel, n }), sub: costText(M.orderCost(s, me, { t: 'reclutar', n })) });
  const sum = Object.values(u.draft.parts).reduce((a, n) => a + n, 0);
  const targets = M.NEIGHBORS[sel].filter(n => M.controller(s, n.id) !== me);
  const annexWhy = occ ? try_({ t: 'anexionar', prov: sel }) : null;
  return `<section>${occ ? `<h3>Ocupación</h3>${row('Guarnición necesaria', `${M.garrisonNeed(sel)} (tienes ${v.troops})`, v.troops < M.garrisonNeed(sel) ? 'bad' : '')}
    <div class="acts">${btn('order', 'Anexionar', { cls: 'main', data: { o: enc({ t: 'anexionar', prov: sel }) }, off: annexWhy, sub: `${M.annexCost(sel)} dinero · baja tu reputación` })}</div>`
    : `<div class="acts">${rec(1)}${rec(Math.max(2, Math.min(5, cap.cap)))}${btn('order', 'Fortificar', { data: { o: enc({ t: 'fortificar', prov: sel }) }, off: try_({ t: 'fortificar', prov: sel }), sub: costText(B.fort) })}</div>`}</section>
  <section><h3>Traer tropas aquí</h3>${composer(u, 'mover')}${sum ? `<div class="acts">${btn('commit', `Mover ${sum} ${sum === 1 ? 'división' : 'divisiones'}`, { cls: 'main', data: { kind: 'mover' } })}</div>` : ''}</section>
  ${targets.length ? `<section><h3>Provincias extranjeras vecinas</h3><div class="chips">${targets.map(n => `<button class="chip ${M.atWar(s, me, M.controller(s, n.id)) ? 'war' : ''}" data-act="sel" data-p="${n.id}">${flag(M.controller(s, n.id))}${PROVINCES[n.id].name} <b>${s.provinces[n.id].troops}</b></button>`).join('')}</div></section>` : ''}`;
}

/* Porcentaje de éxito, siempre calculado sobre todo lo que ataca ese turno la misma provincia */
export const pc = v => Math.round(100 * v) + ' %';
const tone = v => (v >= 0.7 ? 'win' : v >= 0.35 ? 'even' : 'lose');
const divs = n => `${n} ${n === 1 ? 'división' : 'divisiones'}`;
export function joinParts(orders, to, more = []) {
  const sum = {};
  for (const { from, n } of [...orders.filter(o => o.t === 'atacar' && o.to === to), ...more]) sum[from] = (sum[from] || 0) + n;
  return Object.entries(sum).map(([from, n]) => ({ from, n }));
}

function foreignActions(u, foe) {
  const { s, me, sel, orders } = u, src = u.sources('atacar'), ally = M.allied(s, me, foe), war = M.atWar(s, me, foe), declared = orders.some(o => o.t === 'guerra' && o.target === foe);
  if (!src.length) return `<section><div class="acts">${btn('tab', `Tratar con ${N(foe)}`, { data: { tab: 'pais' } })}</div></section>`;
  const parts = Object.entries(u.draft.parts).filter(([, n]) => n > 0).map(([from, n]) => ({ from, n })), n = parts.reduce((a, p) => a + p.n, 0);
  const truce = !war && M.warCheck(s, me, foe), treaty = M.rel(s, me, foe).treaty;
  let fc = '';
  if (n) {
    const f = M.odds(s, me, sel, joinParts(orders, sel, parts)), sent = f.attack.troops, extra = sent - n, big = Math.max(f.attack.power, f.defense.power), sup = M.attackSupply;
    const why = [f.attack.factors.flanqueo > 1 && `flanqueo ×${nf(f.attack.factors.flanqueo, 2)}`, f.attack.factors.desembarco && 'desembarco penalizado', f.attack.factors.aislado && 'tropas aisladas de la capital', f.surprise && 'sorpresa: sin trincheras', f.defense.helpers.length && `apoyo de ${f.defense.helpers.map(N).join(', ')}`].filter(Boolean);
    const pct = pc(f.odds), them = N(foe);
    const risk = f.win
      ? f.need > f.max ? `${them} no tiene a su alcance tropas para impedirlo.` : `Falla si ${them} lleva ahí ${divs(f.need)} o más este turno. Tiene ${f.max} a su alcance${f.first ? ' y es la frontera que más le aprietas' : ', pero otra frontera le urge más'}.`
      : f.hopeless ? 'Ni vacía caería con esta fuerza.' : `Solo sale bien si ${them} retira de ahí ${divs(-f.need)} o más.`;
    fc = `<div class="fc ${tone(f.odds)}"><div class="pct"><b>${pct}</b><span>de éxito</span></div><p class="risk">${risk}</p>
      <div class="duel"><span>Ataque</span>${bar(100 * f.attack.power / big, 'atk')}<b>${nf(f.attack.power, 1)}</b><span>Defensa</span>${bar(100 * f.defense.power / big, 'def')}<b>${nf(f.defense.power, 1)}</b></div>
      <h4>${f.win ? `Si no mueve nada: victoria, quedan ${f.attackersLeft} de ${sent}` : `Si no mueve nada: derrota, vuelven ${f.attackersLeft} de ${sent}`}</h4>
      <p>${why.length ? (why.join(', ') + '. ').replace(/^./, x => x.toUpperCase()) : ''}${extra ? `Cuenta también ${divs(extra)} que ya ordenaste. ` : ''}No hay dados: el porcentaje mide si el rival refuerza a tiempo.</p></div>
      <div class="acts">${btn('commit', war || declared ? 'Ordenar ataque' : treaty ? 'Traicionar y atacar' : 'Declarar la guerra y atacar', { cls: 'war', data: { kind: 'atacar' }, off: truce || null, sub: `${parts.reduce((a, p) => a + sup(p.n), 0)} recursos`, confirm: war || declared ? '' : treaty ? `¿Romper la ${TREATY[treaty]}? Confirmar, ${pct} de éxito` : `¿Guerra con ${them}? Confirmar, ${pct} de éxito` })}</div>`;
  }
  return `<section><h3>${war ? 'Atacar desde' : ally ? 'Es tu aliado. Atacar desde' : 'Atacar desde'}</h3>${composer(u, 'atacar')}${fc}</section>`;
}
export const enc = o => encodeURIComponent(JSON.stringify(o));

/* ───────── País ───────── */
export function countryView(u) {
  const { s, me } = u, c = u.country ?? (u.sel ? M.controller(s, u.sel) : me), k = COUNTRIES[c], st = s.countries[c];
  if (!st.alive) return `<header class="ph" style="--c:${k.color}"><h2>${k.name}</h2><p>Sin territorio. Su gobierno sigue en el exilio.</p></header>`;
  const r = M.economyReport(s, c), t = M.territory(s, c, M.HOME[c], M.km2), sc = M.scoreOf(s, c), pos = M.ranking(s).findIndex(x => x.c === c) + 1, ai = st.ai;
  return `<header class="ph" style="--c:${k.color}"><h2>${k.name}</h2><p>«${k.motto}»</p></header>
  ${c !== me ? diplomacy(u, c) : ''}
  <section><h3>Situación</h3><div class="facts">${row('Hegemonía', `${sc.total} PH, puesto ${pos}`)}${row('Ingresos', `${nf(r.gross)} por turno`)}${row('Ejército', `${r.troops} divisiones`)}
    ${row('Estabilidad', `${r.stability} %`, r.stability < 60 ? 'bad' : '')}${row('Reputación', `${nf(st.reputation)} de 100`)}${row('Influencia', `${nf(st.influence)} (${sg(M.influenceGain(s, c), 1)})`)}</div>
    <div class="devs">${B.areas.map(a => `<div>${icon(a)}<span>${AREA[a].name}</span>${pips(st.dev[a], B.maxLevel)}</div>`).join('')}</div></section>
  <section><h3>Territorio</h3>${territoryBar(t)}</section>
  <section><h3>Relaciones</h3>${relationsOf(s, c, me)}</section>
  <section><p class="blurb">${k.blurb}</p>${ai ? `<p class="note"><b>Gobierno ${PERSONALITIES[ai.personality].name.toLowerCase()}${ai.active ? '' : ', neutral en esta partida'}.</b> ${PERSONALITIES[ai.personality].hint}</p>` : ''}</section>`;
}
function territoryBar(t) {
  return `<div class="terr"><i style="flex:${t.homePct}" class="own"></i>${t.lostPct ? `<i style="flex:${t.lostPct}" class="lost"></i>` : ''}${t.annexedPct ? `<i style="flex:${t.annexedPct}" class="ann"></i>` : ''}${t.occupiedPct ? `<i style="flex:${t.occupiedPct}" class="occ"></i>` : ''}</div>
  <div class="facts">${row('Nacional controlado', nf(t.homePct) + ' %')}${row('Nacional perdido', nf(t.lostPct) + ' %', t.lostPct ? 'bad' : '')}${row('Anexionado', nf(t.annexedPct) + ' %')}${row('Ocupado', nf(t.occupiedPct) + ' %')}</div>`;
}
function relationsOf(s, c, me) {
  const g = { 'En guerra con': M.enemies(s, c), Aliados: M.allies(s, c), Pactos: M.pacts(s, c), Comercio: M.tradePartners(s, c) };
  const out = Object.entries(g).filter(([, l]) => l.length).map(([k, l]) => `<div class="rels"><span>${k}</span><div class="chips">${l.map(x => `<button class="chip ${k === 'En guerra con' ? 'war' : ''}" data-act="country" data-c="${x}">${flag(x)}${x === me ? 'Tú' : N(x)}</button>`).join('')}</div></div>`).join('');
  return out || '<p class="note">Sin acuerdos ni guerras.</p>';
}
const mood = v => (v >= 0 ? ['Aceptaría', 'ok'] : v > -10 ? ['Le falta poco', 'mid'] : ['Diría que no', 'no']);
function diplomacy(u, c) {
  const { s, me, orders } = u, r = M.rel(s, me, c), inbox = s.proposals.filter(p => p.from === c && p.to === me), calls = s.calls.filter(k => k.to === me && (k.by === c || k.against === c));
  const ask = (kind, label, terms = {}) => {
    const err = M.checkCommand(s, me, { t: 'proponer', to: c, kind, terms }), v = err ? null : u.opinion(c, kind, terms), m = v && mood(v.score);
    return `<div class="ask">${btn('propose', label, { data: { to: c, kind, w: terms.winner || '' }, off: err })}${m ? `<em class="${m[1]}">${m[0]}</em>` : ''}</div>`;
  };
  const state = r.war ? ['En guerra', 'war'] : r.treaty ? [TREATY[r.treaty][0].toUpperCase() + TREATY[r.treaty].slice(1), 'ok'] : s.turn < r.truceUntil ? [`Tregua hasta el turno ${r.truceUntil}`, ''] : ['Sin acuerdo de seguridad', ''];
  const declared = orders.some(o => o.t === 'guerra' && o.target === c);
  return `<section><div class="trust"><span>Confianza</span>${bar(r.trust, r.trust < 36 ? 'bad' : r.trust >= 64 ? 'ok' : '')}<b>${nf(r.trust)}</b></div><p class="state ${state[1]}">${state[0]}${r.trade ? ' · Tratado comercial' : ''}</p>
  ${inbox.map(p => `<div class="offer"><b>${headline({ kind: 'oferta', id: p.id, who: [c, me], treaty: p.kind, terms: p.terms }, me).title}</b>${p.kind === 'paz' ? `<p>${peaceTerms(p.terms, me, c)}</p>` : ''}<div class="acts">${btn('answer', 'Aceptar', { cls: 'main', data: { id: p.id, yes: 1 } })}${btn('answer', 'Rechazar', { data: { id: p.id } })}</div></div>`).join('')}
  ${calls.map(k => (k.against === c && !declared ? btn('order', `Acudir en auxilio de ${N(k.by)}`, { cls: 'war', data: { o: enc({ t: 'guerra', target: c }) }, off: M.checkOrder(s, me, { t: 'guerra', target: c }, orders), sub: 'Declara la guerra sin coste de reputación' }) : '')).join('')}
  ${r.war ? `${ask('paz', 'Proponer paz blanca')}${M.occupiedBetween(s, me, c).length ? ask('paz', 'Paz quedándote lo ocupado', { winner: me }) : ''}${M.occupiedBetween(s, c, me).length ? ask('paz', 'Rendición: ceder lo ocupado', { winner: c }) : ''}`
    : `${r.trade ? '' : ask('comercio', 'Tratado comercial')}${r.treaty ? '' : ask('pacto', 'Pacto de no agresión')}${r.treaty === 'alianza' ? '' : ask('alianza', 'Alianza')}
    ${btn('aid', 'Enviar ayuda', { data: { to: c }, off: M.checkCommand(s, me, { t: 'ayuda', to: c, reserved: s.countries[me].money - M.budget(s, me, orders).money }), sub: `${M.aidAmount(me)} dinero, sube la confianza` })}
    <div class="acts">${r.treaty ? btn('order', `Romper ${r.treaty === 'alianza' ? 'alianza' : 'pacto'}`, { data: { o: enc({ t: 'romper', target: c, kind: r.treaty }) }, off: M.checkOrder(s, me, { t: 'romper', target: c, kind: r.treaty }, orders), confirm: '¿Romperlo? Confirmar' }) : ''}
    ${btn('order', declared ? 'Guerra ordenada' : 'Declarar la guerra', { cls: 'war', data: { o: enc({ t: 'guerra', target: c }) }, off: declared ? 'Está en tus órdenes' : M.checkOrder(s, me, { t: 'guerra', target: c }, orders), confirm: r.treaty ? '¿Traicionarlo? Confirmar' : '¿Guerra? Confirmar' })}</div>`}</section>`;
}

/* ───────── Gobierno ───────── */
export function governmentView(u) {
  const { s, me, orders } = u, r = M.economyReport(s, me), st = s.countries[me], stab = M.stability(s, me), b = M.budget(s, me, orders), T = M.territory(s, me, M.HOME[me], M.km2);
  const line = (k, v) => (v ? `<div class="row"><span>${k}</span><b class="${v < 0 ? 'bad' : ''}">${sg(v, 1)}</b></div>` : '');
  const sell = Math.min(B.market.limit, 5);
  return `<section><h3>Invertir</h3><p class="note">Un nivel por área y turno. Lo que gastas aquí no está en la frontera.</p><div class="inv">${B.areas.map(a => {
    const k = M.investCost(s, me, a), queued = orders.some(o => o.t === 'invertir' && o.area === a), off = queued ? 'En marcha' : M.checkOrder(s, me, { t: 'invertir', area: a }, orders);
    return `<div>${icon(a)}<div><b>${AREA[a].name}</b>${pips(st.dev[a] + (queued ? 1 : 0), B.maxLevel)}<small>${AREA[a].does}</small></div>${btn('order', queued ? 'En marcha' : k ? `${k.money}` : 'Máximo', { cls: queued ? 'done' : 'main', data: { o: enc({ t: 'invertir', area: a }) }, off: k ? off : 'Nivel 5', sub: k?.cap ? `${k.cap} industria` : 'dinero' })}</div>`;
  }).join('')}</div></section>
  <section><h3>Balance por turno</h3>${line('Producción nacional', r.produce)}${line('Comercio', r.trade)}${line(`Mantenimiento de ${r.troops} divisiones`, -r.upkeep)}${line('Ocupaciones', -r.occupation)}<div class="row total"><span>Resultado</span><b class="${r.net < 0 ? 'bad' : ''}">${sg(r.net, 1)}</b></div>
    ${r.net < 0 ? '<p class="note bad">Si el dinero llega a cero, desertarán tropas.</p>' : ''}</section>
  <section><h3>Mercado</h3><div class="acts">${btn('order', `Comprar ${sell} recursos`, { data: { o: enc({ t: 'comprar', n: sell }) }, off: M.checkOrder(s, me, { t: 'comprar', n: sell }, orders), sub: `${sell * B.market.buy} dinero` })}${btn('order', `Vender ${sell} recursos`, { data: { o: enc({ t: 'vender', n: sell }) }, off: b.res < sell ? 'No tienes tantos' : M.checkOrder(s, me, { t: 'vender', n: sell }, orders), sub: `+${sell * B.market.sell} dinero` })}</div></section>
  <section><h3>Estabilidad: ${stab.value} %</h3>${bar(stab.value, stab.value < 60 ? 'bad' : 'ok')}${stab.parts.map(([k, v]) => row(k, v, 'bad')).join('') || '<p class="note">El país está tranquilo. Sospechosamente tranquilo.</p>'}</section>
  <section><h3>Territorio</h3>${territoryBar(T)}</section>`;
}

/* ───────── Mundo ───────── */
export function worldView(u) {
  const { s, me } = u, table = M.ranking(s), sc = M.scoreOf(s, me), goal = s.config.goal;
  const relTag = c => { const r = M.rel(s, me, c); return r.war ? '<em class="war">Guerra</em>' : r.treaty ? `<em class="ok">${r.treaty === 'alianza' ? 'Aliado' : 'Pacto'}</em>` : ''; };
  const obj = sc.parts.filter(p => p.tier !== undefined);
  return `<section><h3>Tus puntos de hegemonía: ${sc.total} de ${goal}</h3>${bar(100 * sc.total / goal, 'gold')}<p class="note">Gana quien llegue a ${goal} y los sostenga ${B.hold} turnos, o quien tenga más al final del turno ${s.config.turns}.</p>
  ${M.claimants(s).map(k => `<p class="offer"><b>${claimText(s, me, k)}.</b> ${k.c === me ? 'Todos miran tu frontera.' : `<button class="lnk" data-act="alert" data-c="${k.c}">Cómo frenarlo</button>`}</p>`).join('')}
  <div class="obj">${obj.map(p => { const o = OBJECTIVE[p.k], d = B.objectives[p.k]; return `<div><b>${o.name}</b><span class="pts">${p.pts} PH</span><small>${o.does}</small><div class="tiers">${d.tiers.map((t, i) => `<i class="${p.tier > i ? 'on' : ''}"><b>${o.fmt(t)}</b> ${d.pts[i]} PH</i>`).join('')}</div><small>Ahora: <b>${o.fmt(p.v)}</b></small></div>`; }).join('')}
  ${Object.entries(M.leaders(s)).map(([k, l]) => `<div class="lead"><b>${OBJECTIVE['lider_' + k].name}</b><span class="pts">${B.leaders[k]} PH</span><small>${l.id ? `La tiene ${l.id === me ? 'tu país' : N(l.id)}` : 'Vacante por empate'}</small></div>`).join('')}
  ${sc.parts.filter(p => p.k === 'perdidas').map(p => `<div class="lead bad"><b>${OBJECTIVE.perdidas.name}</b><span class="pts">${nf(p.pts)} PH</span></div>`).join('')}</div></section>
  <section><h3>Clasificación</h3><div class="rank">${table.map((r, i) => `<button data-act="country" data-c="${r.c}" class="${r.c === me ? 'me' : ''}"><span>${i + 1}</span>${flag(r.c)}<b>${N(r.c)}</b>${r.c === me ? '' : relTag(r.c)}<i>${r.ph} PH</i></button>`).join('')}</div></section>`;
}

/* ───────── Alerta de hegemonía ───────── */
const turnsLeft = (s, k) => Math.max(1, Math.min(k.left, s.config.turns - s.turn + 1));
const claimText = (s, me, k) => { const l = turnsLeft(s, k), when = l === 1 ? 'al terminar este turno' : `en ${l} turnos`; return k.c === me ? `Ganas ${when} si aguantas` : `${N(k.c)} gana ${when}`; };
/* Franja fija mientras alguien esté en la meta: manda el rival más cercano a ganar */
export function claimBanner(u) {
  const l = M.claimants(u.s), rivals = l.filter(k => k.c !== u.me), k = rivals[0] ?? l[0];
  if (!k || u.s.over) return null;
  return { c: k.c, mine: k.c === u.me, last: turnsLeft(u.s, k) === 1, html: `${icon(k.c === u.me ? 'estrella' : 'critica')}<b>${claimText(u.s, u.me, k)}</b>${l.length > 1 ? `<small>${l.length - 1 === 1 ? 'y otro más está en la meta' : `y ${l.length - 1} más están en la meta`}</small>` : ''}<span>${k.c === u.me ? 'Qué te sostiene' : 'Cómo frenarlo'}</span>` };
}
export function claimAlert(u, c) {
  const { s, me } = u, goal = s.config.goal, k = M.claimants(s).find(x => x.c === c), sc = M.scoreOf(s, c), mine = c === me, name = N(c), last = turnsLeft(s, k) === 1, over = sc.total - goal + 1;
  const src = sc.parts.filter(p => p.pts).sort((a, b) => b.pts - a.pts), pts = n => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
  /* Lo que perdería al bajar un escalón en cada objetivo */
  const drop = p => (p.tier ? p.pts - (B.objectives[p.k].pts[p.tier - 2] ?? 0) : p.pts);
  return `<header style="--c:${COUNTRIES[c].color}"><h2 id="alerta-t">${mine ? (last ? 'Aguanta este turno y ganas' : `Llegaste a ${sc.total} puntos`) : last ? `Último turno para frenar a ${name}` : `${name} llegó a ${sc.total} puntos`}</h2>
    <p>${mine ? (last ? `Tienes ${pts(sc.total)}. Si terminas este turno con ${goal} o más, la partida es tuya.` : `Si terminas este turno y el siguiente con ${goal} o más, ganas la partida.`) : last ? `Tiene ${pts(sc.total)}. Si termina este turno con ${goal} o más, gana la partida.` : `Si termina este turno y el siguiente con ${goal} o más, gana la partida.`}</p></header>
  <div class="txt"><p>${mine ? `Te sobran ${pts(over - 1)} sobre la meta. Perder una provincia tuya cuesta ${B.lost.province}; la capital, ${B.lost.province + B.lost.capital}.` : `Hay que quitarle <b>${pts(over)}</b>. Ocuparle una provincia suya le resta ${B.lost.province}; la capital, ${B.lost.province + B.lost.capital}.`}</p>
  <h3>${mine ? 'Lo que te sostiene' : 'De dónde salen sus puntos'}</h3>
  <ul>${src.map(p => `<li><b>${OBJECTIVE[p.k].name}</b><i class="${p.pts < 0 ? 'bad' : ''}">${nf(p.pts)}</i>${mine || p.pts < 0 ? '' : `<small>${STOP[p.k]}${drop(p) >= over ? ` <em>Basta con esto.</em>` : ''}</small>`}</li>`).join('')}</ul></div>
  <footer>${mine ? '' : btn('alertgo', `Ver ${name}`, { cls: 'main', data: { c } })}${btn('alertok', 'Entendido', { cls: mine ? 'main' : '' })}</footer>`;
}

/* ───────── Órdenes ───────── */
export const orderText = o => ({
  guerra: () => `Declarar la guerra a ${N(o.target)}`, romper: () => `Romper ${TREATY[o.kind]} con ${N(o.target)}`, invertir: () => `Invertir en ${AREA[o.area].name}`,
  reclutar: () => `Reclutar ${o.n} en ${PROVINCES[o.prov].name}`, fortificar: () => `Fortificar ${PROVINCES[o.prov].name}`, comprar: () => `Comprar ${o.n} recursos`, vender: () => `Vender ${o.n} recursos`,
  mover: () => `Mover ${o.n} de ${PROVINCES[o.from].name} a ${PROVINCES[o.to].name}`, atacar: () => `Atacar ${PROVINCES[o.to].name} con ${o.n} desde ${PROVINCES[o.from].name}`, anexionar: () => `Anexionar ${PROVINCES[o.prov].name}`
}[o.t]());
const ORDER_ICON = { guerra: 'ataque', atacar: 'ataque', mover: 'mover', reclutar: 'tropas', fortificar: 'escudo', invertir: 'gobierno', comprar: 'comercio', vender: 'comercio', romper: 'tratado', anexionar: 'meta' };
export function ordersView(u) {
  const { s, me, orders } = u;
  if (!orders.length) return `<div class="empty">${icon('ordenes')}<h2>Sin órdenes todavía</h2><p>Lo que decidas en este turno aparecerá aquí. Puedes cancelarlo hasta que termine.</p></div>`;
  return `<section><h3>Se ejecutarán al terminar el turno</h3><div class="ords">${orders.map((o, i) => { const k = [o.t === 'atacar' && `${pc(M.odds(s, me, o.to, joinParts(orders, o.to)).odds)} de éxito`, costText(M.orderCost(s, me, o) || {})].filter(Boolean).join(' · '); return `<div class="${o.t === 'guerra' || o.t === 'atacar' ? 'war' : ''}">${icon(ORDER_ICON[o.t])}<span>${orderText(o)}${k ? `<small>${k}</small>` : ''}</span><button data-act="cancel" data-i="${i}" aria-label="Cancelar: ${orderText(o)}">${icon('cerrar')}</button></div>`; }).join('')}</div><p class="note">Todos los países actúan a la vez. Primero llegan los refuerzos y luego se combate.</p></section>`;
}

/* ───────── Avisos ───────── */
const ALWAYS = new Set(['guerra', 'traicion', 'colapso', 'renacer', 'paz', 'anexion', 'aspirante', 'aspirante_cae', 'final', 'sublevacion', 'inicio']);
export function relevant(s, me, e) {
  if (e.to && !e.to.includes(me)) return false;
  if (e.who?.includes(me) || ALWAYS.has(e.kind)) return true;
  const close = c => M.TOUCH[me].includes(c) || M.allied(s, me, c) || M.atWar(s, me, c);
  if (e.kind === 'batalla') return e.win && e.who.some(close);
  return e.imp >= 2 && e.who?.some(close) && !(e.kind === 'tratado' && e.treaty === 'comercio');
}
const IMP = ['', 'Baja', 'Media', 'Alta'];
export function newsView(u) {
  const { s, me } = u, last = s.over ? s.turn : s.turn - 1;
  const list = s.log.filter(e => (u.allNews ? !e.to || e.to.includes(me) : relevant(s, me, e))).slice(-140).reverse();
  let turn = null, out = '';
  const tip = u.tips && !s.over && TIPS[s.turn - 1];
  if (tip) out += `<article class="tip"><h4>${tip.title}</h4><p>${tip.body}</p><div class="na"><button data-act="tab" data-tab="${tip.go}">Abrir</button><button data-act="notips">No más consejos</button></div></article>`;
  /* Lo que espera respuesta va siempre primero */
  const open = e => (e.kind === 'oferta' ? s.proposals.some(p => p.id === e.proposal) : e.kind === 'llamada' && s.calls.some(k => k.to === me && k.by === e.by && k.against === e.against) && !u.orders.some(o => o.t === 'guerra' && o.target === e.against));
  const waiting = s.over ? [] : list.filter(open);
  if (waiting.length) out += `<h3>Esperan tu respuesta</h3>${waiting.map(e => article(u, e, true)).join('')}`;
  for (const e of list) {
    if (waiting.includes(e)) continue;
    if (e.turn !== turn) { turn = e.turn; out += `<h3>${turn === s.turn && !s.over ? 'Este turno' : turn === last ? `Turno ${turn}, recién resuelto` : `Turno ${turn}`}</h3>`; }
    out += article(u, e, false);
  }
  return out || '<p class="note">Todavía no ha pasado nada. Disfrútalo.</p>';
}

function article(u, e, pending) {
  const { s, me } = u, h = headline(e, me), acts = [], see = [];
  if (pending && e.kind === 'oferta') acts.push(`<button class="yes" data-act="answer" data-id="${e.proposal}" data-yes="1">Aceptar</button><button data-act="answer" data-id="${e.proposal}">Rechazar</button>`);
  if (pending && e.kind === 'llamada') acts.push(`<button class="yes" data-act="order" data-o="${enc({ t: 'guerra', target: e.against })}">Acudir: guerra a ${N(e.against)}</button>`);
  const who = [...new Set(e.who ?? [])], other = who.find(c => c !== me && s.countries[c].alive);
  if (e.prov) see.push(`<button data-act="sel" data-p="${e.prov}">${e.kind === 'resistencia' && M.controller(s, e.prov) === me ? 'Reforzar' : 'Ver en el mapa'}</button>`);
  else if (other) see.push(`<button data-act="country" data-c="${other}">Ver país</button>`);
  return `<article class="${e.cat}">${icon(e.cat)}<div><h4>${h.title}</h4><p>${h.body}</p><div class="na">${acts.join('')}</div><div class="nm">${who.slice(0, 3).map(flag).join('')}<span>Importancia ${IMP[e.imp].toLowerCase()}</span>${see.join('')}</div></div></article>`;
}

/* ───────── Ficha de elección de país ───────── */
export function pickCard(s, c) {
  const k = COUNTRIES[c], r = M.economyReport(s, c), max = f => Math.max(...COUNTRY_LIST.map(x => f(x.id)));
  const meter = (n, v, m, t) => `<div class="mt"><span>${n}</span>${bar(100 * v / m, 'ink')}<b>${t}</b></div>`;
  const touch = M.TOUCH[c].length, sea = M.HOME[c].some(p => M.NEIGHBORS[p].some(n => n.sea));
  const keys = M.HOME[c].filter(p => KEYS[p]).map(p => KEYS[p]);
  return `<h2>${flag(c)}${k.name}</h2><p class="motto">«${k.motto}»</p><p>${k.blurb}</p>
  ${meter('Ingresos', r.gross, max(x => M.economyReport(s, x).gross), nf(r.gross))}${meter('Ejército', r.troops, max(x => M.armyOf(s, x)), r.troops)}${meter('Provincias', M.HOME[c].length, 14, M.HOME[c].length)}
  <div class="devs">${B.areas.map(a => `<div>${icon(a)}<span>${AREA[a].name}</span>${pips(k.dev[a], B.maxLevel)}</div>`).join('')}</div>
  <p class="note">${touch} ${touch === 1 ? 'país' : 'países'} al alcance · ${sea ? 'con rutas marítimas' : 'sin salida al mar'}${keys.length ? ` · guarda la llave «${keys.join('», «')}»` : ''}</p>`;
}
