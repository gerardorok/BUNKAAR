/* BUNKAAR — interfaz táctil: HUD, modo construcción, excavación, asignación, fichas,
   archivo, misiones, investigación, progresión, tutorial, menú y arranque. */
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
const costHTML = (cost) => Object.entries(cost).map(([k, v]) => `<span class="cost ${(S().res[k] || 0) >= v ? '' : 'no'}">${BK.icon(k === 'mat' ? 'mat' : k, 'currentColor')}${Math.round(v)}</span>`).join('') || '<span class="cost">Gratis</span>';

/* ---------- insets para la cámara ---------- */
BK.ui = {
  insets() {
    const top = ($('#hud') || {}).offsetHeight || 0;
    const bot = Math.max(($('#bar') && !$('#bar').hidden ? $('#bar').offsetHeight : 0), ($('#buildbar') && !$('#buildbar').hidden ? $('#buildbar').offsetHeight : 0));
    return { top, bottom: bot };
  }
};

/* ---------- avisos ---------- */
function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.innerHTML = msg;
  $('#toasts').prepend(t);
  while ($('#toasts').children.length > 3) $('#toasts').lastChild.remove();
  setTimeout(() => t.classList.add('out'), 3600);
  setTimeout(() => t.remove(), 4200);
}
BK.on('fail', (why) => toast(esc(why), 'bad'));
BK.on('log', (e) => { if (['good', 'level', 'arrive', 'grief', 'mystery', 'conflict'].includes(e.c)) toast(e.msg, e.c); });
BK.on('xp', ({ n, why }) => {
  const b = $('#lvl'); if (!b || !n) return;
  const f = document.createElement('span'); f.className = 'xpf'; f.textContent = `+${n} XP · ${why}`;
  b.appendChild(f); setTimeout(() => f.remove(), 1800);
});
BK.on('saved', (manual) => { if (manual) toast('Partida guardada en este dispositivo.', 'good'); const s = $('#saveDot'); if (s) { s.classList.add('on'); setTimeout(() => s.classList.remove('on'), 900); } });

/* ---------- HUD superior ---------- */
const RES_CHIPS = [
  ['people', 'people'], ['food', 'food'], ['water', 'water'], ['power', 'power'], ['mat', 'mat'], ['med', 'med'], ['ammo', 'ammo'], ['research', 'flask']
];
function buildHUD() {
  $('#res').innerHTML = RES_CHIPS.map(([k, ic]) => `<button class="chip" data-k="${k}" aria-label="${k}">${BK.icon(ic, 'currentColor')}<b></b><i></i></button>`).join('');
  $$('#res .chip').forEach((b) => (b.onclick = () => { openSheet('res', b.dataset.k); tutEvent('res'); }));
  $('#lvl').onclick = () => openSheet('level');
  $('#jobs').onclick = () => openSheet('jobs');
  $('#bMenu').onclick = () => openSheet('menu');
  $$('#speed button').forEach((b) => (b.onclick = () => BK.setSpeed(+b.dataset.s)));
  $('#arrAlert').onclick = openArrival;
}
function updateHUD() {
  const s = S(), r = BK.rates(), cap = BK.cap(), pw = s._power || { prod: 0, need: 0 };
  for (const b of $$('#res .chip')) {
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
  $('#clock').innerHTML = `<b>Día ${BK.day()}</b> ${BK.clock()}${BK.isNight() ? ' <span class="night">noche</span>' : ''}`;
  const L = BK.LEVELS[s.level], cur = BK.LEVELS[s.level - 1];
  $('#lvlN').textContent = s.level;
  $('#lvlX').textContent = L ? `${s.xp}/${L.xp} XP` : `${s.xp} XP · máx.`;
  $('#lvlBar').style.width = L ? Math.min(100, ((s.xp - cur.xp) / (L.xp - cur.xp)) * 100) + '%' : '100%';
  $$('#speed button').forEach((b) => b.classList.toggle('on', +b.dataset.s === s.speed));
  const par = BK.PARALLEL(s.level, s);
  $('#jobs').innerHTML = `${BK.icon('hammer', 'currentColor')}<b>${s.jobs.length}/${par}</b>`;
  $('#jobs').classList.toggle('busy', s.jobs.length > 0);
  const a = BK.arrival();
  $('#arrAlert').hidden = !a;
  if (a) $('#arrAlert').innerHTML = `${BK.icon('bell', 'currentColor')}<span><b>${esc(a.title)}</b>Infectados en ${hrs(Math.max(0, a.st.deadline - s.time))}</span>`;
  const away = s.missions.active;
  $('#misAlert').hidden = !away.length;
  if (away.length) $('#misAlert').innerHTML = `${BK.icon('flag', 'currentColor')}<span>${away.map((m) => `${esc(BK.MISSIONS.find((x) => x.id === m.id).n)} · vuelve en ${hrs(m.ends - s.time)}`).join('<br>')}</span>`;
  $('#bar [data-p="research"]').classList.toggle('dot', !s.research.active && Object.values(BK.RESEARCH).some((x, i) => s.level >= x.lvl && !s.research.done.includes(Object.keys(BK.RESEARCH)[i])));
  $('#bar [data-p="missions"]').classList.toggle('dot', BK.MISSIONS.some((m) => BK.missionStatus(m).state === 'available'));
  for (const f of live) f();
}

/* ---------- barra inferior ---------- */
function buildBar() {
  const items = [['build', 'Construir', 'hammer'], ['people', 'Habitantes', 'people'], ['missions', 'Misiones', 'flag'], ['research', 'Investigar', 'flask'], ['log', 'Registro', 'file']];
  $('#bar').innerHTML = items.map(([k, l, ic]) => `<button data-p="${k}">${BK.icon(ic, 'currentColor')}<span>${l}</span></button>`).join('');
  $$('#bar button').forEach((b) => (b.onclick = () => { if (b.dataset.p === 'build') enterBuild(); else openSheet(b.dataset.p); }));
}

/* ---------- hoja lateral ---------- */
let sheet = { kind: null, arg: null }, live = [];
function openSheet(kind, arg) {
  sheet = { kind, arg };
  renderSheet();
  $('#sheet').hidden = false;
  $$('#bar button').forEach((b) => b.classList.toggle('on', b.dataset.p === kind));
}
function closeSheet() {
  $('#sheet').hidden = true; sheet = { kind: null }; live = [];
  $$('#bar button').forEach((b) => b.classList.remove('on'));
  if (!V().mode) { V().selRoom = null; V().selPerson = null; }
}
let pend = false;
function refresh() { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; if (sheet.kind && !$('#sheet').hidden) renderSheet(true); renderBuildBar(); }); }
BK.on('change', refresh);
function renderSheet(keep) {
  const body = $('#sheetB'), st = keep ? body.scrollTop : 0;
  live = [];
  const fn = SHEETS[sheet.kind]; if (!fn) return closeSheet();
  const out = fn(sheet.arg);
  if (!out) return closeSheet();
  $('#sheetT').innerHTML = out.title;
  body.innerHTML = out.html;
  out.after && out.after(body);
  body.scrollTop = st;
  $$('[data-portrait]', body).forEach((cv) => { const d = P[cv.dataset.portrait]; if (d) BK.portrait(cv, d.look, { dog: d.id === 'tizon' }); });
}
const bar = (label, v, invert) => { const bad = invert ? v > 65 : v < 35, mid = invert ? v > 45 : v < 55; return `<div class="nb"><span>${label}</span><div><i style="width:${Math.round(v)}%;background:${bad ? '#d0503f' : mid ? '#e2a654' : '#6fb3a6'}"></i></div><b>${Math.round(v)}</b></div>`; };
const NEEDS = [['hambre', 'Comida'], ['sed', 'Agua'], ['sueno', 'Descanso'], ['salud', 'Salud'], ['estres', 'Estrés', 1], ['moral', 'Moral']];
const SK = [['combate', 'Combate'], ['inteligencia', 'Inteligencia'], ['liderazgo', 'Liderazgo'], ['medicina', 'Medicina'], ['ingenieria', 'Ingeniería'], ['negociacion', 'Negociación'], ['exploracion', 'Exploración'], ['investigacion', 'Investigación']];
const SKN = Object.fromEntries(SK);
const stateTxt = (p) => p.away ? (p.leaving ? 'Saliendo de expedición' : 'En expedición') : p.quarantine > S().time ? 'En cuarentena' : ({ work: 'Trabajando', sleep: 'Durmiendo', walk: 'Caminando', climb: 'Subiendo / bajando', patient: 'En la enfermería', idle: 'Sin tarea' }[p.state] || 'Sin tarea');

