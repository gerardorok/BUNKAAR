/* BUNKAAR — interfaz táctil (núcleo): HUD, barra de navegación, hojas laterales, salas,
   personas, catálogo, modo construcción, excavación, asignación, modales y arranque.
   Las pantallas narrativas (campaña, misiones, acontecimientos, supervivientes, relaciones,
   mapa, investigación, recursos) están en ui-story.js y se registran en BK.UI.SHEETS. */
{
const BK = window.BK, CAT = BK.CATALOG, G = BK.G, P = BK.PERSON;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
const S = () => BK.S;
const V = () => BK.view;
const fmt = (n) => (Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('es-ES');
const hrs = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min` : `${Math.max(1, Math.round(min))} min`);
const RES_N = { food: 'raciones', water: 'agua', mat: 'materiales', med: 'medicamentos', ammo: 'munición', research: 'investigación', power: 'kW' };
const costHTML = (cost) => Object.entries(cost).map(([k, v]) => `<span class="cost ${(S().res[k] || 0) >= v ? '' : 'no'}">${BK.icon(k === 'research' ? 'flask' : k, 'currentColor')}${Math.round(v)}</span>`).join('') || '<span class="cost">Gratis</span>';

/* ---------- insets para la cámara ---------- */
BK.ui = {
  insets() {
    const top = ($('#hud') || {}).offsetHeight || 0;
    const bb = $('#buildbar'), side = $('#side');
    const bot = bb && !bb.hidden ? bb.offsetHeight : 0;
    if (bot && bot !== BK.ui._bb) { BK.ui._bb = bot; document.body.style.setProperty('--bbH', bot + 'px'); }
    const left = side && getComputedStyle(side).display !== 'none' ? side.offsetWidth : 0;
    return { top, bottom: bot, left };
  }
};

/* ---------- disposición: Android compacto o PC con paneles laterales ----------
   La misma interfaz y las mismas funciones; solo cambia cómo se reparten en pantalla. */
const LAYOUT = { pc: false, short: false };
BK.layout = LAYOUT;
function applyLayout() {
  const w = innerWidth, h = innerHeight;
  const pc = w >= 1100 && h >= 600, short = h < 440;
  const changed = pc !== LAYOUT.pc || short !== LAYOUT.short || !document.body.classList.contains(pc ? 'L-pc' : 'L-mob');
  LAYOUT.pc = pc; LAYOUT.short = short;
  document.body.classList.toggle('L-pc', pc); document.body.classList.toggle('L-mob', !pc); document.body.classList.toggle('L-short', short);
  const tr = $('#track'), side = $('#side');
  if (pc && tr.parentNode !== side) side.appendChild(tr);
  if (!pc && tr.parentNode === side) document.body.insertBefore(tr, $('#toasts'));
  if (changed) { closeDrops(); if (BK.world) BK.world.clampCam(); if (BK.S) renderRoster(true); }
}
addEventListener('resize', () => { applyLayout(); if (BK.world) BK.world.clampCam(); });
/* desplegables pequeños (recursos secundarios, más secciones) */
function closeDrops(except) { $$('.drop.open').forEach((d) => { if (d !== except) d.classList.remove('open'); }); }
addEventListener('pointerdown', (e) => { if (!e.target.closest('.drop')) closeDrops(); }, true);
function setNav(show) { $('#side').classList.toggle('mode', !show); BK.world && BK.world.clampCam(); }

/* ---------- avisos ---------- */
function toast(msg, kind = '', icon) {
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.innerHTML = (icon ? `<i class="ti">${BK.icon(icon, 'currentColor')}</i>` : '') + `<span>${msg}</span>`;
  $('#toasts').prepend(t);
  while ($('#toasts').children.length > 2) $('#toasts').lastChild.remove();
  setTimeout(() => t.classList.add('out'), 3600);
  setTimeout(() => t.remove(), 4200);
}
BK.on('fail', (why) => toast(esc(why), 'bad'));
BK.on('log', (e) => { if (['good', 'conflict'].includes(e.c)) toast(e.msg, e.c); });
BK.on('saved', (manual) => { if (manual) toast('Partida guardada en este dispositivo.', 'good'); const s = $('#saveDot'); if (s) { s.classList.add('on'); setTimeout(() => s.classList.remove('on'), 900); } });

/* ---------- HUD superior ---------- */
const RES_CHIPS = [['people', 'people'], ['food', 'food'], ['water', 'water'], ['power', 'power'], ['mat', 'mat'], ['med', 'med'], ['ammo', 'ammo'], ['research', 'flask']];
function buildHUD() {
  const chip = ([k, ic]) => `<button class="chip c-${k}" data-k="${k}" aria-label="${RES_N[k] || k}" title="${RES_N[k] || k}">${BK.icon(ic, 'currentColor')}<b></b><i></i></button>`;
  /* personas, comida, agua, energía y materiales siempre a la vista; medicinas, munición e investigación
     se pliegan en un desplegable cuando falta ancho (el botón se pone en rojo si alguno lo está) */
  $('#res').innerHTML = RES_CHIPS.slice(0, 5).map(chip).join('') +
    `<div class="drop rmore"><button class="chip moreT" id="resT" aria-label="Más recursos" title="Medicinas, munición e investigación">${BK.icon('box', 'currentColor')}<b>+3</b><i>más</i></button><div class="dd">${RES_CHIPS.slice(5).map(chip).join('')}</div></div>`;
  $('#resT').onclick = (e) => { e.stopPropagation(); const d = $('#resT').parentNode; closeDrops(d); d.classList.toggle('open'); };
  $$('#res .chip[data-k]').forEach((b) => (b.onclick = () => { BK.emit('res-open'); openSheet('res', b.dataset.k); }));
  $('#jobs').onclick = () => openSheet('jobs');
  $('#bMenu').onclick = () => openSheet('menu');
  $$('#speed button').forEach((b) => (b.onclick = () => BK.setSpeed(+b.dataset.s)));
}
const hudHooks = [];
function updateHUD() {
  const s = S(), r = BK.rates(), cap = BK.cap(), pw = s._power || { prod: 0, need: 0 };
  for (const b of $$('#res .chip[data-k]')) {
    const k = b.dataset.k; let v, sub = '', warn = false;
    if (k === 'people') { v = `${BK.pop()}`; sub = `${BK.totalBeds()} camas`; warn = BK.pop() > BK.totalBeds(); }
    else if (k === 'power') { v = `${fmt(pw.prod)}`; sub = `usa ${fmt(pw.need)}`; warn = pw.need > pw.prod; }
    else {
      v = fmt(s.res[k] || 0);
      const rt = r[k] || 0;
      sub = (rt >= 0 ? '+' : '') + fmt(rt) + '/h';
      warn = (k === 'food' || k === 'water') && (rt < 0 && (s.res[k] || 0) / -rt < 8 || (s.res[k] || 0) < 5);
      if (['food', 'water', 'mat'].includes(k) && (s.res[k] || 0) >= cap - 0.5) sub = 'lleno';
    }
    b.querySelector('b').textContent = v; b.querySelector('i').textContent = sub;
    b.classList.toggle('warn', warn);
  }
  $('#resT').classList.toggle('warn', $$('#res .dd .chip.warn').length > 0);
  $('#clock').innerHTML = `<b>Día ${BK.day()}</b> ${BK.clock()}${BK.isNight() ? ' <span class="night">noche</span>' : ''}`;
  $$('#speed button').forEach((b) => b.classList.toggle('on', +b.dataset.s === s.speed));
  const par = BK.PARALLEL(s);
  $('#jobs').innerHTML = `${BK.icon('hammer', 'currentColor')}<b>${s.jobs.length}/${par}</b>`;
  $('#jobs').classList.toggle('busy', s.jobs.length > 0);
  for (const f of hudHooks) f(s);
  renderRoster();
  for (const f of live) f();
}

/* ---------- barra inferior: acceso directo a cada sistema ---------- */
/* orden: las secciones de uso constante primero; en pantallas bajas las tres últimas
   se pliegan en «Más» (siguen a un toque y con su atajo de teclado) */
const NAV = [
  ['shelter', 'Refugio', 'bunker'], ['build', 'Construir', 'hammer'], ['campaign', 'Campaña', 'file'], ['people', 'Gente', 'people'],
  ['map', 'Mapa', 'globe'], ['research', 'Investigar', 'flask'], ['missions', 'Misiones', 'flag'], ['relations', 'Relaciones', 'link'], ['resources', 'Recursos', 'box']
];
const NAV_MAIN = 6;
function buildBar() {
  const btn = ([k, l, ic], i) => `<button data-p="${k}" class="n-${k}" title="${l} (${i + 1})">${BK.icon(ic, 'currentColor')}<span>${l}</span><kbd>${i + 1}</kbd></button>`;
  $('#bar').innerHTML = NAV.slice(0, NAV_MAIN).map(btn).join('') +
    `<div class="drop nmore"><button class="moreN" id="navT" aria-label="Más secciones" title="Misiones, relaciones y recursos"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2.2" fill="currentColor"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><circle cx="19" cy="12" r="2.2" fill="currentColor"/></svg><span>Más</span></button><div class="dd">${NAV.slice(NAV_MAIN).map((n, i) => btn(n, i + NAV_MAIN)).join('')}</div></div>`;
  $$('#bar button[data-p]').forEach((b) => (b.onclick = () => { closeDrops(); navGo(b.dataset.p); }));
  $('#navT').onclick = (e) => { e.stopPropagation(); const d = $('#navT').parentNode; closeDrops(d); d.classList.toggle('open'); };
}
function navGo(k) {
  if (k === 'build') { if (V().mode) exitMode(); else enterBuild(); }
  else if (sheet.kind === k && !$('#sheet').hidden) closeSheet();
  else { if (V().mode) exitMode(); openSheet(k); }
}

/* ---------- lista de supervivientes (panel lateral en PC) ---------- */
let rosterKey = '';
function renderRoster(force) {
  const box = $('#roster'); if (!box || !LAYOUT.pc || !BK.S) return;
  const s = S(), ps = s.people;
  const key = ps.map((p) => p.id).join() + '|' + (V().selPerson || '') + '|' + s.fallen.length;
  if (key !== rosterKey || force) {
    rosterKey = key;
    box.innerHTML = `<h4>Supervivientes <em>${ps.length}</em></h4><div class="rl">${ps.map((p) => `<button class="rp${V().selPerson === p.id ? ' on' : ''}" data-rp="${p.id}" title="Estado de ${esc(P[p.id].name)}"><canvas data-portrait="${p.id}"></canvas><span><b>${esc(P[p.id].name)}</b><small data-rs></small></span><i class="mb" title="Salud"><i data-h></i></i><i class="mb st" title="Estrés"><i data-e></i></i></button>`).join('')}</div>`;
    $$('.rp', box).forEach((b) => (b.onclick = () => { const p = BK.person(b.dataset.rp); if (!p) return; if (V().mode) exitMode(); openSheet('person', p.id); if (!p.away) BK.world.focusPerson(p); }));
    paintPortraits(box);
  }
  for (const b of $$('.rp', box)) {
    const p = BK.person(b.dataset.rp); if (!p) continue;
    const r = p.room && BK.room(p.room);
    b.querySelector('[data-rs]').textContent = stateTxt(p) + (r && p.state === 'work' ? ' · ' + CAT[r.type].n : '');
    const h = p.needs.salud, e = p.needs.estres;
    const hi = b.querySelector('[data-h]'), ei = b.querySelector('[data-e]');
    hi.style.width = h + '%'; hi.className = h < 35 ? 'r' : h < 55 ? 'y' : '';
    ei.style.width = e + '%'; ei.className = e > 65 ? 'r' : e > 45 ? 'y' : '';
    b.classList.toggle('away', !!p.away);
  }
}

/* ---------- hoja lateral ---------- */
let sheet = { kind: null, arg: null }, live = [];
function openSheet(kind, arg) {
  const same = sheet.kind === kind && $('#sheet').hidden === false;
  sheet = { kind, arg };
  renderSheet();
  $('#sheet').hidden = false;
  if (!same) { $('#sheet').classList.remove('in'); void $('#sheet').offsetWidth; $('#sheet').classList.add('in'); }
  $$('#bar button[data-p]').forEach((b) => b.classList.toggle('on', b.dataset.p === kind));
  $('#navT').classList.toggle('on', NAV.slice(NAV_MAIN).some(([k]) => k === kind));
  BK.emit('sheet', kind);
}
function closeSheet() {
  $('#sheet').hidden = true; sheet = { kind: null }; live = [];
  $$('#bar button').forEach((b) => b.classList.remove('on'));
  if (V().mode === 'build') $$('#bar button[data-p="build"]').forEach((b) => b.classList.add('on'));
  if (!V().mode) { V().selRoom = null; V().selPerson = null; }
  BK.emit('sheet', null);
}
let pend = false;
function refresh() { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; if (sheet.kind && !$('#sheet').hidden) renderSheet(true); renderBuildBar(); }); }
BK.on('change', refresh);
function paintPortraits(root) {
  $$('canvas[data-portrait]', root).forEach((cv) => {
    const d = P[cv.dataset.portrait]; if (!d) return;
    const p = BK.person(d.id), o = { id: d.id, dog: d.id === 'tizon', dead: S().fallen.some((f) => f.id === d.id), mood: BK.moodOf ? BK.moodOf(p) : 'neutral' };
    o.hurt = o.mood === 'hurt';
    BK.portrait(cv, d.look, o);
    if (cv.dataset.anim && !o.dead && BK.animatePortrait) BK.animatePortrait(cv, d.look, o);
  });
}
function renderSheet(keep) {
  const body = $('#sheetB'), st = keep ? body.scrollTop : 0;
  live = [];
  const fn = SHEETS[sheet.kind]; if (!fn) return closeSheet();
  const out = fn(sheet.arg);
  if (!out) return closeSheet();
  $('#sheetT').innerHTML = out.title;
  $('#sheet').dataset.kind = sheet.kind;
  body.innerHTML = out.html;
  out.after && out.after(body);
  paintPortraits(body);
  body.scrollTop = st;
}
/* secciones plegables: en celular la información secundaria empieza plegada; en PC, desplegada.
   El estado elegido se recuerda aunque el panel se vuelva a pintar. */
