/* BUNKAAR — v0.9 · Interfaz del mundo exterior: mapa por regiones, lugares, comunidades, comercio y diplomacia.
   Todos los botones llaman a funciones reales de sim-world.js / sim.js. */
(() => {
const BK = window.BK;
const { $, $$, esc, toast, openModal, closeModal, queueModal, SHEETS, ask, openSheet } = BK.UI;
const S = () => BK.S, W = () => BK.S.story.world;
const RN = { food: 'Raciones', med: 'Medicamentos', mat: 'Materiales', ammo: 'Munición', combustible: 'Combustible' };
const TRADE_RES = ['food', 'med', 'mat', 'ammo', 'combustible'];
const have = (k) => Math.floor(k === 'combustible' ? S().items.combustible || 0 : S().res[k] || 0);
const relCol = (v) => (v >= 30 ? '#7fe8d0' : v >= 0 ? '#e8dcc0' : v > -40 ? '#e2a654' : '#ff8c7a');
const REGION_COL = { 'En calma': '#7fb3a6', Agitada: '#e2a654', Horda: '#e0604d' };
const expOf = (id) => BK.EXPEDITIONS.find((x) => x.id === id);
const goExp = (id) => {
  const m = expOf(id); if (!m) return;
  const st = BK.expStatus(m);
  if (st.state === 'active') return toast('Ya hay un equipo en camino.', 'bad');
  if (st.state !== 'available') return toast(esc((st.why || ['No disponible']).join(' · ')), 'bad');
  closeModal(); BK.UI.openExpedition(id);
};
const expBtn = (id, label) => { const m = expOf(id); if (!m) return ''; const st = BK.expStatus(m); return `<button class="btn ${st.state === 'available' ? 'pri' : ''}" data-exp="${id}" ${st.state === 'active' ? 'disabled' : ''}>${esc(label || m.n)}${st.state === 'active' ? ' · en curso' : ''}</button>`; };

/* ---------- dibujo del mapa ---------- */
function markers() {
  const w = W(), out = [];
  for (const id of Object.keys(w.places)) { const pl = BK.MAP_PLACES[id]; if (!pl || id === 'refugio') continue; out.push({ k: 'loc', id, p: pl.p }); }
  for (const c of BK.comms()) if (c.known && !c.gone) out.push({ k: 'comm', id: c.id, p: BK.locP(c.home) });
  return out;
}
function drawWorld(cv, big) {
  const target = BK.EXPEDITIONS.filter((m) => BK.expStatus(m).state === 'available' && m.place && !W().places[m.place]).map((m) => m.place);
  const active = S().expeditions.active.map((a) => expOf(a.id)).filter(Boolean);
  const home = BK.MAP_PLACES.refugio.p;
  BK.drawMap(cv, BK.MAP_WIDE, true, {
    noFog: true, places: BK.UI.mapPlaces(target).map((pl) => { const id = Object.keys(BK.MAP_PLACES).find((k) => BK.MAP_PLACES[k].n === pl.n); const L = BK.LOCATIONS[id]; return big || pl.k === 'home' || pl.k === 'target' ? pl : { ...pl, quiet: 1 }; }),
    routes: active.map((m) => [home, m.place ? BK.locP(m.place) : BK.REGIONS[m.zone.slice(4)].c]),
    overlay(c, P) {
      // regiones: estado (calma, agitada, horda) y tormentas
      for (const [id, r] of Object.entries(BK.REGIONS)) {
        const st = BK.regionState(id), [x, y] = P(r.c);
        if (st.press >= 20) { const g = c.createRadialGradient(x, y, 2, x, y, 30 + st.press * 0.6); g.addColorStop(0, `rgba(208,70,50,${0.12 + st.press / 300})`); g.addColorStop(1, 'rgba(208,70,50,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 30 + st.press * 0.6, 0, 7); c.fill(); }
        c.font = '700 11px "Barlow Condensed", sans-serif'; c.textAlign = 'center';
        c.fillStyle = 'rgba(10,10,9,.7)'; const tw = c.measureText(r.n.toUpperCase()).width; c.fillRect(x - tw / 2 - 4, y - 22, tw + 8, 26);
        c.fillStyle = 'rgba(230,222,200,.85)'; c.fillText(r.n.toUpperCase(), x, y - 11);
        c.font = '600 10px Barlow, sans-serif'; c.fillStyle = REGION_COL[st.st]; c.fillText(st.txt + (st.storm ? ' ☂' : ''), x, y);
        c.textAlign = 'start';
      }
      // comunidades conocidas: triángulo del color de la relación
      for (const cm of BK.comms()) {
        if (!cm.known || cm.gone) continue;
        const [x, y] = P(BK.locP(cm.home));
        c.fillStyle = relCol(cm.rel); c.strokeStyle = '#0c0c0b'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x + 6, y - 3); c.lineTo(x - 6, y - 3); c.closePath(); c.stroke(); c.fill();
        if (big) { c.font = '600 10.5px "Barlow Condensed", sans-serif'; c.fillStyle = relCol(cm.rel); c.fillText(cm.n, x + 8, y - 14); }
      }
      // equipos fuera
      for (const m of active) { const [x, y] = P(m.place ? BK.locP(m.place) : BK.REGIONS[m.zone.slice(4)].c); c.strokeStyle = '#e2a654'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 10, 0, 7); c.stroke(); }
    }
  });
  // toque: abre el lugar o la comunidad más cercana
  cv.onclick = (ev) => {
    const r = cv.getBoundingClientRect(), [l0, l1, b0, b1] = BK.MAP_WIDE, Wd = cv.clientWidth, Hd = cv.clientHeight;
    const P = ([lo, la]) => [(lo - l0) / (l1 - l0) * Wd, (1 - (la - b0) / (b1 - b0)) * Hd];
    const px = ev.clientX - r.left, py = ev.clientY - r.top;
    let best = null, bd = 22;
    for (const mk of markers()) { const [x, y] = P(mk.p); const d = Math.hypot(x - px, y - py - (mk.k === 'comm' ? -7 : 0)); if (d < bd) { bd = d; best = mk; } }
    if (!best) for (const [id, rg] of Object.entries(BK.REGIONS)) { const [x, y] = P(rg.c); if (Math.hypot(x - px, y - py + 8) < 30) best = { k: 'reg', id }; }
    if (!best) return;
    if (best.k === 'comm') openComm(best.id); else if (best.k === 'loc') openLoc(best.id); else openRegion(best.id);
  };
}

/* ---------- hoja del mapa ---------- */
SHEETS.map = () => {
  BK.emit('map-open');
  const w = W(), s = S();
  const news = BK.worldNews().slice(0, 6);
  const known = Object.keys(w.places).filter((id) => BK.MAP_PLACES[id] && id !== 'refugio');
  const comms = BK.comms().filter((c) => c.known);
  const v = w.vehicle;
  const regRows = Object.entries(BK.REGIONS).map(([id, r]) => {
    const st = BK.regionState(id), tot = Object.keys(BK.LOCATIONS).filter((x) => BK.LOCATIONS[x].region === id).length, kn = Object.keys(BK.LOCATIONS).filter((x) => BK.LOCATIONS[x].region === id && w.places[x]).length;
    return `<button class="mrow" data-reg="${id}"><span><b>${esc(r.n)}</b> <span class="tag" style="color:${REGION_COL[st.st]}">${esc(st.txt)}</span><br><small>Peligro base ${BK.DENS_TXT[r.base].toLowerCase()} · ${kn}/${tot} lugares conocidos</small></span><i class="tag teal">Ver</i></button>`;
  }).join('');
  const locRows = known.map((id) => {
    const L = BK.LOCATIONS[id], ty = L ? BK.LOC_TYPES[L.type] : null, z = BK.zoneOf(id), st = L && L.stock ? BK.locStockTxt(id) : '';
    return `<button class="mrow" data-loc="${id}"><span><b>${ty ? ty.g + ' ' : ''}${esc(BK.locName(id))}</b>${st ? ` <span class="tag ${st === 'Agotado' ? '' : 'teal'}">${esc(st)}</span>` : ''}<br><small>${L ? esc(BK.REGIONS[L.region].n) + ' · ' : ''}infectados: ${BK.DENS_TXT[Math.min(5, z.dens)].toLowerCase()}</small></span></button>`;
  }).join('');
  const commRows = comms.map((c) => `<button class="mrow" data-comm="${c.id}"><span><b style="color:${c.gone ? '#8f8a7a' : relCol(c.rel)}">${esc(c.n)}</b> ${c.gone ? '<span class="tag">Dispersada</span>' : `<span class="tag">${esc(BK.commRelText(c.rel))}</span>${c.pact ? ` <span class="tag teal">${esc(BK.commPactText(c))}</span>` : ''}`}<br><small>${c.gone ? 'Ya no existe' : `${c.pop} personas · ${esc(c.state)} · ${c.contact ? 'en contacto' : 'sin contacto'}`}</small></span></button>`).join('');
  return {
    title: 'Mapa',
    html: `<div class="bigmap sheetmap wmap"><canvas id="smap"></canvas></div>
      <div class="row"><button class="btn sm" id="mapBig">Ampliar el mapa</button></div>
      <p class="hint">Toca una región, un lugar o una comunidad. <span class="lg home"></span>Refugio <span class="lg seen"></span>Lugar conocido <span class="lg target"></span>Destino nuevo · △ comunidad (color = relación) · halo rojo = horda</p>
      <h3>Noticias del exterior</h3>${news.length ? `<div class="evs">${news.map((e) => `<div class="ev story"><span class="h">${BK.fmtTime(e.t)}</span><div>${esc(e.txt)}</div></div>`).join('')}</div>` : '<p class="empty">Sin noticias todavía. Con la sala de Comunicaciones te enterarás de más cosas.</p>'}
      <h3>Regiones</h3><div class="mlist">${regRows}</div>
      <h3>Lugares conocidos (${known.length})</h3><div class="mlist">${locRows || '<p class="empty">Explora una región para descubrir lugares.</p>'}</div>
      <h3>Comunidades</h3><div class="mlist">${commRows || '<p class="empty">Ninguna comunidad conocida. Explorando, por la radio o porque te encuentren, irán apareciendo.</p>'}</div>
      <h3>Transporte</h3><div class="mlist"><div class="mrow"><span><b>Camioneta</b><br><small>${v ? `Estado ${Math.round(v.cond)} % · combustible ${have('combustible')} · ${v.trips || 0} viajes` : 'No tienes. Puede aparecer entre vehículos abandonados (hace falta alguien con Ingeniería 5).'}</small></span>${v ? '<button class="btn sm" id="vRep">Reparar (25 mat.)</button>' : ''}</div>
        <div class="mrow"><span><b>Barcazas de la Cooperativa</b><br><small>Por el río Talamí, si tienes contacto con la Cooperativa del Talamí y su relación es 15 o más.</small></span></div>
        ${Object.entries(BK.FLEET).map(([k, d]) => { const fv = BK.fleet()[k], where = BK.LOCATIONS[d.where].n; return `<div class="mrow"><span><b>${esc(d.n)}</b><br><small>${fv ? `Estado ${Math.round(fv.cond)} % · ${fv.trips || 0} viajes · ${k === 'rail' ? 'llega a: ' + BK.RAIL_LINE.map((x) => (BK.LOCATIONS[x] && BK.LOCATIONS[x].n) || BK.MAP_PLACES[x].n).join(', ') : 'llega a la costa: ' + BK.COAST.map((x) => BK.LOCATIONS[x].n).join(', ')}` : `No tienes. ${esc(d.d)} Se consigue saqueando ${esc(where)} con alguien de Ingeniería ${d.skill[1]} y ${Object.entries(d.need.items).map(([i, q]) => `${q} ${BK.ITEMS[i].n.toLowerCase()}`).join(' y ')} en el refugio.`}</small></span>${fv ? `<button class="btn sm" data-frep="${k}">Reparar (25 mat.)</button>` : ''}</div>`; }).join('')}</div>
      <h3>Tipos de infectados</h3><div class="mlist">${Object.values(BK.VARIANTS).map((x) => `<div class="mrow"><span><b>${esc(x.pl)}</b><br><small>${esc(x.d)}</small></span></div>`).join('')}</div>
      <h3>Amenaza exterior</h3><p>${'▮'.repeat(Math.min(10, Math.round(w.threat)))}${'▯'.repeat(Math.max(0, 10 - Math.round(w.threat)))} <b>${BK.UI.fmt(w.threat)}</b> · crece cada día; los asaltos nocturnos empiezan el día ${BK.THREAT.firstDay}.</p>`,
    after(b) {
      requestAnimationFrame(() => { const cv = $('#smap'); if (cv) drawWorld(cv); });
      $$('[data-reg]', b).forEach((x) => (x.onclick = () => openRegion(x.dataset.reg)));
      $$('[data-loc]', b).forEach((x) => (x.onclick = () => openLoc(x.dataset.loc)));
      $$('[data-comm]', b).forEach((x) => (x.onclick = () => openComm(x.dataset.comm)));
      $('#mapBig', b).onclick = () => { openModal(`<div class="wh">${BK.icon('globe', 'currentColor')}<h2>Mapa de Valdoria</h2><span class="sub">Toca para ver detalles</span><button class="x" aria-label="Cerrar">×</button></div><div class="wb"><div class="bigmap fullmap"><canvas id="fmap"></canvas></div></div>`, 'big'); requestAnimationFrame(() => drawWorld($('#fmap'), true)); };
      $$('[data-frep]', b).forEach((x) => (x.onclick = () => { if (BK.repairFleet(x.dataset.frep).ok) toast('Reparada.', 'good'); }));
      const vr = $('#vRep', b); if (vr) vr.onclick = () => { const r = BK.repairVehicle(); if (r.ok) toast('Camioneta reparada.', 'good'); };
    }
  };
};

/* ---------- región ---------- */
function openRegion(id) {
  const r = BK.REGIONS[id], st = BK.regionState(id), w = W();
  const locs = Object.keys(BK.LOCATIONS).filter((x) => BK.LOCATIONS[x].region === id && w.places[x]);
  const cs = BK.comms().filter((c) => c.known && !c.gone && (BK.LOCATIONS[c.home] || {}).region === id);
  openModal(`<div class="wh">${BK.icon('globe', 'currentColor')}<h2>${esc(r.n)}</h2><span class="sub" style="color:${REGION_COL[st.st]}">${esc(st.txt)}</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb pad"><p class="lead">${esc(r.d)}</p><dl class="kv"><dt>Oportunidades</dt><dd>${esc(r.has)}</dd><dt>Peligros</dt><dd>${esc(r.risk)}</dd><dt>Infectados</dt><dd>Densidad base ${BK.DENS_TXT[r.base].toLowerCase()}${st.press >= 10 ? ` · presión ${st.press} por hordas` : ''}${st.storm ? ' · tormenta: viajes más lentos' : ''}</dd>
  ${st.order ? `<dt>Orden social</dt><dd>${esc(st.order.n)}${st.order.st < 2 ? ` (${st.order.p} % hacia la siguiente etapa)` : ''}. ${esc(st.order.d)}</dd>` : ''}<dt>Conoces</dt><dd>${locs.length ? locs.map((x) => esc(BK.locName(x))).join(', ') : 'Nada todavía'}${cs.length ? ' · comunidades: ' + cs.map((c) => esc(c.n)).join(', ') : ''}</dd></dl>
  <div class="row">${expBtn('reg_' + id, 'Enviar a explorar')}<button class="btn" id="rgOk">Cerrar</button></div></div>`, 'small');
  $('#rgOk').onclick = closeModal;
  $$('#win [data-exp]').forEach((x) => (x.onclick = () => goExp(x.dataset.exp)));
}

/* ---------- lugar ---------- */
function openLoc(id) {
  const L = BK.LOCATIONS[id] || {}, z = BK.zoneOf(id), ty = BK.LOC_TYPES[L.type];
  const exps = BK.EXPEDITIONS.filter((m) => m.place === id && !m.cid);
  const cs = BK.comms().filter((c) => c.known && !c.gone && c.home === id);
  openModal(`<div class="wh">${BK.icon('flag', 'currentColor')}<h2>${esc(BK.locName(id))}</h2><span class="sub">${ty ? esc(ty.n) : 'Lugar'}${L.region ? ' · ' + esc(BK.REGIONS[L.region].n) : ''}</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb pad"><p class="lead">${esc(L.d || z.d || '')}</p>
  <dl class="kv"><dt>Infectados</dt><dd>${BK.DENS_TXT[Math.min(5, z.dens)]} · ${BK.zoneVariants(id).map((v) => esc(BK.VARIANTS[v].pl)).join(', ')}${BK.zoneStir(id) >= 0.5 ? ' · zona agitada' : ''}</dd>
  ${L.stock ? `<dt>Recursos</dt><dd>${esc(BK.locStockTxt(id))} (se agotan al saquear)</dd>` : ''}${L.lockedTxt ? `<dt>Acceso</dt><dd class="warnTxt">${esc(L.lockedTxt)}</dd>` : ''}
  ${cs.length ? `<dt>Viven aquí</dt><dd>${cs.map((c) => `<a href="#" data-comm="${c.id}">${esc(c.n)}</a>`).join(', ')}</dd>` : ''}</dl>
  <div class="row wrap">${exps.map((m) => expBtn(m.id)).join('')}<button class="btn" id="lcOk">Cerrar</button></div></div>`, 'small');
  $('#lcOk').onclick = closeModal;
  $$('#win [data-exp]').forEach((x) => (x.onclick = () => goExp(x.dataset.exp)));
  $$('#win [data-comm]').forEach((x) => (x.onclick = (e) => { e.preventDefault(); openComm(x.dataset.comm); }));
}

/* ---------- comunidad ---------- */
function openComm(cid, tab) {
  const c = BK.comm(cid); if (!c) return;
  const radio = S().rooms.some((r) => r.type === 'comunicaciones' && r.state === 'ok');
  const others = BK.comms().filter((o) => o.known && o.id !== c.id && !o.gone && Math.abs(c.rels[o.id] || 0) >= 20).map((o) => `${(c.rels[o.id] || 0) > 0 ? 'Buena relación con' : 'Enfrentados con'} ${o.n}`);
  const dis = (cond, why) => (cond ? '' : `disabled title="${esc(why)}"`);
  const body = c.gone ? `<p class="lead">${esc(c.n)} ya no existe. ${esc(c.d)}</p>` : `
    <p class="lead">${esc(c.d)}</p><p class="hint">${esc(c.wants)}</p>
    <dl class="kv"><dt>Asentamiento</dt><dd>${esc(BK.locName(c.home))}</dd><dt>Gente</dt><dd>${c.pop} personas · fuerza ${BK.commStr(c)} · ${esc(c.state)}</dd>
    <dt>Relación</dt><dd><span style="color:${relCol(c.rel)}">${esc(BK.commRelText(c.rel))} (${Math.round(c.rel)})</span> · ${esc(BK.commPactText(c))} · ${c.contact ? 'en contacto' : 'sin contacto'}</dd>
    <dt>Reservas</dt><dd>${['food', 'med', 'ammo', 'mat'].map((k) => `${RN[k]}: ${esc(BK.commStockTxt(c, k).toLowerCase())}`).join(' · ')}</dd>${others.length ? `<dt>Con otros</dt><dd>${esc(others.join(' · '))}</dd>` : ''}</dl>
    <div class="row wrap">${!c.contact ? expBtn('visit_' + c.id, 'Enviar a hablar con ellos') : ''}${!c.contact && radio ? '<button class="btn" data-a="radio">Llamar por radio</button>' : ''}
      ${c.contact ? `<button class="btn ${tab === 'trade' ? 'pri' : ''}" data-a="trade">Comerciar</button><button class="btn" data-a="gift">Regalar</button><button class="btn" data-a="help" ${dis(c.rel >= 25, 'Relación 25 o más')}>Pedir ayuda</button>` : ''}
      ${c.contact && !c.pact ? `<button class="btn" data-a="paz" ${dis(c.rel >= 15, 'Relación 15 o más')}>Pacto de no agresión</button>` : ''}
      ${c.pact === 'paz' ? `<button class="btn" data-a="alianza" ${dis(c.rel >= 50, 'Relación 50 o más')}>Proponer alianza</button>` : ''}
      ${c.pact ? '<button class="btn" data-a="romper">Romper el pacto</button>' : ''}
      ${!c.pact ? `<button class="btn danger" data-a="raid">Asaltar</button>` : ''}</div>
    <div id="cmPanel"></div>`;
  openModal(`<div class="wh">${BK.icon('people', 'currentColor')}<h2>${esc(c.n)}</h2><span class="sub">${c.kind === 'refugio' ? 'Refugio independiente' : 'Facción'}</span><button class="x" aria-label="Cerrar">×</button></div><div class="wb pad comm">${body}</div>`, 'small');
  $$('#win [data-exp]').forEach((x) => (x.onclick = () => goExp(x.dataset.exp)));
  const act = {
    radio: () => { const r = BK.commRadio(cid); if (r.ok) { toast(`Contacto por radio con <b>${esc(c.n)}</b>.`, 'good'); openComm(cid); } },
    trade: () => tradePanel(c),
    gift: () => giftPanel(c),
    help: () => { const r = BK.commAskHelp(cid); if (r.ok) toast(r.got ? `${esc(c.n)} enviará ${r.got} ${RN[r.res].toLowerCase()}.` : `${esc(c.n)} no puede ayudar ahora.`, r.got ? 'good' : 'bad'); openComm(cid); },
    paz: () => { const r = BK.commPact(cid, 'paz'); if (r.ok) openComm(cid); },
    alianza: () => { const r = BK.commPact(cid, 'alianza'); if (r.ok) openComm(cid); },
    romper: () => ask('Romper el pacto', `La relación con ${c.n} empeorará.`, 'Romper', () => BK.commPact(cid, 'romper')),
    raid: () => ask(`Asaltar a ${c.n}`, 'Se convertirán en enemigos y probablemente se venguen. Otras comunidades lo sabrán.', 'Preparar el asalto', () => goExp('raid_' + cid))
  };
  $$('#win [data-a]').forEach((x) => (x.onclick = () => act[x.dataset.a]()));
  if (tab === 'trade' && c.contact) tradePanel(c);
}
function stepper(id, max) { return `<span class="stp2"><button class="btn sm" data-st="${id}" data-d="-5">−5</button><button class="btn sm" data-st="${id}" data-d="-1">−</button><b id="${id}">0</b><button class="btn sm" data-st="${id}" data-d="1">+</button><button class="btn sm" data-st="${id}" data-d="5">+5</button></span>`; }
function tradePanel(c) {
  const st = { give: 'food', take: 'ammo', gq: 10, tq: 5 };
  $('#cmPanel').innerHTML = `<h3>Comerciar</h3><p class="hint">Entregas ahora; su caravana trae lo acordado en unas horas. El precio depende de la relación y de lo que necesitan.</p>
    <div class="trade"><div><small>Das</small><select id="tg">${TRADE_RES.map((k) => `<option value="${k}">${RN[k]} (tienes ${have(k)})</option>`).join('')}</select>${stepper('tgq')}</div>
    <div><small>Pides</small><select id="tt">${TRADE_RES.map((k) => `<option value="${k}">${RN[k]} (${esc(BK.commStockTxt(c, k).toLowerCase())})</option>`).join('')}</select>${stepper('ttq')}</div></div>
    <p id="tq" class="hint"></p><div class="row"><button class="btn pri" id="tGo">Proponer</button></div>`;
  $('#tg').value = st.give; $('#tt').value = st.take;
  const upd = () => { $('#tgq').textContent = st.gq; $('#ttq').textContent = st.tq; const q = BK.tradeQuote(c.id, st.give, st.gq, st.take, st.tq); $('#tq').innerHTML = `<b class="${q.ok ? 'okTxt' : 'warnTxt'}">${esc(q.why)}</b>`; $('#tGo').disabled = !q.ok; };
  $('#tg').onchange = (e) => { st.give = e.target.value; upd(); }; $('#tt').onchange = (e) => { st.take = e.target.value; upd(); };
  $$('#cmPanel [data-st]').forEach((b) => (b.onclick = () => { const k = b.dataset.st === 'tgq' ? 'gq' : 'tq'; st[k] = Math.max(0, st[k] + +b.dataset.d); upd(); }));
  $('#tGo').onclick = () => { const r = BK.commTrade(c.id, st.give, st.gq, st.take, st.tq); if (r.ok) { toast(`Trato hecho con <b>${esc(c.n)}</b>. Su caravana llega en ${r.h} h.`, 'good'); openComm(c.id); } };
  upd();
}
function giftPanel(c) {
  const st = { res: 'food', q: 10 };
  $('#cmPanel').innerHTML = `<h3>Regalar</h3><p class="hint">Mejora la relación, más si es algo que necesitan.</p>
    <div class="trade"><div><select id="gr">${TRADE_RES.map((k) => `<option value="${k}">${RN[k]} (tienes ${have(k)})</option>`).join('')}</select>${stepper('gq')}</div></div><div class="row"><button class="btn pri" id="gGo">Regalar</button></div>`;
  const upd = () => { $('#gq').textContent = st.q; };
  $('#gr').onchange = (e) => { st.res = e.target.value; };
  $$('#cmPanel [data-st]').forEach((b) => (b.onclick = () => { st.q = Math.max(0, st.q + +b.dataset.d); upd(); }));
  $('#gGo').onclick = () => { const r = BK.commGift(c.id, st.res, st.q); if (r.ok) { toast(`${esc(c.n)} agradece el regalo (+${Math.round(r.gain)}).`, 'good'); openComm(c.id); } };
  upd();
}
BK.UI.openComm = openComm; BK.UI.openLoc = openLoc; BK.UI.openRegion = openRegion;

/* ---------- avisos ---------- */
let newsDay = -1, newsN = 0;
BK.on('world-news', (e) => { const d = BK.day(); if (d !== newsDay) { newsDay = d; newsN = 0; } if (++newsN <= 2) toast(`<b>Exterior:</b> ${esc(e.txt)}`, 'story', 'globe'); });
BK.on('community-known', (c) => toast(`Comunidad descubierta: <b>${esc(c.n)}</b>. Ábrela en el Mapa.`, 'story', 'people'));
BK.on('human-raid', (r) => queueModal(() => {
  openModal(`<div class="wh">${BK.icon('bell', 'currentColor')}<h2>Asalto de ${esc(r.n)}</h2><span class="sub">Fuerza ${r.str} · defensa ${r.def}</span></div>
  <div class="wb pad"><p class="lead">${r.win ? `El refugio rechaza el ataque de ${esc(r.n)}.` : `${esc(r.n)} entra en el refugio por la fuerza.`}</p>
  ${r.stolen.length ? `<p>Se llevan: ${esc(r.stolen.join(', '))}.</p>` : ''}${r.hurt.length ? `<p>Heridos: ${r.hurt.map((i) => esc(BK.PERSON[i].name)).join(', ')}.</p>` : ''}
  <p class="hint">Guardias, munición, el Puesto de defensa y los aliados ayudan a defenderse. Un pacto con ellos evita estos asaltos.</p><div class="row"><button class="btn pri" id="hrOk">Continuar</button></div></div>`, 'small');
  $('#hrOk').onclick = closeModal;
}));
})();