const SHEETS = {
  /* ---- sala ---- */
  room(id) {
    const r = BK.room(id); if (!r) return null;
    const d = CAT[r.type], s = S(), job = s.jobs.find((j) => j.room === r.id);
    V().selRoom = r.id;
    const ws = BK.workers(r), n = BK.slots(r);
    const stats = [];
    stats.push(['Tamaño', `${r.w} celda${r.w > 1 ? 's' : ''}${d.maxW ? ` (máx. ${d.maxW})` : ''} · nivel ${r.lvl + 1}`]);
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
    const details = `<h3>Detalles</h3><p class="lead">${esc(d.desc)} ${esc(d.fn)}</p><dl class="kv">${stats.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    let staff = '';
    if (n) {
      staff += `<h3>Personal</h3><div class="plist">${ws.map((p) => `<div class="prow"><canvas data-portrait="${p.id}"></canvas><span><b>${esc(P[p.id].name)}</b>${d.skill ? `${SKN[d.skill]} ${P[p.id].skills[d.skill]}` : ''} · ${stateTxt(p)}</span><button class="btn sm" data-un="${p.id}">Quitar</button></div>`).join('') || '<p class="empty">Nadie trabaja aquí. Sin personal no produce.</p>'}</div>`;
      if (ws.length < n && r.state !== 'build') {
        const cands = s.people.filter((p) => !p.away && !BK.isChild(p.id) && p.room !== r.id && !(p.quarantine > s.time)).sort((a, b) => BK.skillFor(b.id, r.type) - BK.skillFor(a.id, r.type));
        staff += `<h3>Añadir trabajador</h3><div class="plist">${cands.map((p) => `<button class="prow" data-as="${p.id}"><canvas data-portrait="${p.id}"></canvas><span><b>${esc(P[p.id].name)}</b>${d.skill ? `${SKN[d.skill]} ${P[p.id].skills[d.skill]}` : ''} · ${p.room ? 'ahora en ' + esc(CAT[BK.room(p.room).type].n) : 'sin puesto'}</span><i class="plus">+</i></button>`).join('') || '<p class="empty">No hay nadie disponible.</p>'}</div>`;
      }
    }
    html += `<div class="acts">`;
    const u = BK.upgradeInfo(r);
    if (u) {
      const why = r.state !== 'ok' ? 'Obra en curso' : s.level < u.lvl ? `Requiere refugio nivel ${u.lvl}` : BK.jobsFree() <= 0 ? 'Sin obreros libres' : '';
      html += `<button class="act" data-a="upgrade" ${why ? 'data-why="' + esc(why) + '"' : ''}><b>Mejorar a nivel ${u.next}</b><span>${costHTML(u.cost)} · ${u.hours} h${why ? ' · ' + why : ''}</span><em>${esc(d.upgrade || '+40 % de rendimiento')}</em></button>`;
    } else if (!d.connector) html += `<div class="act off"><b>Nivel máximo</b><span>No admite más mejoras.</span></div>`;
    const e = BK.expandInfo(r);
    if (e) for (const sd of e.sides) html += `<button class="act" data-a="expand" data-side="${sd.side}" ${sd.ok && r.state === 'ok' ? '' : 'data-why="' + (r.state !== 'ok' ? 'Obra en curso' : 'Excava una celda libre a la ' + (sd.side === 'left' ? 'izquierda' : 'derecha')) + '"'}><b>Ampliar a la ${sd.side === 'left' ? 'izquierda' : 'derecha'}</b><span>${costHTML(e.cost)} · ${e.hours} h${sd.ok ? '' : ' · necesita celda excavada'}</span></button>`;
    if (!d.fixed && !d.connector) html += `<button class="act" data-a="move" ${r.state !== 'ok' ? 'data-why="Obra en curso"' : ''}><b>Trasladar</b><span>${costHTML(BK.moveCost(r))} · elige un sitio nuevo</span></button>`;
    const dc = BK.demolishCheck(r);
    html += `<button class="act danger" data-a="demolish" ${dc.ok ? '' : 'data-why="' + esc(dc.why) + '"'}><b>Desmontar</b><span>${dc.ok ? `Recuperas ${dc.refund} materiales` : esc(dc.why)}</span></button>`;
    html += '</div>' + staff + details;
    return {
      title: `${esc(d.n)}${r.tier > 1 ? ` <em>${['', 'II', 'III'][r.tier - 1]}</em>` : ''}`, html,
      after(b) {
        $$('[data-un]', b).forEach((x) => (x.onclick = () => BK.unassign(x.dataset.un)));
        $$('[data-as]', b).forEach((x) => (x.onclick = () => BK.assign(x.dataset.as, r.id)));
        $$('.act[data-a]', b).forEach((x) => (x.onclick = () => {
          if (x.dataset.why) return toast(esc(x.dataset.why), 'bad');
          const a = x.dataset.a;
          if (a === 'upgrade') BK.upgrade(r.id);
          if (a === 'expand') BK.expand(r.id, x.dataset.side);
          if (a === 'move') enterMove(r);
          if (a === 'demolish') ask('Desmontar ' + d.n, `Recuperarás ${dc.refund} materiales. Quien trabaje o duerma aquí quedará sin puesto o sin cama.`, 'Desmontar', () => { BK.demolish(r.id); closeSheet(); });
        }));
      }
    };
  },
  /* ---- persona ---- */
  person(id) {
    const p = BK.person(id); if (!p) return null;
    const d = P[id], s = S(); V().selPerson = id;
    const job = p.room && BK.room(p.room), bed = p.bed && BK.room(p.bed);
    const html = `<div class="ph"><canvas data-portrait="${id}" class="big"></canvas><div>
      <div class="meta">${d.age} años · ${esc(d.job)}<br>${esc(d.origin)}</div>
      <div class="st">${stateTxt(p)}</div>
      <div class="meta">Puesto: <b>${job ? esc(CAT[job.type].n) : BK.isChild(id) ? 'menor, no trabaja' : 'ninguno'}</b><br>Cama: <b>${bed ? esc(CAT[bed.type].n) : 'duerme en el suelo'}</b></div></div></div>
      <div class="acts">
        ${BK.isChild(id) ? '' : `<button class="act pri" data-a="assign"><b>Asignar a una instalación</b><span>Toca después una sala con puestos libres</span></button>`}
        ${job ? `<button class="act" data-a="unassign"><b>Quitar del puesto</b><span>${esc(CAT[job.type].n)}</span></button>` : ''}
        <button class="act" data-a="focus"><b>Centrar cámara</b><span>Ir a donde está</span></button>
        <button class="act" data-a="file"><b>Abrir su archivo</b><span>Historia, capítulos, relaciones</span></button>
      </div>
      <h3>Estado</h3><div class="needs" data-live="needs">${NEEDS.map(([k, l, inv]) => bar(l, p.needs[k], inv)).join('')}</div>
      <h3>Capacidades</h3><div class="skills">${SK.map(([k, l]) => `<div class="sk">${l}<b>${d.skills[k]}</b></div>`).join('')}</div>`;
    live.push(() => { const e = $('[data-live="needs"]'); if (e) e.innerHTML = NEEDS.map(([k, l, inv]) => bar(l, p.needs[k], inv)).join(''); });
    return {
      title: `${esc(d.name)} ${esc(d.surname)}`, html,
      after(b) {
        $$('.act[data-a]', b).forEach((x) => (x.onclick = () => {
          const a = x.dataset.a;
          if (a === 'assign') enterAssign(id);
          if (a === 'unassign') BK.unassign(id);
          if (a === 'focus') BK.world.focusPerson(p);
          if (a === 'file') openArchive(id);
        }));
      }
    };
  },
  /* ---- habitantes ---- */
  people() {
    const s = S();
    const rows = s.people.map((p) => { const j = p.room && BK.room(p.room); return `<button class="prow" data-id="${p.id}"><canvas data-portrait="${p.id}"></canvas><span><b>${esc(P[p.id].name)}</b>${j ? esc(CAT[j.type].n) : BK.isChild(p.id) ? 'Menor' : '<span class="warnTxt">Sin puesto</span>'} · ${stateTxt(p)}</span>${p.needs.salud < 50 ? '<i class="tag red">Herido</i>' : ''}</button>`; }).join('');
    const free = s.people.filter((p) => !p.room && !p.away && !BK.isChild(p.id)).length;
    return {
      title: `Habitantes <em>${BK.pop()}</em>`,
      html: `<p class="lead">${BK.pop()} habitantes · ${BK.totalBeds()} camas · aire para ${Math.round(BK.air())}${free ? ` · <b class="warnTxt">${free} sin puesto</b>` : ''}.</p><div class="plist">${rows}</div>
        ${s.fallen.length ? `<h3>Caídos</h3><div class="plist">${s.fallen.map((f) => `<div class="prow dead"><canvas data-portrait="${f.id}"></canvas><span><b>${esc(P[f.id].name)} †</b>Día ${f.day} · ${esc(f.cause)}</span></div>`).join('')}</div>` : ''}
        <button class="btn wide" id="archBtn">Abrir el archivo de supervivientes</button>`,
      after(b) {
        $$('.prow[data-id]', b).forEach((x) => (x.onclick = () => { const p = BK.person(x.dataset.id); if (!p.away) BK.world.focusPerson(p); openSheet('person', x.dataset.id); }));
        $('#archBtn', b).onclick = () => openArchive(s.people[0] && s.people[0].id);
      }
    };
  },
  /* ---- misiones ---- */
  missions() {
    const s = S();
    const rows = BK.MISSIONS.map((m) => {
      const st = BK.missionStatus(m), a = s.missions.active.find((x) => x.id === m.id);
      const rew = Object.entries(m.rew).map(([k, v]) => k === 'items' ? Object.entries(v).map(([it, q]) => `${BK.ITEMS[it].n} ×${q}`).join(', ') : `${v} ${RES_N[k]}`).join(' · ');
      const tag = { active: `<i class="tag amber">Fuera · ${hrs(a ? a.ends - s.time : 0)}</i>`, done: '<i class="tag">Completada</i>', locked: '<i class="tag">Bloqueada</i>', available: '<i class="tag teal">Disponible</i>' }[st.state];
      return `<button class="mrow ${st.state}" data-id="${m.id}"><span><b>${esc(m.n)}</b>${m.main ? ' <i class="tag rose">Principal</i>' : ''}${m.repeat ? ' <i class="tag">Repetible</i>' : ''}<br><small>${m.hours} h · riesgo ${'●'.repeat(m.risk)}${'○'.repeat(4 - m.risk)} · equipo ${m.team[0]}–${m.team[1]}</small><br><small class="rew">${esc(rew)}</small>${st.why && st.why.length ? `<br><small class="bad">Requiere: ${esc(st.why.join(' · '))}</small>` : ''}</span>${tag}</button>`;
    }).join('');
    return {
      title: 'Misiones', html: `<p class="lead">Envía equipos al exterior a por recursos y objetos clave (componentes, equipo científico, motor, antena). Quien sale deja vacío su puesto.</p><div class="mlist">${rows}</div>`,
      after(b) { $$('.mrow.available', b).forEach((x) => (x.onclick = () => openMission(x.dataset.id))); $$('.mrow.locked', b).forEach((x) => (x.onclick = () => toast('Misión bloqueada: ' + esc(BK.missionStatus(BK.MISSIONS.find((m) => m.id === x.dataset.id)).why.join(' · ')), 'bad'))); }
    };
  },
  /* ---- investigación ---- */
  research() {
    const s = S(), rate = BK.rates().research || 0;
    const rows = Object.entries(BK.RESEARCH).map(([k, r]) => {
      const done = s.research.done.includes(k), act = s.research.active === k, lock = s.level < r.lvl, pr = s.research.prog[k] || 0;
      return `<button class="mrow ${done ? 'done' : lock ? 'locked' : 'available'}" data-id="${k}"><span><b>${esc(r.n)}</b><br><small>${esc(r.d)}</small><br><small>${r.pts} puntos${lock ? ` · <span class="bad">requiere nivel ${r.lvl}</span>` : ''}</small>
        ${pr && !done ? `<div class="pb"><i style="width:${(pr / r.pts) * 100}%"></i></div>` : ''}</span>${done ? '<i class="tag">Hecha</i>' : act ? '<i class="tag amber">En curso</i>' : lock ? '<i class="tag">Bloqueada</i>' : '<i class="tag teal">Investigar</i>'}</button>`;
    }).join('');
    return {
      title: 'Investigación', html: `<p class="lead">Puntos acumulados: <b data-live="rp"></b> · ${rate > 0 ? `+${fmt(rate)}/h` : '<span class="bad">nadie investiga: asigna personal al Centro de mando o la Biblioteca</span>'}. Las investigaciones desbloquean instalaciones.</p><div class="mlist">${rows}</div>`,
      after(b) {
        live.push(() => { const e = $('[data-live="rp"]'); if (e) e.textContent = fmt(s.res.research); });
        $$('.mrow.available', b).forEach((x) => (x.onclick = () => BK.researchStart(x.dataset.id)));
      }
    };
  },
  /* ---- registro ---- */
  log() {
    const s = S();
    return { title: 'Registro de eventos', html: `<div class="evs">${s.log.map((e) => `<div class="ev ${e.c}"><span class="h">${BK.fmtTime(e.t)}</span><div>${e.msg}</div></div>`).join('')}</div>` };
  },
  /* ---- obras ---- */
  jobs() {
    const s = S(), par = BK.PARALLEL(s.level, s);
    const rows = s.jobs.map((j, i) => { const r = j.room && BK.room(j.room); return `<div class="prog"><div class="pl">${j.kind === 'dig' ? `Excavación · ${j.cells.length} celda(s)` : `${{ build: 'Construcción', upgrade: 'Mejora', expand: 'Ampliación', move: 'Traslado' }[j.kind]} · ${esc(CAT[r.type].n)}`} · <span data-live="j${i}"></span></div><div class="pb"><i data-live="jb${i}"></i></div></div>`; }).join('');
    return {
      title: `Obras <em>${s.jobs.length}/${par}</em>`,
      html: `<p class="lead">Obras simultáneas permitidas: <b>${par}</b> (aumenta con el nivel del refugio y con el Centro de mando nivel III). Las obras avanzan con el tiempo de juego: acelera con ▶▶.</p>${rows || '<p class="empty">No hay obras en curso.</p>'}`,
      after() { s.jobs.forEach((j, i) => live.push(() => { const e = $(`[data-live="j${i}"]`), b = $(`[data-live="jb${i}"]`); if (e) e.textContent = 'quedan ' + hrs(j.total - j.t); if (b) b.style.width = (j.t / j.total) * 100 + '%'; })); }
    };
  },
  /* ---- recursos ---- */
  res(k) {
    const s = S(), r = BK.rates(), cap = BK.cap();
    if (k === 'people') return SHEETS.people();
    if (k === 'power') {
      const pw = s._power || { prod: 0, need: 0, used: 0 };
      const prod = s.rooms.filter((x) => CAT[x.type].power < 0 && x.state === 'ok'), cons = s.rooms.filter((x) => CAT[x.type].power > 0 && x.state === 'ok');
      return { title: 'Electricidad', html: `<p class="lead">Producción <b>${fmt(pw.prod)} kW</b> · demanda <b>${fmt(pw.need)} kW</b>. ${pw.need > pw.prod ? '<span class="bad">Déficit: las salas menos prioritarias se apagan y no producen.</span>' : 'Red estable.'}</p>
        <h3>Producen</h3><dl class="kv">${prod.map((x) => `<dt>${esc(CAT[x.type].n)}</dt><dd>${fmt(-CAT[x.type].power * BK.TIER.mult[x.tier - 1])} kW${CAT[x.type].staffBoost && !BK.atWork(x).length ? ' <span class="bad">(sin operario: 50 %)</span>' : ''}</dd>`).join('') || '<dd>Nada</dd>'}</dl>
        <h3>Consumen</h3><dl class="kv">${cons.map((x) => `<dt>${esc(CAT[x.type].n)}</dt><dd>${CAT[x.type].power} kW${x._powered === false ? ' <span class="bad">APAGADA</span>' : ''}</dd>`).join('')}</dl>` };
    }
    const rows = [];
    for (const x of s.rooms) {
      const d = CAT[x.type]; if (x.state !== 'ok') continue;
      const w = BK.atWork(x).length;
      if (d.prod && d.prod[k]) rows.push([d.n, x._powered === false ? 'sin energía' : x._short ? 'sin insumos' : w ? 'produce' : 'sin personal en su puesto']);
      if (d.cons && d.cons[k]) rows.push([d.n, `gasta ${d.cons[k]}/h por trabajador`]);
    }
    if (k === 'food' || k === 'water') rows.push(['Habitantes presentes', `−${fmt(BK.NEED[k] * BK.present().length)}/h`]);
    const label = { food: 'Alimentos', water: 'Agua', mat: 'Materiales', med: 'Medicamentos', ammo: 'Munición', research: 'Investigación' }[k];
    return {
      title: label,
      html: `<p class="lead">Reserva <b>${fmt(s.res[k] || 0)}</b>${['food', 'water', 'mat'].includes(k) ? ` de ${cap} (amplía con almacenes)` : ''} · balance <b>${(r[k] || 0) >= 0 ? '+' : ''}${fmt(r[k] || 0)}/h</b> de juego.</p>
        ${(r[k] || 0) < 0 ? `<p class="bad">A este ritmo se agota en ${hrs(((s.res[k] || 0) / -(r[k] || 1)) * 60)}.</p>` : ''}
        <h3>Origen y gasto</h3><dl class="kv">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${b}</dd>`).join('') || '<dd>Ninguna instalación lo produce todavía.</dd>'}</dl>
        <p class="hint">${{ food: 'Cocina (con agua), Invernadero y misiones.', water: 'Pozo, Purificación de agua.', mat: 'Taller mecánico y misiones. Se gastan en obras y excavaciones.', med: 'Laboratorio y misiones. La enfermería los consume al curar.', ammo: 'Armería y misiones.', research: 'Centro de mando, Biblioteca, Laboratorio, Centro de investigación.' }[k]}</p>`
    };
  },
  /* ---- progresión ---- */
  level() {
    const s = S(), L = BK.LEVELS[s.level];
    const nextUnl = L ? BK.ORDER.filter((k) => CAT[k].lvl === L.n) : [];
    const html = `<p class="lead">Nivel <b>${s.level}</b> · ${esc(BK.LEVELS[s.level - 1].name)}. Experiencia: <b>${s.xp}</b>${L ? ` / ${L.xp}` : ''}.</p>
      ${L ? `<h3>Para subir al nivel ${L.n} · ${esc(L.name)}</h3><ul class="chk"><li class="${s.xp >= L.xp ? 'ok' : ''}">${L.xp} XP (tienes ${s.xp})</li>${L.cond.map((c) => `<li class="${BK.condMet(c) ? 'ok' : ''}">${esc(c.t)}</li>`).join('')}</ul>
      <h3>Se podrán construir</h3><div class="chips">${nextUnl.map((k) => `<span>${esc(CAT[k].n)}</span>`).join('')}</div>` : '<p>Nivel máximo de esta versión.</p>'}
      <h3>Cómo se gana experiencia</h3><dl class="kv"><dt>Construir</dt><dd>${BK.XP.build} + ${BK.XP.perCell} por celda</dd><dt>Excavar</dt><dd>${BK.XP.dig} por celda</dd><dt>Mejorar</dt><dd>${BK.XP.upgrade} × nivel</dd><dt>Ampliar</dt><dd>${BK.XP.expand}</dd><dt>Acoger supervivientes</dt><dd>${BK.XP.survivor} por persona</dd><dt>Misiones</dt><dd>según la misión</dd><dt>Investigación</dt><dd>${BK.XP.research}</dd><dt>Día sin escasez</dt><dd>${BK.XP.day}</dd></dl>
      <h3>Todos los niveles</h3>${BK.LEVELS.map((l) => `<div class="lvrow ${l.n <= s.level ? 'ok' : ''}"><b>${l.n} · ${esc(l.name)}</b><small>${l.xp} XP${l.cond.length ? ' · ' + l.cond.map((c) => esc(c.t)).join(' · ') : ''}</small><small>${BK.ORDER.filter((k) => CAT[k].lvl === l.n).map((k) => esc(CAT[k].n)).join(', ')}</small></div>`).join('')}`;
    return { title: 'Progresión del refugio', html };
  },
  /* ---- menú ---- */
  menu() {
    const s = S();
    const html = `<div class="acts">
      <button class="act" data-a="save"><b>Guardar ahora</b><span>También se guarda solo cada 20 s y al salir.</span></button>
      <button class="act" data-a="tut"><b>${s.tutorial.active ? (s.tutorial.paused ? 'Reanudar tutorial' : 'Pausar tutorial') : 'Repetir tutorial'}</b><span>Guía de 7 pasos</span></button>
      <button class="act" data-a="names"><b>${V().names ? 'Ocultar' : 'Mostrar'} nombres</b><span>Etiquetas sobre cada habitante</span></button>
      <button class="act" data-a="fs"><b>Pantalla completa</b><span>Recomendado en el móvil, en horizontal</span></button>
      <button class="act" data-a="zoomin"><b>Acercar</b><span>También con dos dedos o la rueda</span></button>
      <button class="act" data-a="zoomout"><b>Alejar</b><span>Ver todo el refugio</span></button>
      <button class="act danger" data-a="new"><b>Nueva partida</b><span>Borra la partida guardada</span></button>
    </div>
    <h3>Controles</h3><dl class="kv"><dt>Mover</dt><dd>Arrastra con un dedo (o el ratón / flechas)</dd><dt>Zoom</dt><dd>Pellizca con dos dedos (o rueda)</dd><dt>Seleccionar</dt><dd>Toca una sala o a una persona</dd><dt>Tiempo</dt><dd>❚❚ pausa · ▶ normal · ▶▶ rápido (×3)</dd></dl>
    <h3>Estado del prototipo v0.2</h3>
    <ul class="chk"><li class="ok">Construcción por cuadrícula, excavación, escaleras y ascensores</li><li class="ok">Mejorar, ampliar, trasladar y desmontar</li><li class="ok">Economía en tiempo real: comida, agua, energía, materiales, medicinas, munición, investigación</li><li class="ok">Niveles 1–5 con XP y condiciones · investigación · misiones · llegadas con decisiones</li><li class="ok">Guardado automático y manual (localStorage)</li>
    <li>No implementado aún: desbloqueo de capítulos de historia (se muestran los textos del archivo, pero no se descubren jugando)</li><li>No implementado aún: relaciones dinámicas, nacimientos, combate táctico, facciones</li><li>No implementado aún: la historia de la Sección C (prevista en v0.4)</li></ul>`;
    return {
      title: 'Menú', html,
      after(b) {
        $$('.act', b).forEach((x) => (x.onclick = () => {
          const a = x.dataset.a;
          if (a === 'save') BK.save(true);
          if (a === 'tut') { if (s.tutorial.active) { s.tutorial.paused = !s.tutorial.paused; renderTut(); } else restartTut(); closeSheet(); }
          if (a === 'names') { V().names = !V().names; renderSheet(true); }
          if (a === 'fs') fullscreen();
          if (a === 'zoomin') BK.world.zoom(1.3);
          if (a === 'zoomout') BK.world.zoom(1 / 1.3);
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
      html: `<p class="lead">${esc(d.desc)}</p><dl class="kv"><dt>Función</dt><dd>${esc(d.fn)}</dd><dt>Dimensiones</dt><dd>${d.w} celda${d.w > 1 ? 's' : ''} de ancho × 1 nivel${d.maxW ? ` · ampliable hasta ${d.maxW}` : ''}</dd><dt>Coste</dt><dd>${costHTML(d.cost)}</dd><dt>Tiempo de obra</dt><dd>${d.time} h de juego</dd>
        ${d.power ? `<dt>Energía</dt><dd>${d.power < 0 ? 'produce ' + -d.power : 'consume ' + d.power} kW</dd>` : ''}${d.slots ? `<dt>Puestos</dt><dd>${d.slots}${d.skill ? ' · capacidad: ' + SKN[d.skill] : ''}</dd>` : ''}
        ${d.benefit ? `<dt>Beneficio</dt><dd>${esc(d.benefit)}</dd>` : ''}<dt>Mejoras</dt><dd>${d.connector ? 'No se mejora' : esc(d.upgrade || 'Niveles II y III: +40 % y +80 % de rendimiento')}</dd></dl>
        <h3>Requisitos</h3><ul class="chk">${st.reqs.map((r) => `<li class="${r.ok ? 'ok' : ''}">${esc(r.t)}</li>`).join('')}<li class="${st.afford ? 'ok' : ''}">Recursos: ${esc(BK.costTxt(d.cost) || 'ninguno')}</li></ul>
        ${st.unlocked ? `<button class="btn pri wide" id="placeBtn">Elegir ubicación</button>` : '<p class="bad">Todavía bloqueada.</p>'}`,
      after(b) { const pb = $('#placeBtn', b); if (pb) pb.onclick = () => { closeSheet(); if (!V().mode) enterBuild(); pickType(type); }; }
    };
  }
};

/* ---------- diálogo de confirmación ---------- */
function ask(title, text, ok, fn) {
  openModal(`<div class="wh"><h2>${esc(title)}</h2><button class="x" aria-label="Cerrar">×</button></div><div class="wb pad"><p>${esc(text)}</p><div class="row"><button class="btn" id="aNo">Cancelar</button><button class="btn danger" id="aYes">${esc(ok)}</button></div></div>`, 'small');
  $('#aNo').onclick = closeModal; $('#aYes').onclick = () => { closeModal(); fn(); };
}
function openModal(html, cls = '') { const w = $('#win'); w.className = 'win ' + cls; w.innerHTML = html; $('#modal').hidden = false; $$('.x', w).forEach((x) => (x.onclick = closeModal)); w.scrollTop = 0; }
function closeModal() { $('#modal').hidden = true; $('#win').innerHTML = ''; }

/* ---------- modo construcción ---------- */
function enterBuild() {
  closeSheet();
  Object.assign(V(), { mode: 'build', type: null, preview: null, dig: [] });
  $('#bar').hidden = true; $('#buildbar').hidden = false;
  renderBuildBar(); setConfirm(null); BK.world.clampCam();
  tutEvent('buildmode');
}
function exitMode() {
  Object.assign(V(), { mode: null, type: null, preview: null, dig: [], moveRoom: null });
  $('#bar').hidden = false; $('#buildbar').hidden = true; $('#modeTip').hidden = true;
  setConfirm(null); BK.world.clampCam();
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
  const order = [...BK.ORDER].sort((a, b) => { const A = BK.typeStatus(a), B = BK.typeStatus(b); return (B.unlocked - A.unlocked) || (CAT[a].lvl - CAT[b].lvl); });
  const cards = order.map((k) => {
    const d = CAT[k], st = BK.typeStatus(k);
    const cls = st.unlocked ? (st.afford ? '' : 'poor') : 'lock';
    const note = !st.visible ? `Nivel ${d.lvl}` : !st.unlocked ? (st.reqs.find((r) => !r.ok) || {}).t || '' : '';
    return `<div class="card ${cls} ${v.type === k ? 'on' : ''}" data-k="${k}"><button class="cb" data-k="${k}"><b>${esc(d.n)}</b><span class="dim">${d.w}×1${d.connector ? ' · conector' : ''}</span><span class="cs">${note ? '🔒 ' + esc(note) : costHTML(d.cost)}</span></button><button class="ci" data-i="${k}" aria-label="Detalles">i</button></div>`;
  }).join('');
  $('#cat').innerHTML = `<div class="card dig ${v.mode === 'dig' ? 'on' : ''}"><button class="cb" data-k="dig"><b>Excavar</b><span class="dim">1 celda</span><span class="cs">${costHTML({ mat: BK.EXCAVATE.mat })}/celda</span></button></div>` + cards;
  $('#bInfo').textContent = `Obras ${s.jobs.length}/${BK.PARALLEL(s.level, s)}`;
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
  $('#bar').hidden = true; $('#buildbar').hidden = true;
  modeTip(`Toca el nuevo sitio para «${CAT[r.type].n}». <button class="btn sm" id="mvCancel">Cancelar</button>`);
  $('#mvCancel').onclick = exitMode;
}
function enterAssign(pid) {
  closeSheet();
  Object.assign(V(), { mode: 'assign', selPerson: pid });
  $('#bar').hidden = true;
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
    setConfirm(`<b>${esc(d.n)}</b> · nivel ${pr.l + 1} · ${costHTML(d.cost)} · ${d.time} h<br>${pr.ok ? '<span class="good">Ubicación válida</span>' : `<span class="bad">${esc(pr.why)}</span>`}`, pr.ok, () => {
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
      // quita las celdas que se quedaron sin apoyo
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
  if (person) { V().selRoom = null; openSheet('person', person.id); tutEvent('person'); return; }
  if (room && !CAT[room.type].connector) { V().selPerson = null; openSheet('room', room.id); return; }
  if (cell && S().cells[cell.l][cell.c] === 'rock') toast('Roca. Abre <b>Construir → Excavar</b> para abrir espacio.');
  closeSheet();
});
BK.on('cam', () => tutEvent('cam'));
BK.on('speed', (sp) => { updateHUD(); if (sp === 2) tutEvent('fast'); });
BK.on('build-placed', () => tutEvent('placed'));
BK.on('assigned', () => tutEvent('assigned'));
BK.on('upgrade-started', () => tutEvent('upgrade'));
BK.on('mission-sent', () => tutEvent('mission'));

/* ---------- archivo de supervivientes ---------- */
function openArchive(id, tab = 'hist') {
  const s = S(), ids = [...s.people.map((p) => p.id), ...s.fallen.map((f) => f.id)];
  if (!ids.length) return;
  if (!ids.includes(id)) id = ids[0];
  const d = P[id], p = BK.person(id), fall = s.fallen.find((f) => f.id === id);
  const chapters = d.chapters || [{ t: 'I · Primeras impresiones', open: true, text: `Antes del colapso: ${d.job.toLowerCase()} en ${d.origin}.` }];
  const list = ids.map((i) => `<button class="pp ${i === id ? 'on' : ''}" data-id="${i}"><canvas data-p="${i}"></canvas><span><b>${esc(P[i].name)}${s.fallen.some((f) => f.id === i) ? ' †' : ''}</b><small>${esc(P[i].job)}</small></span></button>`).join('');
  const unk = '<span class="locked">Por descubrir</span>', f = (v) => (v ? esc(v) : unk);
  const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const html = `<div class="wh">${BK.icon('file', '#9b9586')}<h2>Archivo de supervivientes</h2><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb arch">
    <div class="list">${list}</div>
    <div class="prof">
      <div class="ph"><canvas id="bigp" class="big"></canvas><div><div class="nm">${esc(d.name)} ${esc(d.surname)}</div>
        <div class="meta"><b>${d.age}</b> años · ${esc(d.gender)} · ${esc(d.nat)}<br>${esc(d.origin)}<br>Antes: <b>${esc(d.job)}</b><br>${fall ? `Murió el día ${fall.day} ${esc(fall.cause)}` : `En el refugio desde el día ${Math.floor((p.joined || 0) / 1440) + 1}`}</div></div></div>
      ${d.appearance ? `<div class="blk"><h3>Identidad</h3>${kv([['Apariencia', f(d.appearance)], ['Vestimenta', f(d.clothes)], ['Voz', f(d.voice)]])}</div>` : ''}
      ${d.traits ? `<div class="blk"><h3>Personalidad</h3><div class="chips">${d.traits.map((x) => `<span>${esc(x)}</span>`).join('')}</div>${kv([['Fortalezas', f(d.strengths)], ['Debilidades', f(d.weaknesses)], ['Miedos', f(d.fears)], ['Aspiración', f(d.aspiration)], ['Secreto', '<span class="locked">██████ ███ ████</span>']])}</div>` : ''}
      <div class="blk"><h3>Capacidades</h3><div class="skills">${SK.map(([k, l]) => `<div class="sk">${l}<b>${d.skills[k]}</b></div>`).join('')}</div></div>
      ${p ? `<div class="blk"><h3>Estado actual</h3><div class="needs">${NEEDS.map(([k, l, inv]) => bar(l, p.needs[k], inv)).join('')}</div></div>` : ''}
    </div>
    <div class="story">
      <div class="tabs">${[['hist', 'Historia'], ['mem', 'Recuerdos'], ['rel', 'Relaciones'], ['vida', 'Su vida']].map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="tb" id="tb"></div>
    </div>
  </div>`;
  openModal(html, 'big');
  BK.portrait($('#bigp'), d.look, { dog: id === 'tizon', dead: !!fall });
  $$('#win canvas[data-p]').forEach((x) => BK.portrait(x, P[x.dataset.p].look, { dead: s.fallen.some((q) => q.id === x.dataset.p) }));
  $$('#win .pp').forEach((b) => (b.onclick = () => openArchive(b.dataset.id, tab)));
  const tabs = $$('#win .tabs button');
  const fill = (k) => {
    const tb = $('#tb');
    if (k === 'hist') tb.innerHTML = `<p class="hint">Los capítulos bloqueados muestran la condición prevista. <b>En v0.2 los capítulos todavía no se desbloquean jugando.</b></p>` + chapters.map((ch) => ch.open ? `<div class="ch"><h4>${esc(ch.t)}</h4><p>${esc(ch.text)}</p></div>` : `<div class="ch lk"><h4>${esc(ch.t)}</h4>${esc(ch.hint || '')}</div>`).join('');
    else if (k === 'mem') tb.innerHTML = (d.memories || []).length ? `<div class="mem">${d.memories.map((m) => `<div class="${m.found ? '' : 'no'}"><h5>${m.found ? esc(m.n) : 'Objeto sin descubrir'}</h5>${m.found ? esc(m.d) : ''}</div>`).join('')}</div>` : '<p class="empty">Ningún recuerdo descubierto.</p>';
    else if (k === 'rel') { tb.innerHTML = (d.relations || []).length ? d.relations.map((r) => { const o = P[r.id]; if (!o) return ''; const v = r.v; return `<div class="rel"><canvas data-r="${r.id}"></canvas><div><b>${esc(o.name)}</b> · <span style="color:${v < 0 ? '#d0503f' : '#6fb3a6'}">${esc(r.type)}</span><div class="rn">${esc(r.note || '')}</div></div></div>`; }).join('') : '<p class="empty">Sus vínculos aún no son visibles.</p>'; $$('canvas[data-r]', tb).forEach((x) => BK.portrait(x, P[x.dataset.r].look)); }
    else tb.innerHTML = (d.timeline || []).length ? `<div class="tl">${d.timeline.map((e) => `<div><b>${esc(e.d)}</b>${esc(e.t)}</div>`).join('')}</div>` : '<p class="empty">Su línea de vida se completará a medida que le conozcas.</p>';
  };
  tabs.forEach((b) => (b.onclick = () => { tabs.forEach((x) => x.classList.toggle('on', x === b)); tab = b.dataset.t; fill(tab); }));
  fill(tab);
}

/* ---------- llegadas ---------- */
function openArrival() {
  const a = BK.arrival(); if (!a) return;
  const s = S(), esclusa = s.rooms.some((r) => r.type === 'esclusa' && r.state !== 'build');
  const freeBeds = BK.totalBeds() - BK.pop();
  const opts = [
    ['accept', `Aceptar${a.people.length > 1 ? ' a todos' : ''}`, `+${a.people.length} habitante(s). Camas libres: ${freeBeds}.`],
    !a.st.investigated && ['investigate', 'Investigar antes de decidir', 'Ramiro los interroga por la reja. Perdéis 45 min.'],
    ['quarantine', 'Aceptar con cuarentena (12 h)', esclusa ? 'Entran aislados en la esclusa.' : 'Requiere una Esclusa de descontaminación (nivel 2).', !esclusa],
    a.people.length > 1 && ['split', `Aceptar solo a ${(a.split || a.people.slice(0, 1)).map((i) => P[i].name).join(' y ')}`, 'El resto se queda fuera. Moral −.'],
    ['reject', 'Rechazar y cerrar la puerta', 'Moral −. La comunidad lo recordará.']
  ].filter(Boolean);
  openModal(`<div class="wh">${BK.icon('people', '#e2a654')}<h2>${esc(a.title)}</h2><span class="sub" data-live="arrT"></span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb arr"><div class="grp">${a.people.map((id) => `<div class="pc"><canvas data-p="${id}"></canvas><div><b>${esc(P[id].name)} ${esc(P[id].surname)}</b>${P[id].age} años · ${esc(P[id].job)}</div></div>`).join('')}</div>
  <div><p class="lead">${esc(a.lead)}</p><h3>Lo que sabes</h3><ul class="intel">${a.intel.map((x) => `<li>${esc(x)}</li>`).join('')}${a.st.investigated ? a.hidden.map((x) => `<li class="new">${esc(x)}</li>`).join('') : `<li class="lk">${a.hidden.length} dato(s) más — requiere investigar</li>`}</ul>
  <h3>Decisión</h3><div class="opt">${opts.map(([k, t, d, off]) => `<button data-a="${k}" class="${k === 'reject' ? 'danger' : ''} ${off ? 'off' : ''}"><b>${esc(t)}</b><span>${esc(d)}</span></button>`).join('')}</div></div></div>`, 'mid');
  $$('#win canvas[data-p]').forEach((x) => BK.portrait(x, P[x.dataset.p].look, { hurt: P[x.dataset.p].id === 'bilal' || P[x.dataset.p].id === 'aitor' }));
  const upd = () => { const e = $('[data-live="arrT"]'); const b = BK.arrival(); if (e && b) e.textContent = `Los infectados llegan en ${hrs(Math.max(0, b.st.deadline - S().time))} de juego`; };
  upd(); arrLive = upd;
  $$('#win .opt button').forEach((b) => (b.onclick = () => { const r = BK.decideArrival(b.dataset.a); if (!r.ok) return; if (b.dataset.a === 'investigate') openArrival(); else closeModal(); }));
}
let arrLive = null;
BK.on('arrival', () => { toast('Alguien llama a la puerta norte. <b>Toca el aviso</b> para decidir.', 'arrive'); });
BK.on('arrival-end', () => { if ($('#win .arr')) closeModal(); });

/* ---------- preparación de misiones ---------- */
function openMission(id) {
  const m = BK.MISSIONS.find((x) => x.id === id), s = S();
  const cands = s.people.filter((p) => !BK.isChild(p.id) && p.id !== 'tizon');
  const sel = new Set(), sup = { food: Math.min(s.res.food | 0, Math.ceil((m.team[0] * m.hours) / 8)), med: 0, ammo: 0 };
  let ap = 0;
  const rew = Object.entries(m.rew).map(([k, v]) => k === 'items' ? Object.entries(v).map(([it, q]) => `${BK.ITEMS[it].n} ×${q}`).join(', ') : `${v} ${RES_N[k]}`);
  openModal(`<div class="wh">${BK.icon('flag', '#e2a654')}<h2>${esc(m.n)}</h2><span class="sub">${esc(m.region)} · ${m.hours} h · riesgo ${m.risk}/4</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb exp"><div>
    <div class="bigmap"><canvas id="bm"></canvas></div>
    <p class="lead">${esc(m.d)}</p>
    <div class="chips">${rew.map((x) => `<span class="rw">${esc(x)}</span>`).join('')}</div>
  </div><div>
    <h3>Equipo <span id="pc"></span></h3><div class="picks">${cands.map((p) => { const why = BK.canGo(p.id); return `<button class="pick ${why ? 'off' : ''}" data-id="${p.id}" ${why ? `data-why="${esc(why)}"` : ''}><canvas data-p="${p.id}"></canvas><span><b>${esc(P[p.id].name)}</b>${why ? esc(why) : `Com ${P[p.id].skills.combate} · Exp ${P[p.id].skills.exploracion}`}</span></button>`; }).join('')}</div>
    <h3>Suministros</h3><div class="steps">${[['food', 'Raciones', 2], ['med', 'Medicinas', 1], ['ammo', 'Munición', 10]].map(([k, l, st]) => `<div class="stp"><span>${l}<small>tienes ${fmt(s.res[k] || 0)}</small></span><button class="btn sm" data-k="${k}" data-d="-${st}">−</button><b id="sp_${k}"></b><button class="btn sm" data-k="${k}" data-d="${st}">+</button></div>`).join('')}</div>
    <h3>Aproximación</h3><div class="seg">${BK.APPROACHES.map((x, i) => `<button data-i="${i}" class="${i === ap ? 'on' : ''}">${esc(x.n)}</button>`).join('')}</div>
    <div class="odds"><div><small>Probabilidad estimada de éxito</small><div class="big" id="od">—</div></div><button class="btn pri" id="go">Enviar</button></div><div class="meter2"><i id="odb"></i></div><ul id="notes" class="notes"></ul>
  </div></div>`, 'big');
  BK.drawMap($('#bm'), [-3.2, 2.2, 39.6, 42.6], true);
  $$('#win canvas[data-p]').forEach((x) => BK.portrait(x, P[x.dataset.p].look));
  const calc = () => {
    const team = [...sel], o = BK.missionOdds(m, team, sup, ap);
    $('#od').textContent = team.length ? o.odds + ' %' : '—'; $('#odb').style.width = (team.length ? o.odds : 0) + '%';
    $('#pc').textContent = `${team.length} / ${m.team[1]} (mín. ${m.team[0]})`;
    $('#notes').innerHTML = o.notes.map((n) => `<li>${esc(n)}</li>`).join('');
    for (const k of ['food', 'med', 'ammo']) $('#sp_' + k).textContent = sup[k];
  };
  $$('#win .pick').forEach((b) => (b.onclick = () => {
    if (b.dataset.why) return toast(esc(P[b.dataset.id].name + ': ' + b.dataset.why), 'bad');
    const i = b.dataset.id;
    if (sel.has(i)) sel.delete(i); else if (sel.size < m.team[1]) sel.add(i); else return toast(`Máximo ${m.team[1]} personas.`, 'bad');
    b.classList.toggle('on', sel.has(i)); calc();
  }));
  $$('#win .stp button').forEach((b) => (b.onclick = () => { const k = b.dataset.k; sup[k] = Math.max(0, Math.min(Math.floor(s.res[k] || 0), sup[k] + +b.dataset.d)); calc(); }));
  $$('#win .seg button').forEach((b) => (b.onclick = () => { ap = +b.dataset.i; $$('#win .seg button').forEach((x) => x.classList.toggle('on', x === b)); calc(); }));
  $('#go').onclick = () => { const r = BK.sendMission(m.id, [...sel], sup, ap); if (r.ok) { closeModal(); closeSheet(); toast(`El equipo sale hacia <b>${esc(m.n)}</b>.`, 'good'); } };
  calc();
}
BK.on('mission-result', (r) => {
  const icon = r.out === 'ok' ? 'good' : r.out === 'partial' ? 'amber' : 'bad';
  openModal(`<div class="wh">${BK.icon('flag', '#e2a654')}<h2>${esc(r.m.n)} · ${esc(r.title)}</h2><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb pad"><p class="big ${icon}">${esc(r.title)}</p><p>Equipo: ${esc(r.names)}.</p>
  <h3>Botín</h3><p>${r.got.length ? r.got.map(esc).join(' · ') : 'Nada.'}</p>
  ${r.hurt.length ? `<h3>Heridos</h3><p>${r.hurt.map((i) => esc(P[i].name)).join(', ')} (necesitan la enfermería).</p>` : ''}
  ${r.dead.length ? `<h3>Caídos</h3><p class="bad">${r.dead.map((i) => esc(P[i].name)).join(', ')} no ha${r.dead.length > 1 ? 'n' : ''} vuelto.</p>` : ''}
  <div class="row"><button class="btn pri" id="okM">Continuar</button></div></div>`, 'small');
  $('#okM').onclick = closeModal;
});
BK.on('levelup', (n) => {
  const L = BK.LEVELS[n - 1];
  openModal(`<div class="wh">${BK.icon('bunker', '#e2a654')}<h2>Nivel ${n} · ${esc(L.name)}</h2><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb pad"><p>El refugio ha crecido. Ahora puedes construir:</p><div class="chips">${BK.ORDER.filter((k) => CAT[k].lvl === n).map((k) => `<span>${esc(CAT[k].n)}</span>`).join('')}</div>
  <p class="hint">Algunas necesitan además investigación, otras instalaciones u objetos de misiones: consulta los requisitos en el catálogo.</p>
  <p>Obras simultáneas: <b>${BK.PARALLEL(n, S())}</b>.</p><div class="row"><button class="btn pri" id="okL">Continuar</button></div></div>`, 'small');
  $('#okL').onclick = closeModal;
});

/* ---------- tutorial ---------- */
const TUT = [
  { t: 'Bienvenida', x: 'El mundo cayó hace cuatro años. Tomasz ha encendido la luz de un búnker abandonado bajo Alcañiz. Sois cinco y casi no tenéis nada. Tú diriges este refugio: decide qué construir, dónde y cuándo.', btn: 'Empezar' },
  { t: 'Muévete por el refugio', x: 'Arrastra con un dedo para desplazarte. Pellizca con dos dedos para acercar o alejar.', ev: 'cam', need: 12 },
  { t: 'Tus recursos', x: 'Arriba tienes comida, agua, energía, materiales… Toca cualquiera para ver cuánto tienes, cuánto entra y cuánto se gasta.', ev: 'res', hl: '#res' },
  { t: 'Construye algo', x: 'Pulsa <b>Construir</b>, elige un <b>Pozo</b> o un <b>Almacén pequeño</b> y toca una zona excavada (las celdas apuntaladas vacías). Tú eliges dónde. Luego confirma.', ev: 'placed', hl: '#bar [data-p="build"], #cat' },
  { t: 'Asigna a alguien', x: 'Toca a un habitante (por ejemplo Ramiro o Yusuf), pulsa <b>Asignar a una instalación</b> y toca una sala con puestos libres, como el Centro de mando.', ev: 'assigned' },
  { t: 'El tiempo', x: 'Todo pasa en tiempo real: la obra avanza, se produce y se consume. Pulsa <b>▶▶</b> para acelerar (o ❚❚ para pausar y pensar).', ev: 'fast', hl: '#speed' },
  { t: 'Mejora una instalación', x: 'Cuando termine la obra, toca una sala terminada (el Dormitorio provisional, por ejemplo) y pulsa <b>Mejorar</b>. En el nivel 1 solo hay una obra a la vez. Mejorar da experiencia.', ev: 'upgrade', hl: '#jobs' },
  { t: 'Primera misión', x: 'Abre <b>Misiones</b> y envía a una o dos personas a la <b>Gasolinera de la N-232</b>: tres horas, poco riesgo, materiales y comida.', ev: 'mission', hl: '#bar [data-p="missions"]' },
  { t: 'Ya sabes lo básico', x: 'Excava hacia abajo con escaleras, sube de nivel (toca la insignia de nivel para ver qué falta), investiga y acoge a quien llame a la puerta… o no. El tutorial se puede repetir desde el menú.', btn: 'A sobrevivir' }
];
let tutCount = 0;
function tutEvent(ev) {
  const t = S() && S().tutorial; if (!t || !t.active || t.paused) return;
  const st = TUT[t.step]; if (!st || st.ev !== ev) return;
  if (st.need && ++tutCount < st.need) return;
  tutCount = 0; t.step++; renderTut();
}
function renderTut() {
  const t = S().tutorial, box = $('#tut'), pill = $('#tutPill');
  $$('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
  if (!t.active) { box.hidden = true; pill.hidden = true; return; }
  if (t.paused) { box.hidden = true; pill.hidden = false; return; }
  pill.hidden = true;
  const st = TUT[t.step];
  if (!st) { t.active = false; t.done = true; box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<div class="tt"><span>Tutorial · ${t.step ? `${Math.min(t.step, 7)}/7` : 'inicio'}</span><b>${st.t}</b></div><p>${st.x}</p><div class="row">
    ${st.btn ? `<button class="btn pri" id="tNext">${st.btn}</button>` : ''}<button class="btn sm" id="tPause">Pausar</button>${t.step < TUT.length - 1 ? '<button class="btn sm" id="tSkip">Omitir tutorial</button>' : ''}</div>`;
  if (st.hl) $$(st.hl).forEach((e) => e.classList.add('tut-hl'));
  $('#tut .tt').onclick = () => box.classList.toggle('open');
  const nx = $('#tNext'); if (nx) nx.onclick = () => { t.step++; if (t.step >= TUT.length) { t.active = false; t.done = true; } renderTut(); };
  $('#tPause').onclick = () => { t.paused = true; renderTut(); };
  const sk = $('#tSkip'); if (sk) sk.onclick = () => { t.active = false; t.skipped = true; renderTut(); toast('Tutorial omitido. Puedes repetirlo desde el menú ☰.'); };
}
function restartTut() { Object.assign(S().tutorial, { step: 0, active: true, paused: false }); tutCount = 0; renderTut(); }
$('#tutPill').onclick = () => { S().tutorial.paused = false; renderTut(); };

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
$('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) closeModal(); });
$('#bExit').onclick = exitMode;
$('#cOk').onclick = () => confirmFn && confirmFn();
$('#cNo').onclick = () => { V().preview = null; V().dig = []; setConfirm(null); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (V().mode) exitMode(); else closeSheet(); } if (e.key === ' ' && !e.target.closest('input')) { e.preventDefault(); BK.setSpeed(S().speed ? 0 : 1); } });

/* ---------- arranque ---------- */
BK.on('load', () => {
  closeSheet(); closeModal(); exitMode();
  BK.world.restore(S().cam);
  renderTut(); updateHUD();
});
function boot() {
  buildHUD(); buildBar();
  if (!BK.load()) BK.newGame();
  checkRotate();
  let last = performance.now(), acc = 0;
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    BK.step(dt);
    BK.world.render(dt);
    acc += dt; if (acc > 0.25) { acc = 0; updateHUD(); arrLive && !$('#modal').hidden && arrLive(); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
(document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).then(boot);
}