const folds = {};
const fold = (key, title, html, openPc = true, openMob = false) => `<details class="fold" data-f="${key}" ${(key in folds ? folds[key] : LAYOUT.pc ? openPc : openMob) ? 'open' : ''}><summary>${title}</summary>${html}</details>`;
document.addEventListener('toggle', (e) => { const d = e.target; if (d.matches && d.matches('details.fold')) folds[d.dataset.f] = d.open; }, true);
const bar = (label, v, invert) => { const bad = invert ? v > 65 : v < 35, mid = invert ? v > 45 : v < 55; return `<div class="nb"><span>${label}</span><div><i style="width:${Math.round(v)}%;background:${bad ? 'var(--red)' : mid ? 'var(--amber)' : 'var(--teal)'}"></i></div><b>${Math.round(v)}</b></div>`; };
const NEEDS = [['hambre', 'Comida'], ['sed', 'Agua'], ['sueno', 'Descanso'], ['salud', 'Salud'], ['estres', 'Estrés', 1], ['moral', 'Moral'], ['social', 'Compañía']];
const SK = [['combate', 'Combate'], ['inteligencia', 'Inteligencia'], ['liderazgo', 'Liderazgo'], ['medicina', 'Medicina'], ['ingenieria', 'Ingeniería'], ['negociacion', 'Negociación'], ['exploracion', 'Exploración'], ['investigacion', 'Investigación']];
const SKN = Object.fromEntries(SK);
const EMO_TXT = { joy: 'contento', anger: 'enojado', fear: 'con miedo', sad: 'triste', tired: 'agotado' };
const emoTxt = (p) => { const e = BK.emoOf && BK.emoOf(p); return e ? EMO_TXT[e] : ''; };
const stateTxt = (p) => p.away ? (p.leaving ? 'Saliendo de expedición' : 'En expedición') : p.inf && p.inf.known && p.inf.care === 'isolate' ? 'Aislado por infección' : p.quarantine > S().time ? 'En cuarentena' : (p.path && p.path.length && p._act ? 'Va a: ' : '') + ((BK.lifeText && BK.lifeText(p)) || ({ work: 'Trabajando', sleep: 'Durmiendo', walk: 'Caminando', climb: 'Subiendo / bajando', patient: 'En la enfermería', idle: 'Sin tarea' }[p.state] || 'Sin tarea')).replace('Va a: ', 'De camino · ');

const ROM = ['', 'I', 'II', 'III', 'IV'];
const SHEETS = {
  /* ---- sala ---- */
  room(id) {
    const r = BK.room(id); if (!r) return null;
    const d = CAT[r.type], s = S(), job = s.jobs.find((j) => j.room === r.id);
    V().selRoom = r.id;
    const ws = BK.workers(r), n = BK.slots(r);
    const stats = [];
    stats.push(['Tamaño', `${r.w} celda${r.w > 1 ? 's' : ''}${d.maxW ? ` (máx. ${d.maxW})` : ''} · planta ${r.lvl + 1}`]);
    if (d.power) stats.push([d.power < 0 ? 'Produce' : 'Consume', `${Math.abs(d.power * (d.power < 0 ? BK.TIER.mult[r.tier - 1] : 1))} kW${r._powered === false ? ' · <span class="bad">SIN ENERGÍA</span>' : ''}`]);
    if (n) stats.push(['Puestos', `${ws.length} / ${n}`]);
    if (d.beds) stats.push(['Camas', BK.beds(r)]);
    if (d.store) stats.push(['Almacenaje', '+' + BK.store(r)]);
    if (d.prod) stats.push(['Producción', Object.entries(d.prod).map(([k, v]) => `${fmt(v * BK.TIER.mult[r.tier - 1])} ${RES_N[k]}/h por trabajador`).join(' · ')]);
    if (d.cons) stats.push(['Gasta', Object.entries(d.cons).map(([k, v]) => `${v} ${RES_N[k]}/h`).join(' · ')]);
    if (d.air) stats.push(['Aire', `para ${Math.round(d.air * BK.TIER.mult[r.tier - 1])} personas`]);
    let html = '';
    if (job) {
      html += `<div class="prog"><div class="pl">${{ build: 'Construyendo', upgrade: 'Mejorando', expand: 'Ampliando', move: 'Trasladando' }[r.state]} · <span data-live="job"></span></div><div class="pb"><i data-live="jobbar"></i></div></div>`;
      live.push(() => { const j = s.jobs.find((x) => x.room === r.id); if (!j) return; const e = $('[data-live="job"]'), b = $('[data-live="jobbar"]'); if (e) e.textContent = `quedan ${hrs(j.total - j.t)} de juego`; if (b) b.style.width = (j.t / j.total) * 100 + '%'; });
    }
    const details = fold('room-det', 'Detalles y rendimiento', `<p class="lead">${esc(d.desc)} ${esc(d.fn)}</p><dl class="kv">${stats.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`);
    let staff = '';
    if (n) {
      staff += `<h3>Personal</h3><div class="plist">${ws.map((p) => `<div class="prow"><canvas data-portrait="${p.id}"></canvas><span><b>${esc(P[p.id].name)}</b>${d.skill ? `${SKN[d.skill]} ${P[p.id].skills[d.skill]}` : ''} · ${stateTxt(p)}</span><button class="btn sm" data-un="${p.id}">Quitar</button></div>`).join('') || '<p class="empty">Nadie trabaja aquí. Sin personal no produce.</p>'}</div>`;
      if (ws.length < n && r.state !== 'build') {
        const cands = s.people.filter((p) => !p.away && !BK.isChild(p.id) && p.room !== r.id && !(p.quarantine > s.time)).sort((a, b) => BK.skillFor(b.id, r.type) - BK.skillFor(a.id, r.type));
        staff += `<h3>Añadir trabajador</h3><div class="plist">${cands.map((p) => `<button class="prow" data-as="${p.id}"><canvas data-portrait="${p.id}"></canvas><span><b>${esc(P[p.id].name)}</b>${d.skill ? `${SKN[d.skill]} ${P[p.id].skills[d.skill]}` : ''} · ${p.room ? 'ahora en ' + esc(CAT[BK.room(p.room).type].n) : 'sin puesto'}</span><i class="plus">+</i></button>`).join('') || '<p class="empty">No hay nadie disponible.</p>'}</div>`;
      }
    }
    html += `<div class="acts">`;
    if (r.type === 'mando') { const si = BK.shelterInfo(); html += `<button class="act" data-a="shelter"><b>Nivel del refugio: ${ROM[si.lv]}</b><span>${esc(BK.SHELTER[si.lv].n)}${si.max ? '' : si.busy ? ' · consolidación en curso' : si.reqOk ? ' · listo para subir' : ' · siguiente: ' + esc(BK.SHELTER[si.next].n)}</span></button>`; }
    const u = BK.upgradeInfo(r);
    if (u) {
      const why = r.state !== 'ok' ? 'Obra en curso' : !u.reqOk ? `Requiere: ${u.reqTxt}` : BK.jobsFree() <= 0 ? 'Sin cuadrillas libres' : '';
      html += `<button class="act" data-a="upgrade" ${why ? 'data-why="' + esc(why) + '"' : ''}><b>Mejorar a nivel ${['', 'I', 'II', 'III'][u.next]}</b><span>${costHTML(u.cost)} · ${u.hours} h${why ? ' · ' + esc(why) : ''}</span><em>${esc(d.upgrade || '+40 % de rendimiento')}</em></button>`;
    } else if (!d.connector) html += `<div class="act off"><b>Mejora máxima</b><span>No admite más mejoras.</span></div>`;
    const e = BK.expandInfo(r);
    if (e) for (const sd of e.sides) html += `<button class="act" data-a="expand" data-side="${sd.side}" ${sd.ok && r.state === 'ok' ? '' : 'data-why="' + (r.state !== 'ok' ? 'Obra en curso' : 'Excava una celda libre a la ' + (sd.side === 'left' ? 'izquierda' : 'derecha')) + '"'}><b>Ampliar a la ${sd.side === 'left' ? 'izquierda' : 'derecha'}</b><span>${costHTML(e.cost)} · ${e.hours} h${sd.ok ? '' : ' · necesita celda excavada'}</span></button>`;
    if (!d.fixed && !d.connector) html += `<button class="act" data-a="move" ${r.state !== 'ok' ? 'data-why="Obra en curso"' : ''}><b>Trasladar</b><span>${costHTML(BK.moveCost(r))} · elige un sitio nuevo</span></button>`;
    const dc = BK.demolishCheck(r);
    html += `<button class="act danger" data-a="demolish" ${dc.ok ? '' : 'data-why="' + esc(dc.why) + '"'}><b>Desmontar</b><span>${dc.ok ? `Recuperas ${dc.refund} materiales` : esc(dc.why)}</span></button>`;
    html += '</div>' + staff + details;
    return {
      title: `${esc(d.n)}${r.tier > 1 ? ` <em>${['', 'I', 'II', 'III'][r.tier]}</em>` : ''}`, html,
      after(b) {
        $$('[data-un]', b).forEach((x) => (x.onclick = () => BK.unassign(x.dataset.un)));
        $$('[data-as]', b).forEach((x) => (x.onclick = () => BK.assign(x.dataset.as, r.id)));
        $$('.act[data-a]', b).forEach((x) => (x.onclick = () => {
          if (x.dataset.why) return toast(esc(x.dataset.why), 'bad');
          const a = x.dataset.a;
          if (a === 'shelter') return openSheet('level');
          if (a === 'upgrade') BK.upgrade(r.id);
          if (a === 'expand') BK.expand(r.id, x.dataset.side);
          if (a === 'move') enterMove(r);
          if (a === 'demolish') ask('Desmontar ' + d.n, `Recuperarás ${dc.refund} materiales. Quien trabaje o duerma aquí quedará sin puesto o sin cama.`, 'Desmontar', () => { BK.demolish(r.id); closeSheet(); });
        }));
      }
    };
  },
  /* ---- persona (estado en el refugio; la historia está en su archivo) ---- */
  person(id) {
    const p = BK.person(id); if (!p) return null;
    const d = P[id]; V().selPerson = id;
    const job = p.room && BK.room(p.room), bed = p.bed && BK.room(p.bed);
    const tr = BK.trust(id);
    const html = `<div class="ph"><canvas data-portrait="${id}" class="big"></canvas><div>
      <div class="meta">${d.age} años · ${esc(d.job)}<br>${esc(d.origin)}</div>
      <div class="st"><span data-live="pst">${stateTxt(p)}${emoTxt(p) ? ' · ' + emoTxt(p) : ''}</span>${p.grief > S().time ? ' · <span class="tag violet">De duelo</span>' : ''}${p.sick ? ' · <span class="tag red">Enfermo</span>' : ''}${p.inf && p.inf.known ? ` · <span class="tag green">Infectado · ${BK.infStageText(p)}</span>` : ''}</div>
      <div class="meta">Puesto: <b>${job ? esc(CAT[job.type].n) : BK.isChild(id) ? 'menor, no trabaja' : 'ninguno'}</b><br>Cama: <b>${bed ? esc(CAT[bed.type].n) : 'duerme en el suelo'}</b></div>
      <div class="trust"><span>Confianza en ti</span><div><i style="width:${Math.max(0, tr)}%"></i></div><b>${Math.round(tr)}</b></div></div></div>
      <div class="acts">
        ${BK.isChild(id) ? '' : `<button class="act pri" data-a="assign"><b>Asignar a una instalación</b><span>Toca después una sala con puestos libres</span></button>`}
        ${job ? `<button class="act" data-a="unassign"><b>Quitar del puesto</b><span>${esc(CAT[job.type].n)}</span></button>` : ''}
        <button class="act" data-a="file"><b>Su historia</b><span>Lo que sabes de ${esc(d.name)}, capítulos y relaciones</span></button>
        <button class="act" data-a="focus"><b>Centrar cámara</b><span>Ir a donde está</span></button>
      </div>
      <h3>Estado</h3><div class="needs" data-live="needs">${NEEDS.map(([k, l, inv]) => bar(l, p.needs[k], inv)).join('')}</div>
      ${fold('person-sk', 'Capacidades', `<div class="skills">${SK.map(([k, l]) => { const li = BK.learnInfo ? BK.learnInfo(d.id, k) : null; return `<div class="sk">${l}<b>${d.skills[k]}${li && li.gain ? `<small class="up">+${li.gain}</small>` : ''}</b>${li && li.lv < 10 && li.xp > 0 ? `<i class="skp" title="Práctica hacia el siguiente punto"><u style="width:${Math.round(li.prog * 100)}%"></u></i>` : ''}</div>`; }).join('')}</div><p class="hint">Las capacidades suben despacio con la práctica: trabajando en su sala, saliendo de expedición o negociando fuera.</p>`)}`;
    live.push(() => { const e = $('[data-live="pst"]'); if (e) e.textContent = stateTxt(p) + (emoTxt(p) ? ' · ' + emoTxt(p) : ''); });
    live.push(() => { const e = $('[data-live="needs"]'); if (e) e.innerHTML = NEEDS.map(([k, l, inv]) => bar(l, p.needs[k], inv)).join(''); });
    return {
      title: `${esc(d.name)} ${esc(d.surname)}`, html,
      after(b) {
        $$('.act[data-a]', b).forEach((x) => (x.onclick = () => {
          const a = x.dataset.a;
          if (a === 'assign') enterAssign(id);
          if (a === 'unassign') BK.unassign(id);
          if (a === 'focus') BK.world.focusPerson(p);
          if (a === 'file') BK.UI.openArchive(id);
        }));
      }
    };
  },
  /* ---- nivel del refugio ---- */
  level() {
    const s = S(), i = BK.shelterInfo(), cur = BK.SHELTER[i.lv];
    const list = BK.SHELTER.map((d, n) => !d ? '' : `<li class="${n === i.lv ? 'cur' : n < i.lv ? 'done' : ''}"><b>${ROM[n]} · ${esc(d.n)}</b>${n === i.lv ? ' <span class="tag">actual</span>' : n < i.lv ? ' <span class="tag">conseguido</span>' : ''}<small>${esc(d.gives.join(' · '))}</small></li>`).join('');
    let next = '';
    if (i.max) next = '<p class="lead">El refugio está en su nivel máximo.</p>';
    else {
      const j = s.jobs.find((x) => x.kind === 'level');
      const why = i.busy ? 'Consolidación en curso' : !i.reqOk ? 'Faltan hitos' : !i.afford ? 'Recursos insuficientes' : BK.jobsFree() <= 0 ? 'Sin cuadrillas libres' : '';
      next = `<h3>Siguiente: nivel ${ROM[i.next]} · ${esc(i.def.n)}</h3><p class="lead">${esc(i.def.d)}</p>
        <ul class="chk">${i.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}">${esc(r.t)}</li>`).join('')}<li class="${i.afford ? 'ok' : ''}">Obra de consolidación: ${esc(BK.costTxt(i.def.cost))} · ${i.def.hours} h</li></ul>
        ${j ? `<div class="prog"><div class="pl">Consolidando · <span data-live="lvj"></span></div><div class="pb"><i data-live="lvjb"></i></div></div>` : `<div class="acts"><button class="act" id="lvGo" ${why ? 'data-why="' + esc(why) + '"' : ''}><b>Consolidar el refugio</b><span>${costHTML(i.def.cost)} · ${i.def.hours} h${why ? ' · ' + esc(why) : ''}</span><em>Ocupa una cuadrilla de obra mientras dura</em></button></div>`}`;
    }
    return {
      title: `Refugio <em>nivel ${ROM[i.lv]}</em>`,
      html: `<p class="lead"><b>${esc(cur.n)}.</b> ${esc(cur.d)}</p>${next}<h3>Niveles</h3><ul class="lvl-list">${list}</ul><p class="hint">El nivel del refugio abre nuevas instalaciones y mejoras. La historia sigue avanzando por la campaña.</p>`,
      after(b) {
        const go = $('#lvGo', b); if (go) go.onclick = () => { if (go.dataset.why) return toast(esc(go.dataset.why), 'bad'); if (BK.levelUp().ok) openSheet('level'); };
        live.push(() => { const j = s.jobs.find((x) => x.kind === 'level'); const e = $('[data-live="lvj"]'), bb = $('[data-live="lvjb"]'); if (!j) return; if (e) e.textContent = 'quedan ' + hrs(j.total - j.t); if (bb) bb.style.width = (j.t / j.total) * 100 + '%'; });
      }
    };
  },
  /* ---- obras ---- */
  jobs() {
    const s = S(), par = BK.PARALLEL(s);
    const rows = s.jobs.map((j, i) => { const r = j.room && BK.room(j.room); return `<div class="prog"><div class="pl">${j.kind === 'level' ? `Consolidación del refugio · nivel ${ROM[j.to]}` : j.kind === 'dig' ? `Excavación · ${j.cells.length} celda(s)` : `${{ build: 'Construcción', upgrade: 'Mejora', expand: 'Ampliación', move: 'Traslado' }[j.kind]} · ${esc(CAT[r.type].n)}`} · <span data-live="j${i}"></span></div><div class="pb"><i data-live="jb${i}"></i></div></div>`; }).join('');
    return {
      title: `Obras <em>${s.jobs.length}/${par}</em>`,
      html: `<p class="lead">Cuadrillas de obra simultáneas: <b>${par}</b>. Dependen de la infraestructura: +1 por cada Taller mecánico operativo (máx. 2) y +1 con el Centro de mando mejorado a III y +1 con el refugio en nivel IV. Las obras avanzan con el tiempo de juego: acelera con ▶▶.</p>${rows || '<p class="empty">No hay obras en curso.</p>'}`,
      after() { s.jobs.forEach((j, i) => live.push(() => { const e = $(`[data-live="j${i}"]`), b = $(`[data-live="jb${i}"]`); if (e) e.textContent = 'quedan ' + hrs(j.total - j.t); if (b) b.style.width = (j.t / j.total) * 100 + '%'; })); }
    };
  },
  /* ---- menú ---- */
  menu() {
    const st = S().story;
    const html = `<div class="acts">
      <button class="act" data-a="save"><b>Guardar ahora</b><span>También se guarda solo cada 20 s y al salir.</span></button>
      <button class="act" data-a="guide"><b>${st.guide ? 'Ocultar las pistas del tutorial' : 'Mostrar las pistas del tutorial'}</b><span>El tutorial es el prólogo de la campaña: sus misiones se pueden omitir.</span></button>
      ${BK.activeMissions().some(({ m }) => m.guide) ? `<button class="act" data-a="skip"><b>Omitir el tutorial</b><span>Las misiones guiadas del prólogo se dan por saltadas; la historia sigue.</span></button>` : ''}
      <button class="act" data-a="names"><b>${V().names ? 'Ocultar' : 'Mostrar'} nombres</b><span>Etiquetas sobre cada habitante</span></button>
      <button class="act" data-a="fs"><b>Pantalla completa</b><span>Recomendado en el celular, en horizontal</span></button>
      <button class="act" data-a="zoomout"><b>Ver todo el refugio</b><span>También pellizcando con dos dedos</span></button>
      <button class="act danger" data-a="new"><b>Nueva partida</b><span>Borra la partida guardada</span></button>
    </div>
    ${fold('menu-keys', 'Controles y atajos', `<dl class="kv"><dt>Mover</dt><dd>Arrastra con un dedo (o el ratón / flechas)</dd><dt>Zoom</dt><dd>Pellizca con dos dedos (o rueda)</dd><dt>Seleccionar</dt><dd>Toca una sala o a una persona</dd><dt>Tiempo</dt><dd>❚❚ pausa · ▶ normal · ▶▶ rápido (×3)</dd><dt>Teclado</dt><dd>1–9 secciones · B construir · P o Espacio pausa · F rápido · M menú · +/− zoom · Esc cerrar</dd></dl>`, true, true)}
    ${fold('menu-state', 'Estado del prototipo v0.11', `<ul class="chk"><li class="ok">Campaña por bloques de misiones, con requisitos, objetivos, decisiones y consecuencias persistentes</li><li class="ok">Registro de decisiones y crónica que consultan misiones y acontecimientos</li><li class="ok">Descubrimiento progresivo de cada superviviente, confianza, relaciones dinámicas y evolución psicológica</li><li class="ok">Muerte permanente (expediciones, asaltos, accidentes, peleas, enfermedad, decisiones) con duelo y reacciones</li><li class="ok">Llegadas como acontecimientos con decisión · construcción libre condicionada por campaña, investigación y objetos</li>
    <li>Contenido: solo el Bloque 0 (prólogo, BORRADOR pendiente de aprobación). El Bloque 1 y siguientes no existen hasta que los diseñes.</li><li>Llegadas y episodios personales heredados de v0.1: borradores pendientes de revisión.</li><li class="ok">Arte v0.4: estilo cómic procedural, salas con materiales e instalaciones, escaleras de mano verticales, ficha de personaje ilustrada</li><li>El arte se genera por código: no hay ilustraciones pintadas a mano. La ficha no muestra equipo porque no existe un sistema de equipamiento.</li><li class="ok">Interfaz v0.5: distribución compacta para Android (barra lateral, recursos secundarios y secciones en desplegables, paneles plegables) y distribución propia para PC (panel lateral con supervivientes, misión fija y atajos de teclado)</li><li class="ok">Personajes v0.5: retratos en tres cuartos con luz y sombra de cómic; figuras articuladas con la misma cara que el retrato, ropa por personaje y animaciones de andar, correr, trabajar según la sala, descansar, sentarse, hablar y subir escaleras</li><li class="ok">Vida v0.6: cada habitante decide solo qué hacer (dormir según su horario, comer, trabajar en su turno, echar una mano, conversar, reunirse, visitar enfermos, aficiones de su ficha, estar a solas) según necesidades, personalidad y relaciones; conversaciones según lo que pasa en el refugio; emociones visibles en cara y cuerpo</li><li class="ok">Llegadas sin plazo: esperan en la puerta hasta que decides, y llegan más espaciadas</li><li class="ok">Refugio v0.7: cuatro niveles de refugio con hitos reales y obra de consolidación que abren instalaciones; cada sala se ve distinta en sus niveles I, II y III (deteriorada, arreglada, terminada)</li><li class="ok">Infección v0.8: mordidas y fluidos causan una enfermedad con etapas que se puede superar con cuidados; decisiones de tratar, aislar, cauterizar, vigilar, atar o poner fin; quien muere por la infección se levanta; cinco variantes y zonas con distinta densidad; el ruido del refugio atrae asaltos</li><li class="ok">Mundo v0.9: cinco regiones con hordas y tormentas; lugares por descubrir con existencias que se agotan; camioneta (combustible y desgaste) y barcazas; encuentros en ruta; cuatro comunidades autónomas con comercio, ayuda, pactos, tributos y asaltos</li><li>Exterior: no hay control directo de los personajes fuera del refugio, ni tren, ni mar, ni elección de equipamiento.</li><li class="ok">Tecnología v0.10: 49 investigaciones en ocho ramas con especializaciones excluyentes y efectos reales; fabricación de munición, componentes y biodiésel</li><li class="ok">Dificultad v0.10: Accesible, Normal, Dura, Extrema o personalizada (nueve aspectos); se cambia desde el menú</li><li>Las investigaciones no añaden salas ni gráficos nuevos: sus efectos se notan en la simulación, no en el aspecto del refugio.</li><li class="ok">Expediciones v0.11: equipamiento que se fabrica, se encuentra y se pierde; draisina por la vía y lancha por la costa; exploración en directo con control del grupo (registrar, golpear, disparar, retirarse)</li><li class="ok">Aprendizaje: las capacidades suben con la práctica · decoración de salas visible con efecto en la moral</li><li class="ok">Llegadas por ruta, costa, radio o aviso de comunidades (borrador) · colapso progresivo por regiones y región selvática provisional (borrador)</li><li class="ok">Ambientación: Valdoria, país ficticio, con mapa propio</li><li>Pendiente (fases siguientes): personalización estética del refugio, tren y mar.</li><li>No implementado: nacimientos, facciones jugables, combate táctico, equipamiento por personaje.</li></ul>`, false, false)}`;
    return {
      title: 'Menú', html,
      after(b) {
        $$('.act', b).forEach((x) => (x.onclick = () => {
          const a = x.dataset.a;
          if (a === 'save') BK.save(true);
          if (a === 'guide') { st.guide = !st.guide; BK.changed(); renderSheet(true); }
          if (a === 'skip') ask('Omitir el tutorial', 'Las misiones guiadas del prólogo se marcarán como omitidas. La campaña continúa con la siguiente misión narrativa.', 'Omitir', () => { BK.skipGuide(); closeSheet(); });
          if (a === 'names') { V().names = !V().names; renderSheet(true); }
          if (a === 'fs') fullscreen();
          if (a === 'zoomout') BK.world.zoom(1 / 1.6);
          if (a === 'new') ask('Nueva partida', 'Se borrará la partida guardada en este dispositivo y empezarás desde el día 1.', 'Empezar de cero', () => { BK.wipe(); closeSheet(); BK.newGame(); });
        }));
      }
    };
  },
  /* ---- detalle de catálogo ---- */
  cat(type) {
    const d = CAT[type], st = BK.typeStatus(type);
    return {
      title: esc(d.n),
      html: `<p class="lead">${esc(d.desc)}</p><dl class="kv"><dt>Función</dt><dd>${esc(d.fn)}</dd><dt>Dimensiones</dt><dd>${d.w} celda${d.w > 1 ? 's' : ''} de ancho × 1 planta${d.maxW ? ` · ampliable hasta ${d.maxW}` : ''}</dd><dt>Coste</dt><dd>${costHTML(d.cost)}</dd><dt>Tiempo de obra</dt><dd>${d.time} h de juego</dd>
        ${d.power ? `<dt>Energía</dt><dd>${d.power < 0 ? 'produce ' + -d.power : 'consume ' + d.power} kW</dd>` : ''}${d.slots ? `<dt>Puestos</dt><dd>${d.slots}${d.skill ? ' · capacidad: ' + SKN[d.skill] : ''}</dd>` : ''}
        ${d.benefit ? `<dt>Beneficio</dt><dd>${esc(d.benefit)}</dd>` : ''}<dt>Mejoras</dt><dd>${d.connector ? 'No se mejora' : esc(d.upgrade || 'Niveles II y III: +40 % y +80 % de rendimiento')}</dd></dl>
        <h3>Requisitos</h3><ul class="chk">${st.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}">${esc(r.t)}</li>`).join('')}<li class="${st.afford ? 'ok' : ''}">Recursos: ${esc(BK.costTxt(d.cost) || 'ninguno')}</li></ul>
        <p class="hint">Cada instalación depende del nivel del refugio y de lo que ya se consiguió: investigación, otras salas, objetos de expediciones, personas con la capacidad necesaria o la campaña.</p>
        ${st.unlocked ? `<button class="btn pri wide" id="placeBtn">Elegir ubicación</button>` : '<p class="bad">Aún no se dan los requisitos.</p>'}`,
      after(b) { const pb = $('#placeBtn', b); if (pb) pb.onclick = () => { closeSheet(); if (!V().mode) enterBuild(); pickType(type); }; }
    };
  }
};

/* ---------- modales ---------- */
function ask(title, text, ok, fn) {
  openModal(`<div class="wh"><h2>${esc(title)}</h2><button class="x" aria-label="Cerrar">×</button></div><div class="wb pad"><p>${esc(text)}</p><div class="row"><button class="btn" id="aNo">Cancelar</button><button class="btn danger" id="aYes">${esc(ok)}</button></div></div>`, 'small');
  $('#aNo').onclick = closeModal; $('#aYes').onclick = () => { closeModal(); fn(); };
}
const modalQ = [];
let modalSticky = false;
/* sticky: el modal exige una decisión (no se cierra tocando fuera) */
function openModal(html, cls = '', opt = {}) {
  const w = $('#win'); w.className = 'win ' + cls; w.innerHTML = html; $('#modal').hidden = false;
  modalSticky = !!opt.sticky;
  $$('.x', w).forEach((x) => (x.onclick = closeModal)); w.scrollTop = 0;
  paintPortraits(w);
}
/* encola un modal si ya hay otro abierto (resultados, muertes, comienzos de bloque) */
function queueModal(fn) { if ($('#modal').hidden) fn(); else modalQ.push(fn); }
function closeModal() {
  $('#modal').hidden = true; $('#win').innerHTML = ''; modalSticky = false;
  const next = modalQ.shift(); if (next) setTimeout(next, 120);
}

/* ---------- modo construcción ---------- */
function enterBuild() {
  closeSheet();
  Object.assign(V(), { mode: 'build', type: null, preview: null, dig: [] });
  setNav(false); $('#buildbar').hidden = false;
  $$('#bar button[data-p]').forEach((b) => b.classList.toggle('on', b.dataset.p === 'build'));
  renderBuildBar(); setConfirm(null); BK.world.clampCam();
  BK.emit('build-open');
}
function exitMode() {
  Object.assign(V(), { mode: null, type: null, preview: null, dig: [], moveRoom: null });
  $('#buildbar').hidden = true; setNav(true); $('#modeTip').hidden = true;
  $$('#bar button[data-p="build"]').forEach((b) => b.classList.remove('on'));
  setConfirm(null); BK.world.clampCam();
  BK.emit('build-close');
}
function pickType(type) {
  const v = V();
  if (type === 'dig') { Object.assign(v, { mode: 'dig', type: null, preview: null, dig: [] }); modeTip('Toca celdas de roca marcadas con «+» para excavarlas (puedes elegir varias).'); }
  else { Object.assign(v, { mode: 'build', type, preview: null }); modeTip(`Toca una zona excavada para colocar: ${CAT[type].n} (${CAT[type].w} celda${CAT[type].w > 1 ? 's' : ''}). Verde = válido.`); }
  setConfirm(null); renderBuildBar();
}
function renderBuildBar() {
  if ($('#buildbar').hidden) return;
  const s = S(), v = V();
  const order = [...BK.ORDER].sort((a, b) => { const A = BK.typeStatus(a), B = BK.typeStatus(b); return (B.unlocked - A.unlocked) || (B.afford - A.afford); });
  const cards = order.map((k) => {
    const d = CAT[k], st = BK.typeStatus(k);
    const cls = st.unlocked ? (st.afford ? '' : 'poor') : 'lock';
    const note = !st.unlocked ? (st.reqs.find((r) => !r.ok) || {}).t || '' : '';
    return `<div class="card ${cls} ${v.type === k ? 'on' : ''} v-${d.vis}" data-k="${k}"><button class="cb" data-k="${k}"><b>${esc(d.n)}</b><span class="dim">${d.w}×1${d.connector ? ' · conector' : ''}</span><span class="cs">${note ? '🔒 ' + esc(note) : costHTML(d.cost)}</span></button><button class="ci" data-i="${k}" aria-label="Detalles">i</button></div>`;
  }).join('');
  $('#cat').innerHTML = `<div class="card dig ${v.mode === 'dig' ? 'on' : ''}"><button class="cb" data-k="dig"><b>Excavar</b><span class="dim">1 celda</span><span class="cs">${costHTML({ mat: BK.EXCAVATE.mat })}/celda</span></button></div>` + cards;
  $('#bInfo').textContent = `Obras ${s.jobs.length}/${BK.PARALLEL(s)}`;
  const si = BK.shelterInfo(), lb = $('#bLvl');
  lb.textContent = `Refugio ${ROM[si.lv]}${si.busy ? ' · subiendo' : ''}`;
  lb.classList.toggle('ready', !si.max && !si.busy && si.reqOk);
  lb.onclick = () => openSheet('level');
  $$('#cat .cb').forEach((b) => (b.onclick = () => {
    const k = b.dataset.k;
    if (k !== 'dig' && !BK.typeStatus(k).unlocked) return openSheet('cat', k);
    pickType(k);
  }));
  $$('#cat .ci').forEach((b) => (b.onclick = () => openSheet('cat', b.dataset.i)));
}
function modeTip(t) { $('#modeTip').innerHTML = t; $('#modeTip').hidden = false; }
let confirmFn = null;
function setConfirm(html, ok, fn, okLabel = 'Confirmar') {
  const c = $('#confirm');
  if (!html) { c.hidden = true; confirmFn = null; return; }
  c.hidden = false; confirmFn = fn;
  $('#cTxt').innerHTML = html;
  $('#cOk').textContent = okLabel; $('#cOk').disabled = !ok;
}
function placeAt(type, cell, ignore) {
  const w = ignore ? ignore.w : CAT[type].w;
  const tries = [cell.c - Math.floor((w - 1) / 2)];
  for (let i = 0; i < w; i++) tries.push(cell.c - i);
  for (const c0 of tries) { const r = BK.canPlace(type, cell.l, c0, ignore); if (r.ok) return { l: cell.l, c: c0, ok: true }; }
  const c0 = Math.max(0, Math.min(G.COLS - w, tries[0]));
  return { l: cell.l, c: c0, ...BK.canPlace(type, cell.l, c0, ignore) };
}
function enterMove(r) {
  closeSheet();
  Object.assign(V(), { mode: 'move', type: r.type, moveRoom: r.id, preview: null, selRoom: r.id });
  setNav(false); $('#buildbar').hidden = true;
  modeTip(`Toca el nuevo sitio para «${CAT[r.type].n}». <button class="btn sm" id="mvCancel">Cancelar</button>`);
  $('#mvCancel').onclick = exitMode;
}
function enterAssign(pid) {
  closeSheet();
  Object.assign(V(), { mode: 'assign', selPerson: pid });
  setNav(false);
  modeTip(`Toca una instalación con puesto libre para <b>${esc(P[pid].name)}</b>. <button class="btn sm" id="asCancel">Cancelar</button>`);
  $('#asCancel').onclick = exitMode;
}

/* ---------- toques en el mundo ---------- */
BK.on('tap', ({ cell, person, room }) => {
  const v = V(), s = S();
  if (v.mode === 'build') {
    if (!v.type) return toast('Elige primero una instalación en el catálogo inferior.');
    if (!cell) return;
    const pr = placeAt(v.type, cell); v.preview = pr;
    const d = CAT[v.type];
    setConfirm(`<b>${esc(d.n)}</b> · planta ${pr.l + 1} · ${costHTML(d.cost)} · ${d.time} h<br>${pr.ok ? '<span class="good">Ubicación válida</span>' : `<span class="bad">${esc(pr.why)}</span>`}`, pr.ok, () => {
      const res = BK.build(v.type, pr.l, pr.c);
      if (res.ok) { exitMode(); V().selRoom = res.room.id; openSheet('room', res.room.id); }
    }, 'Construir');
    return;
  }
  if (v.mode === 'move') {
    if (!cell) return;
    const r = BK.room(v.moveRoom), pr = placeAt(r.type, cell, r); v.preview = pr;
    setConfirm(`Trasladar <b>${esc(CAT[r.type].n)}</b> · ${costHTML(BK.moveCost(r))}<br>${pr.ok ? '<span class="good">Ubicación válida</span>' : `<span class="bad">${esc(pr.why)}</span>`}`, pr.ok, () => { if (BK.move(r.id, pr.l, pr.c).ok) exitMode(); }, 'Trasladar');
    return;
  }
  if (v.mode === 'dig') {
    if (!cell) return;
    const i = v.dig.findIndex(([l, c]) => l === cell.l && c === cell.c);
    if (i >= 0) {
      v.dig.splice(i, 1);
      const keep = [], set = new Set();
      let changedSel = true; const rest = [...v.dig];
      while (changedSel) { changedSel = false; for (let k = rest.length - 1; k >= 0; k--) { const [l, c] = rest[k]; if (BK.canDig(l, c, set).ok) { keep.push(rest[k]); set.add(l * 100 + c); rest.splice(k, 1); changedSel = true; } } }
      v.dig = keep;
    } else {
      const ex = new Set(v.dig.map(([l, c]) => l * 100 + c));
      const chk = BK.canDig(cell.l, cell.c, ex);
      if (!chk.ok) { toast(esc(chk.why), 'bad'); return; }
      v.dig.push([cell.l, cell.c]);
    }
    const cost = BK.digCost(v.dig), mins = Math.round(BK.EXCAVATE.hours * 60 * v.dig.length * (v.dig.some(([l]) => l >= G.DEEP) ? 1.6 : 1));
    setConfirm(v.dig.length ? `Excavar <b>${v.dig.length}</b> celda(s) · ${costHTML({ mat: cost })} · ${hrs(mins)}` : null, v.dig.length && s.res.mat >= cost, () => { if (BK.dig(v.dig).ok) { v.dig = []; setConfirm(null); } }, 'Excavar');
    return;
  }
  if (v.mode === 'assign') {
    if (room && BK.slots(room)) { if (BK.assign(v.selPerson, room.id).ok) { exitMode(); openSheet('room', room.id); } }
    else toast('Toca una instalación con puestos de trabajo.', 'bad');
    return;
  }
  if (person) { V().selRoom = null; closeSheet(); BK.UI.openCard(person.id, 'info'); return; }
  if (room && !CAT[room.type].connector) { V().selPerson = null; openSheet('room', room.id); return; }
  if (cell && S().cells[cell.l][cell.c] === 'rock') toast('Roca. Abre <b>Construir → Excavar</b> para abrir espacio.');
  if (cell && S().cells[cell.l][cell.c] === 'sealed') toast('Sección sellada. Abrirla depende de la campaña.');
  closeSheet();
});
BK.on('speed', () => updateHUD());

/* ---------- pantalla completa y orientación ---------- */
function fullscreen() {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return toast('Este navegador no permite pantalla completa. Usa «Añadir a pantalla de inicio».');
  Promise.resolve(req.call(el)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => toast('No se pudo activar la pantalla completa.', 'bad'));
}
function checkRotate() {
  const portrait = innerHeight > innerWidth * 1.05 && innerWidth < 700;
  $('#rotate').hidden = !portrait || rotateDismissed;
}
let rotateDismissed = false;
$('#rotOk').onclick = () => { rotateDismissed = true; checkRotate(); };
$('#rotFs').onclick = () => { rotateDismissed = true; checkRotate(); fullscreen(); };
addEventListener('resize', () => { checkRotate(); BK.world.resize(); });

/* ---------- cierre de paneles ---------- */
$('#sheetX').onclick = closeSheet;
$('#modal').addEventListener('click', (e) => { if (e.target === $('#modal') && !modalSticky) closeModal(); });
$('#bExit').onclick = exitMode;
// aviso (una vez por nivel) cuando el refugio cumple los hitos del siguiente nivel
setInterval(() => {
  const s = S(); if (!s || !BK.shelterInfo) return;
  const i = BK.shelterInfo();
  if (i.max || i.busy || !i.reqOk || s.flags['lvready_' + i.next]) return;
  s.flags['lvready_' + i.next] = true;
  toast(`El refugio puede subir a nivel ${ROM[i.next]}: <b>${esc(i.def.n)}</b>. Centro de mando → Nivel del refugio.`, 'good');
}, 3000);
$('#cOk').onclick = () => confirmFn && confirmFn();
$('#cNo').onclick = () => { V().preview = null; V().dig = []; setConfirm(null); };
/* atajos de teclado (PC): 1–9 secciones, B construir, P o Espacio pausa, F rápido, M menú, +/− zoom, flechas mover */
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('#modal').hidden) return;
  const n = +e.key;
  if (n >= 1 && n <= NAV.length) { navGo(NAV[n - 1][0]); return; }
  const k = e.key.toLowerCase();
  if (k === 'b') navGo('build');
  else if (k === 'p') BK.setSpeed(S().speed ? 0 : 1);
  else if (k === 'f') BK.setSpeed(2);
  else if (k === 'm') { if (V().mode) exitMode(); openSheet('menu'); }
  else if (e.key === '+' || e.key === '=') BK.world.zoom(1.2);
  else if (e.key === '-') BK.world.zoom(1 / 1.2);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrops(); if (!$('#modal').hidden) { if (!modalSticky) closeModal(); } else if (V().mode) exitMode(); else closeSheet(); } if (e.key === ' ' && !e.target.closest('input')) { e.preventDefault(); BK.setSpeed(S().speed ? 0 : 1); } });

/* ---------- API compartida con ui-story.js ---------- */
BK.UI = { renderRoster, applyLayout, $, $$, esc, fmt, hrs, RES_N, costHTML, toast, openSheet, closeSheet, renderSheet, SHEETS, openModal, closeModal, queueModal, ask, bar, NEEDS, SK, SKN, stateTxt, enterAssign, live: (f) => live.push(f), hud: (f) => hudHooks.push(f), enterBuild, exitMode, paintPortraits, sheetKind: () => sheet.kind };

/* ---------- arranque ---------- */
BK.on('load', () => {
  modalQ.length = 0;
  closeSheet(); closeModal(); exitMode();
  BK.world.restore(S().cam);
  updateHUD();
});
function boot() {
  buildHUD(); buildBar(); applyLayout();
  if (!BK.load()) BK.newGame();
  checkRotate();
  let last = performance.now(), acc = 0;
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    BK.step(dt);
    BK.world.render(dt);
    acc += dt; if (acc > 0.25) { acc = 0; updateHUD(); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
(document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).then(boot);
}
