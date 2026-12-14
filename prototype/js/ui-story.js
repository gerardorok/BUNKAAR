/* BUNKAAR — interfaz narrativa: seguimiento de objetivos (y tutorial integrado), campaña,
   misiones y expediciones, decisiones, acontecimientos y llegadas, supervivientes y su
   descubrimiento progresivo, relaciones, mapa, investigación, recursos y estado del refugio. */
{
const BK = window.BK, CAT = BK.CATALOG, P = BK.PERSON;
const { $, $$, esc, fmt, hrs, RES_N, toast, openSheet, closeSheet, SHEETS, openModal, closeModal, queueModal, bar, NEEDS, SK, stateTxt } = BK.UI;
const S = () => BK.S, ST = () => BK.S.story, V = () => BK.view;
const nm = (id) => (P[id] ? P[id].name : id);
const day = (t) => Math.floor(t / 1440) + 1;
const when = (t) => `Día ${day(t)} · ${BK.fmtTime ? BK.fmtTime(t).replace(/^Día \d+,?\s*/, '') : ''}`;
const pt = (id, cls = '') => `<canvas data-portrait="${id}" class="${cls}"></canvas>`;
const draftTag = (o) => (o && o.status === 'borrador') || (o && o.draft) ? '<i class="tag draft">Borrador</i>' : '';
const STATE_TAG = { locked: '<i class="tag">Bloqueada</i>', active: '<i class="tag amber">En curso</i>', done: '<i class="tag teal">Completada</i>', skipped: '<i class="tag">Omitida</i>', failed: '<i class="tag red">Fracasada</i>' };

/* ================= seguimiento de la misión actual (sustituye al tutorial) ================= */
let trackOpen = null, trackKey = '', trackMid = '';
function currentMission() {
  const pend = BK.pendingDecisions()[0]; if (pend) return { ...pend, ms: BK.missionState(pend.m.id), pending: true };
  const act = BK.activeMissions(); return act[act.length - 1] || null;
}
function renderTrack(force) {
  const box = $('#track'), st = ST(); if (!st) return;
  const cur = currentMission();
  const guide = cur && cur.m.guide && st.guide;
  const objs = cur ? (cur.m.objectives || []).map((o) => BK.objectiveOk(o, cur.m)) : [];
  const key = [cur && cur.m.id, cur && cur.pending, objs.join(), trackOpen, st.guide, BK.UI.sheetKind(), BK.view.mode].join('|');
  if (key === trackKey && !force) return; trackKey = key;
  $$('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
  if (!cur) {
    const anyActive = BK.BLOCKS.some((b) => BK.blockState(b.id).state === 'active');
    box.hidden = false; box.className = 'idle';
    box.innerHTML = `<button class="th" id="trH"><span class="k">Campaña</span><b>${anyActive ? 'Esperando a que se cumplan los requisitos' : 'Siguiente bloque: pendiente de diseño'}</b></button>`;
    $('#trH').onclick = () => openSheet('campaign');
    return;
  }
  /* en celular empieza plegada (una sola línea); se despliega sola cuando cambia la misión o hay que decidir */
  const mid = cur.m.id + (cur.pending ? '!' : '');
  if (trackOpen === null) trackOpen = !!(BK.layout && BK.layout.pc);
  else if (mid !== trackMid) trackOpen = true;
  trackMid = mid;
  const collapsed = !trackOpen || !!BK.UI.sheetKind() || !!BK.view.mode;
  box.hidden = false; box.className = (collapsed ? 'col ' : '') + (guide ? 'guide' : '') + (cur.pending ? ' dec' : '');
  const firstOpen = (cur.m.objectives || []).findIndex((o, i) => !objs[i]);
  box.innerHTML = `<button class="th" id="trH"><span class="k">${guide ? 'Prólogo · tutorial' : esc(cur.b.n.split('·')[0].trim())}</span><b>${esc(cur.m.n)}</b><i class="cnt">${objs.filter(Boolean).length}/${objs.length}</i></button>
    <div class="tb">${cur.m.brief ? `<p class="brief">${esc(cur.m.brief)}</p>` : ''}
    <ul class="obj">${(cur.m.objectives || []).map((o, i) => `<li class="${objs[i] ? 'ok' : i === firstOpen ? 'now' : ''}">${esc(o.t || BK.condText(o.cond))}</li>`).join('')}</ul>
    <div class="row">${cur.pending ? '<button class="btn pri sm" id="trDec">Tomar la decisión</button>' : ''}<button class="btn sm" id="trCam">Campaña</button>${cur.m.guide && BK.activeMissions().some(({ m }) => m.guide) ? '<button class="btn sm ghost" id="trSkip">Omitir tutorial</button>' : ''}</div></div>`;
  $('#trH').onclick = () => { if (BK.UI.sheetKind()) closeSheet(); trackOpen = !(trackOpen && !collapsed); renderTrack(true); };
  const d = $('#trDec'); if (d) d.onclick = () => openDecision(cur.m.id);
  $('#trCam').onclick = () => openSheet('campaign');
  const sk = $('#trSkip'); if (sk) sk.onclick = () => BK.UI.ask('Omitir el tutorial', 'Las misiones guiadas del prólogo se marcarán como omitidas. La historia continúa: la siguiente misión narrativa empezará enseguida.', 'Omitir', () => BK.skipGuide());
  if (guide && firstOpen >= 0 && cur.m.objectives[firstOpen].hl && !collapsed) $$(cur.m.objectives[firstOpen].hl).forEach((e) => e.classList.add('tut-hl'));
}
BK.on('sheet', () => renderTrack(true));
BK.on('build-open', () => renderTrack(true));
BK.on('build-close', () => renderTrack(true));

/* ================= avisos superiores ================= */
BK.UI.hud((s) => {
  renderTrack();
  const a = BK.arrival();
  $('#arrAlert').hidden = !a;
  if (a) $('#arrAlert').innerHTML = `${BK.icon('bell', 'currentColor')}<span><b>${esc(a.title)}</b>Esperan en la puerta · decide sin prisa</span>`;
  const nDec = BK.pendingDecisions().length + BK.eventQueue().length;
  $('#decAlert').hidden = !nDec;
  if (nDec) $('#decAlert').innerHTML = `${BK.icon('file', 'currentColor')}<span><b>${nDec === 1 ? 'Una decisión pendiente' : nDec + ' decisiones pendientes'}</b>Toca para decidir</span>`;
  const away = s.expeditions.active;
  $('#misAlert').hidden = !away.length;
  if (away.length) $('#misAlert').innerHTML = `${BK.icon('flag', 'currentColor')}<span>${away.map((m) => `<b>${esc(BK.EXPEDITIONS.find((x) => x.id === m.id).n)}</b>vuelve en ${hrs(Math.max(0, m.ends - s.time))}`).join('<br>')}</span>`;
  $('#bar [data-p="campaign"]').classList.toggle('dot', BK.pendingDecisions().length > 0);
  $('#bar [data-p="missions"]').classList.toggle('dot', BK.eventQueue().length > 0 || BK.EXPEDITIONS.some((m) => !m.mapOnly && BK.expStatus(m).state === 'available' && !s.expeditions.sent[m.id]));
  $('#bar [data-p="research"]').classList.toggle('dot', !s.research.active && Object.keys(BK.RESEARCH).some((k) => !s.research.done.includes(k) && BK.researchReq(k).every((q) => q.ok)));
  $('#navT').classList.toggle('dot', $$('#bar .dd button.dot').length > 0);
});
$('#arrAlert').onclick = () => openArrival();
$('#decAlert').onclick = () => { const p = BK.pendingDecisions()[0]; if (p) return openDecision(p.m.id); const e = BK.eventQueue()[0]; if (e) openEvent(e.id); };
$('#misAlert').onclick = () => openSheet('missions');

/* ================= campaña ================= */
function objList(m) { return `<ul class="obj">${(m.objectives || []).map((o) => `<li class="${BK.objectiveOk(o, m) ? 'ok' : ''}">${esc(o.t || BK.condText(o.cond))}</li>`).join('')}</ul>`; }
function missionCard(b, m, i) {
  const ms = BK.missionState(m.id);
  const dec = m.decision && BK.decision(m.decision.id);
  const req = BK.missionReqs(b, m, i);
  return `<div class="mc ${ms.state}"><div class="mh"><b>${esc(m.n)}</b>${m.guide ? '<i class="tag sky">Tutorial</i>' : ''}${ms.pendingDecision ? '<i class="tag rose">Decisión pendiente</i>' : STATE_TAG[ms.state]}</div>
    ${ms.state === 'locked' ? `<p class="hint">Requisito: ${esc(BK.condText(req))}</p>` : `${m.brief ? `<p>${esc(m.brief)}</p>` : ''}${(m.who || []).length ? `<div class="who">${m.who.map((id) => pt(id)).join('')}</div>` : ''}${ms.state === 'active' ? objList(m) : ''}`}
    ${ms.pendingDecision ? `<button class="btn pri sm" data-dec="${m.id}">Decidir: ${esc(m.decision.q)}</button>` : ''}
    ${dec ? `<p class="decd">Decidiste: <b>${esc(dec.label.split('→').pop().trim())}</b></p>` : ''}</div>`;
}
SHEETS.campaign = (tab = 'blocks') => {
  const st = ST();
  const tabs = `<div class="seg tabs">${[['blocks', 'Bloques'], ['chron', 'Crónica'], ['dec', 'Decisiones']].map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  let html = '';
  if (tab === 'blocks') {
    html += `<p class="lead">La campaña avanza por <b>bloques narrativos</b>. Cada bloque tiene sus misiones, objetivos, decisiones y consecuencias. El refugio no sube de nivel: lo que cambia el mundo son tus decisiones.</p>`;
    for (const b of BK.BLOCKS) {
      const bs = BK.blockState(b.id);
      html += `<section class="blk-c ${bs.state}"><div class="bh2"><span class="bn">Bloque ${b.order}</span><h3>${esc(b.n)}</h3>${draftTag(b)}${{ locked: '<i class="tag">Bloqueado</i>', active: '<i class="tag amber">En curso</i>', done: '<i class="tag teal">Completado</i>' }[bs.state]}</div>
        ${bs.state === 'locked' ? `<p class="hint">Se desbloquea con: ${esc(BK.condText(b.unlock))}</p>` : `<p>${esc(b.context)}</p><p class="goal"><b>Objetivo:</b> ${esc(b.goal)}</p>
        <div class="who">${(b.characters || []).map((id) => `<span class="wc">${pt(id)}<small>${esc(nm(id))}${S().fallen.some((f) => f.id === id) ? ' †' : ''}</small></span>`).join('')}</div>
        <div class="ml">${b.missions.map((m, i) => missionCard(b, m, i)).join('')}</div>${bs.state === 'done' && b.consequences ? `<p class="hint">${esc(b.consequences)}</p>` : ''}`}</section>`;
    }
    html += `<section class="blk-c future"><div class="bh2"><span class="bn">Bloque ${BK.BLOCKS.length}</span><h3>Pendiente de diseño</h3><i class="tag">Sin escribir</i></div><p class="hint">El siguiente bloque de la campaña todavía no existe. Lo diseña y aprueba el director creativo; se añadirá como un archivo nuevo en <code>js/content/</code> sin tocar el motor.</p></section>`;
  } else if (tab === 'chron') {
    html += `<p class="lead">Todo lo que ha pasado en el refugio. Las misiones y los acontecimientos futuros pueden consultar esta memoria.</p><div class="chron">${st.chronicle.map((e) => `<div class="ce k-${e.kind}"><span class="h">Día ${day(e.t)}</span><div>${esc(e.text)}${e.fx && e.fx.length ? `<small>${esc(e.fx.join(' · '))}</small>` : ''}</div></div>`).join('')}</div>`;
  } else {
    const ds = Object.entries(st.decisions).sort((a, b) => b[1].t - a[1].t);
    html += `<p class="lead">Registro permanente de decisiones (${ds.length}). No se pueden deshacer.</p><div class="chron">${ds.map(([id, d]) => `<div class="ce k-decision"><span class="h">Día ${day(d.t)}</span><div>${esc(d.label)}<small>${esc(id)}</small></div></div>`).join('') || '<p class="empty">Aún no tomaste ninguna decisión.</p>'}</div>`;
  }
  return {
    title: 'Campaña', html: tabs + html,
    after(b) {
      $$('.tabs button', b).forEach((x) => (x.onclick = () => openSheet('campaign', x.dataset.t)));
      $$('[data-dec]', b).forEach((x) => (x.onclick = () => openDecision(x.dataset.dec)));
    }
  };
};

/* ---------- decisión de misión ---------- */
function openDecision(mid) {
  let found = null; for (const b of BK.BLOCKS) for (const m of b.missions) if (m.id === mid) found = { b, m };
  if (!found || !BK.missionState(mid).pendingDecision) return;
  const { b, m } = found, d = m.decision;
  openModal(`<div class="wh">${BK.icon('file', 'currentColor')}<h2>${esc(d.q)}</h2><span class="sub">${esc(b.n)} · ${esc(m.n)}</span>${draftTag(b)}</div>
    <div class="wb pad story">${(m.who || []).length ? `<div class="who big">${m.who.map((id) => pt(id)).join('')}</div>` : ''}<p class="lead">${esc(d.text || '')}</p>
    <div class="opt">${d.options.map((o) => { const ok = !o.cond || BK.cond(o.cond); return `<button data-o="${o.id}" class="${ok ? '' : 'off'}"><b>${esc(o.t)}</b><span>${esc(o.d || '')}${ok ? '' : ' · Requiere: ' + esc(BK.condText(o.cond))}</span></button>`; }).join('')}</div>
    <p class="hint">La decisión es permanente y queda registrada en la crónica.</p><div class="row"><button class="btn sm ghost" id="later">Decidir más tarde</button></div></div>`, 'mid', { sticky: true });
  $('#later').onclick = closeModal;
  $$('#win .opt button').forEach((x) => (x.onclick = () => { if (x.classList.contains('off')) return toast('Esa opción no está disponible.', 'bad'); if (BK.chooseMission(mid, x.dataset.o).ok) closeModal(); }));
}

/* ---------- acontecimientos (episodios personales y sucesos) ---------- */
function openEvent(id) {
  const e = BK.STORY_EVENTS[id]; if (!e) return;
  openModal(`<div class="wh">${BK.icon(e.kind === 'episode' ? 'people' : 'bell', 'currentColor')}<h2>${esc(e.title)}</h2><span class="sub">${e.kind === 'episode' ? 'Historia personal' : 'Suceso en el refugio'}</span>${draftTag(e)}</div>
    <div class="wb pad story">${(e.who || []).length ? `<div class="who big">${e.who.map((x) => pt(x)).join('')}</div>` : ''}<p class="lead">${esc(e.text)}</p>
    ${e.choices ? `<div class="opt">${e.choices.map((o) => { const ok = !o.cond || BK.cond(o.cond); return `<button data-o="${o.id}" class="${ok ? '' : 'off'}"><b>${esc(o.t)}</b><span>${esc(o.d || '')}</span></button>`; }).join('')}</div><div class="row"><button class="btn sm ghost" id="later">Más tarde</button></div>` : '<div class="row"><button class="btn pri" id="evOk">Continuar</button></div>'}</div>`, 'mid', { sticky: !!e.choices });
  const l = $('#later'); if (l) l.onclick = closeModal;
  const ok = $('#evOk'); if (ok) ok.onclick = () => { const r = BK.resolveEvent(id); closeModal(); if (r.ok && r.fx.length) toast(esc(r.fx.join(' · ')), 'story', 'file'); };
  $$('#win .opt button').forEach((x) => (x.onclick = () => { if (x.classList.contains('off')) return; const r = BK.resolveEvent(id, x.dataset.o); if (r.ok) { closeModal(); if (r.fx.length) toast(esc(r.fx.join(' · ')), 'story', 'file'); } }));
}
BK.on('walker', (w) => { if (S().speed === 2) BK.setSpeed(1); toast(`<b>${esc(nm(w.from))}</b> se levantó. Hay un infectado suelto dentro del refugio.`, 'bad', 'bell'); });
BK.on('walker-down', (w) => toast(`Abatieron al infectado que fue <b>${esc(nm(w.from))}</b>.`, 'good', 'people'));
BK.on('inf-recovered', (id) => toast(`<b>${esc(nm(id))}</b> superó la infección.`, 'good', 'people'));
BK.on('story-event', (e) => { if (e.kind === 'system' && /^(quiere_irse|infeccion|crisis):/.test(e.id)) toast(`<b>${esc(e.title)}</b>. Toca el aviso de decisiones.`, 'bad', 'people'); else toast(`<b>${esc(e.title)}</b> · toca el aviso para verlo.`, 'story', 'file'); queueModal(() => BK.eventQueue().some((x) => x.id === e.id) && openEvent(e.id)); });

/* ---------- llegadas ---------- */
function openArrival() {
  const a = BK.arrival(); if (!a) return;
  const s = S(), esclusa = s.rooms.some((r) => r.type === 'esclusa' && r.state !== 'build');
  const freeBeds = BK.totalBeds() - BK.pop();
  const opts = [
    ['accept', `Aceptar${a.people.length > 1 ? ' a todos' : ''}`, `+${a.people.length} habitante(s). ${freeBeds > 0 ? 'Camas libres: ' + freeBeds : 'No quedan camas libres: dormirán en el suelo'}.`],
    !a.st.investigated && ['investigate', 'Investigar antes de decidir', 'Alguien los interroga por la reja. Sabrás más, pero desconfiarán un poco.'],
    ['quarantine', 'Aceptar con cuarentena (12 h)', esclusa ? 'Entran aislados en la esclusa.' : 'Requiere una Esclusa de descontaminación.', !esclusa],
    a.people.length > 1 && ['split', `Aceptar solo a ${(a.split || a.people.slice(0, 1)).map(nm).join(' y ')}`, 'El resto se queda fuera. Moral −.'],
    ['reject', 'Rechazar y cerrar la puerta', 'Moral −. Quien les tenga aprecio te lo reprochará.']
  ].filter(Boolean);
  openModal(`<div class="wh">${BK.icon('people', 'currentColor')}<h2>${esc(a.title)}</h2><span class="sub" data-live="arrT"></span>${draftTag(a)}<button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb arr"><div class="grp">${a.people.map((id) => `<div class="pc">${pt(id)}<div><b>${esc(P[id].name)} ${esc(P[id].surname)}</b>${P[id].age} años · ${esc(P[id].job)}</div></div>`).join('')}</div>
  <div><p class="lead">${esc(a.lead)}</p>${BK.arrivalVia && BK.arrivalVia(a.id) ? `<p class="via">${esc(BK.arrivalVia(a.id))}</p>` : ''}<h3>Lo que sabes</h3><ul class="intel">${(a.intel || []).map((x) => `<li>${esc(x)}</li>`).join('')}${a.st.investigated ? (a.hidden || []).map((x) => `<li class="new">${esc(x)}</li>`).join('') : (a.hidden || []).length ? `<li class="lk">Hay algo más que no te han contado. Investigar puede descubrirlo.</li>` : ''}</ul>
  <h3>Decisión</h3><div class="opt">${opts.map(([k, t, d, off]) => `<button data-a="${k}" class="${k === 'reject' ? 'danger' : ''} ${off ? 'off' : ''}"><b>${esc(t)}</b><span>${esc(d)}</span></button>`).join('')}</div></div></div>`, 'mid');
  const upd = () => { const e = $('[data-live="arrT"]'); const b = BK.arrival(); if (e && b) e.textContent = `Esperan en la puerta desde hace ${hrs(Math.max(0, S().time - (b.st.since != null ? b.st.since : S().time)))}. No hay plazo: decide cuando quieras.`; };
  upd(); arrLive = upd;
  $$('#win .opt button').forEach((b) => (b.onclick = () => { if (b.classList.contains('off')) return toast('Requiere una Esclusa de descontaminación.', 'bad'); const r = BK.decideArrival(b.dataset.a); if (!r.ok) return; if (b.dataset.a === 'investigate') openArrival(); else closeModal(); }));
}
let arrLive = null;
BK.UI.hud(() => { if (arrLive && $('#win .arr')) arrLive(); });
BK.on('arrival', (e) => { if (S().speed === 2) BK.setSpeed(1); toast(`<b>${esc(e.title)}</b>. Toca el aviso rojo para decidir.`, 'arrive', 'bell'); queueModal(openArrival); });
BK.on('arrival-end', (r) => {
  if ($('#win .arr')) closeModal();
  if (!r) return toast('No decidiste a tiempo. Los infectados llegaron antes a la puerta.', 'bad');
  if (r.fx && r.fx.length) toast(esc(r.fx.join(' · ')), 'story');
});

/* ---------- comienzo y fin de bloque, misiones ---------- */
BK.on('block-start', (b) => queueModal(() => {
  openModal(`<div class="wh">${BK.icon('file', 'currentColor')}<h2>${esc(b.n)}</h2><span class="sub">Bloque ${b.order} de la campaña</span>${draftTag(b)}</div>
  <div class="wb pad story intro"><p class="lead">${esc(b.context)}</p><p class="goal"><b>Objetivo:</b> ${esc(b.goal)}</p>
  <div class="who">${(b.characters || []).filter((id) => BK.person(id)).map((id) => `<span class="wc">${pt(id)}<small>${esc(nm(id))}</small></span>`).join('')}</div>
  ${b.status === 'borrador' ? '<p class="hint">Este bloque es un BORRADOR pendiente de aprobación del director creativo.</p>' : ''}
  <div class="row"><button class="btn pri" id="bsOk">Empezar</button></div></div>`, 'mid');
  $('#bsOk').onclick = closeModal;
}));
BK.on('mission-start', (m) => { if (!m.guide || !ST().guide) toast(`Nueva misión: <b>${esc(m.n)}</b>`, 'story', 'flag'); trackOpen = true; });
BK.on('mission-done', ({ m, fx }) => toast(`Misión completada: <b>${esc(m.n)}</b>${fx && fx.length ? '<br>' + esc(fx.join(' · ')) : ''}`, 'good', 'flag'));
BK.on('decision', ({ m }) => { toast(`<b>${esc(m.n)}</b>: tienes que tomar una decisión.`, 'story', 'file'); queueModal(() => openDecision(m.id)); });
BK.on('mission-failed', ({ m, who, fx }) => queueModal(() => {
  openModal(`<div class="wh"><h2>Misión imposible</h2><span class="sub">${esc(m.n)}</span></div><div class="wb pad"><p class="lead">${esc(nm(who))} ya no está en el refugio. Esta misión no se puede completar.</p>${fx && fx.length ? `<p>${esc(fx.join(' · '))}</p>` : ''}<div class="row"><button class="btn pri" id="mfOk">Continuar</button></div></div>`, 'small');
  $('#mfOk').onclick = closeModal;
}));
BK.on('block-done', ({ b, fx }) => queueModal(() => {
  const next = BK.BLOCKS.find((x) => BK.blockState(x.id).state !== 'done' && x !== b);
  openModal(`<div class="wh">${BK.icon('flag', 'currentColor')}<h2>Bloque completado</h2><span class="sub">${esc(b.n)}</span></div><div class="wb pad story"><p class="lead">${esc(b.consequences || '')}</p>${fx && fx.length ? `<p>${esc(fx.join(' · '))}</p>` : ''}
  <p class="hint">${next ? `Siguiente: «${esc(next.n)}».` : 'El siguiente bloque de la campaña está pendiente de diseño y aprobación. Mientras tanto, el refugio sigue vivo: llegadas, historias personales, expediciones y amenazas continúan.'}</p><div class="row"><button class="btn pri" id="bdOk">Continuar</button></div></div>`, 'mid');
  $('#bdOk').onclick = closeModal;
}));

/* ================= misiones: campaña activa + acontecimientos + expediciones ================= */
SHEETS.missions = () => {
  const s = S();
  const act = BK.activeMissions(), pend = BK.pendingDecisions(), evq = BK.eventQueue();
  let html = '';
  if (pend.length || evq.length) html += `<h3>Decisiones pendientes</h3><div class="mlist">${pend.map(({ m }) => `<button class="mrow available" data-dec="${m.id}"><span><b>${esc(m.decision.q)}</b><br><small>${esc(m.n)}</small></span><i class="tag rose">Decidir</i></button>`).join('')}${evq.map((e) => `<button class="mrow available" data-ev="${esc(e.id)}"><span><b>${esc(e.title)}</b><br><small>${e.kind === 'episode' ? 'Historia personal' : 'Suceso'}</small></span><i class="tag rose">Ver</i></button>`).join('')}</div>`;
  html += `<h3>Misiones de campaña en curso</h3>${act.length ? act.map(({ b, m }) => `<div class="mc active"><div class="mh"><b>${esc(m.n)}</b><small>${esc(b.n)}</small></div>${m.brief ? `<p>${esc(m.brief)}</p>` : ''}${objList(m)}</div>`).join('') : '<p class="empty">Ninguna. Consulta la pestaña Campaña para ver qué falta.</p>'}`;
  const rows = BK.EXPEDITIONS.filter((m) => !m.mapOnly && !(m.hide && m.hide())).map((m) => {
    const st = BK.expStatus(m), a = s.expeditions.active.find((x) => x.id === m.id);
    const rew = Object.entries(m.rew).map(([k, v]) => k === 'items' ? Object.entries(v).map(([it, q]) => `${BK.ITEMS[it].n} ×${q}`).join(', ') : `${v} ${RES_N[k]}`).join(' · ');
    const tag = { active: `<i class="tag amber">Fuera · ${hrs(a ? a.ends - s.time : 0)}</i>`, done: '<i class="tag">Hecha</i>', locked: '<i class="tag">Bloqueada</i>', available: '<i class="tag teal">Preparar</i>' }[st.state];
    return `<button class="mrow ${st.state}" data-id="${m.id}"><span><b>${esc(m.n)}</b>${m.repeat ? ' <i class="tag">Repetible</i>' : ''}<br><small>${m.hours} h · riesgo ${'●'.repeat(m.risk)}${'○'.repeat(4 - m.risk)} · equipo ${m.team[0]}–${m.team[1]}</small><br><small class="rew">${esc(rew)}</small>${st.why && st.why.length ? `<br><small class="bad">Requiere: ${esc(st.why.join(' · '))}</small>` : ''}</span>${tag}</button>`;
  }).join('');
  html += `<h3>Expediciones</h3><p class="hint">Salidas al exterior a por recursos y objetos. Quien sale deja su puesto vacío y puede no volver. Para explorar regiones y tratar con otras comunidades, abre el Mapa.</p><div class="mlist">${rows}</div>`;
  return {
    title: 'Misiones', html,
    after(b) {
      $$('[data-dec]', b).forEach((x) => (x.onclick = () => openDecision(x.dataset.dec)));
      $$('[data-ev]', b).forEach((x) => (x.onclick = () => openEvent(x.dataset.ev)));
      $$('.mrow.available[data-id]', b).forEach((x) => (x.onclick = () => openExpedition(x.dataset.id)));
      $$('.mrow.locked[data-id]', b).forEach((x) => (x.onclick = () => toast('Expedición bloqueada: ' + esc(BK.expStatus(BK.EXPEDITIONS.find((m) => m.id === x.dataset.id)).why.join(' · ')), 'bad')));
    }
  };
};

/* ---------- preparación de expediciones ---------- */
function mapPlaces(extra) {
  const w = ST().world, out = [];
  for (const [k, pl] of Object.entries(BK.MAP_PLACES)) {
    const known = w.places[k], target = extra && extra.includes(k);
    if (!known && !target) continue;
    out.push({ ...pl, k: k === 'refugio' ? 'home' : target ? 'target' : 'seen', col: k === 'refugio' ? '#4fd1b5' : target ? '#ff6b57' : '#ffc857' });
  }
  return out;
}
function openExpedition(id) {
  const m = BK.EXPEDITIONS.find((x) => x.id === id), s = S();
  const cands = s.people.filter((p) => !BK.isChild(p.id) && p.id !== 'tizon');
  const sel = new Set(), sup = { food: Math.min(s.res.food | 0, Math.ceil((m.team[0] * m.hours) / 8)), med: 0, ammo: 0 };
  let ap = m.dyn === 'visit' ? 2 : 0;
  const opt = { gear: [] }, trans = BK.transportFor ? BK.transportFor(m) : [], gearAll = BK.GEAR ? Object.keys(BK.GEAR) : [];
  const rew = Object.entries(m.rew).map(([k, v]) => k === 'items' ? Object.entries(v).map(([it, q]) => `${BK.ITEMS[it].n} ×${q}`).join(', ') : `${v} ${RES_N[k]}`);
  openModal(`<div class="wh">${BK.icon('flag', 'currentColor')}<h2>${esc(m.n)}</h2><span class="sub">${esc(m.region)} · ${m.hours} h · riesgo ${m.risk}/4</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb exp"><div>
    <div class="bigmap"><canvas id="bm"></canvas></div>
    <p class="lead">${esc(m.d)}</p>
    <div class="chips">${rew.map((x) => `<span class="rw">${esc(x)}</span>`).join('')}</div>
  </div><div>
    <h3>Equipo <span id="pc"></span></h3><div class="picks">${cands.map((p) => { const why = BK.canGo(p.id); return `<button class="pick ${why ? 'off' : ''}" data-id="${p.id}" ${why ? `data-why="${esc(why)}"` : ''}>${pt(p.id)}<span><b>${esc(P[p.id].name)}</b>${why ? esc(why) : `Com ${P[p.id].skills.combate} · Exp ${P[p.id].skills.exploracion}`}</span></button>`; }).join('')}</div>
    <h3>Suministros</h3><div class="steps">${[['food', 'Raciones', 2], ['med', 'Medicinas', 1], ['ammo', 'Munición', 10]].map(([k, l, st]) => `<div class="stp"><span>${l}<small>tienes ${fmt(s.res[k] || 0)}</small></span><button class="btn sm" data-k="${k}" data-d="-${st}">−</button><b id="sp_${k}"></b><button class="btn sm" data-k="${k}" data-d="${st}">+</button></div>`).join('')}</div>
    ${gearAll.length ? `<h3>Equipamiento</h3><div class="picks trans gear">${gearAll.map((g) => { const n = BK.gearCount(g); return `<button class="pick ${n ? '' : 'off'}" data-gear="${g}" ${n ? '' : 'data-why="No tienes: se fabrica en el taller o se encuentra fuera"'}><span><b>${esc(BK.GEAR[g].n)} <small>×${n}</small></b>${esc(BK.GEAR[g].d)}</span></button>`; }).join('')}</div>` : ''}
    ${trans.length ? `<h3>Transporte</h3><div class="picks trans">${trans.map((t) => `<button class="pick ${t.why ? 'off' : ''}" data-tr="${t.k}" ${t.why ? `data-why="${esc(t.why)}"` : ''}><span><b>${esc(t.n)}</b>${esc(t.why || t.d)}</span></button>`).join('')}</div>` : ''}
    ${BK.liveAllowed && BK.liveAllowed(m) ? `<h3>Al llegar</h3><div class="seg lvopt"><button data-lv="0" class="on">Que lo resuelvan solos</button><button data-lv="1">En directo (tomas el control)</button></div>` : ''}
    <h3>Aproximación</h3><div class="seg ap">${BK.APPROACHES.map((x, i) => `<button data-i="${i}" class="${i === ap ? 'on' : ''}">${esc(x.n)}</button>`).join('')}</div>
    <div class="odds"><div><small>Probabilidad estimada de éxito</small><div class="big" id="od">—</div></div><button class="btn pri" id="go">Enviar</button></div><div class="meter2"><i id="odb"></i></div><ul id="notes" class="notes"></ul>
  </div></div>`, 'big');
  const pl = BK.MAP_PLACES[m.place], home = BK.MAP_PLACES.refugio;
  const far = pl && (pl.p[0] > 1.15 || pl.p[1] > 41.85 || pl.p[0] < -1.55 || pl.p[1] < 40.25);
  BK.drawMap($('#bm'), far ? BK.MAP_WIDE : [-1.6, 1.2, 40.2, 41.9], true, { places: mapPlaces([m.place]).map((q) => q.k === 'home' || q.k === 'target' || q.k === 'team' || (BK.LOCATIONS && Object.entries(BK.LOCATIONS).some(([id, L]) => L.type === 'ciudad' && BK.MAP_PLACES[id] && BK.MAP_PLACES[id].n === q.n)) ? q : { ...q, quiet: 1 }), routes: pl ? [[home.p, pl.p]] : [] });
  const calc = () => {
    const team = [...sel], o = BK.expOdds(m, team, sup, ap, opt);
    const hh = BK.expHours ? BK.expHours(m, opt) : m.hours; const sb = $('#win .wh .sub'); if (sb) sb.textContent = `${m.region} · ${hh} h · riesgo ${m.risk}/${m.risk > 4 ? 5 : 4}`;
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
  $$('#win [data-tr]').forEach((b) => (b.onclick = () => {
    if (b.dataset.why) return toast(esc(b.dataset.why), 'bad');
    const k = b.dataset.tr; const on = !opt[k]; for (const t of trans) delete opt[t.k]; if (on) opt[k] = true;
    $$('#win [data-tr]').forEach((x) => x.classList.toggle('on', !!opt[x.dataset.tr])); calc();
  }));
  $$('#win [data-gear]').forEach((b) => (b.onclick = () => {
    if (b.dataset.why) return toast(esc(b.dataset.why), 'bad');
    const g = b.dataset.gear, i = opt.gear.indexOf(g); if (i >= 0) opt.gear.splice(i, 1); else opt.gear.push(g);
    b.classList.toggle('on', i < 0); calc();
  }));
  $$('#win .seg.ap button').forEach((b) => (b.onclick = () => { ap = +b.dataset.i; $$('#win .seg.ap button').forEach((x) => x.classList.toggle('on', x === b)); calc(); }));
  $$('#win .seg.lvopt button').forEach((b) => (b.onclick = () => { opt.live = b.dataset.lv === '1'; $$('#win .seg.lvopt button').forEach((x) => x.classList.toggle('on', x === b)); calc(); }));
  $('#go').onclick = () => { const r = BK.sendExpedition(m.id, [...sel], sup, ap, opt); if (r.ok) { closeModal(); closeSheet(); toast(`El equipo sale hacia <b>${esc(m.n)}</b>.`, 'good', 'flag'); } };
  calc();
}
BK.on('expedition-result', (r) => queueModal(() => {
  const cls = r.out === 'ok' ? 'good' : r.out === 'partial' ? 'amber' : 'bad';
  openModal(`<div class="wh">${BK.icon('flag', 'currentColor')}<h2>${esc(r.m.n)}</h2><span class="sub">Regreso de la expedición</span><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb pad"><p class="big ${cls}">${esc(r.title)}</p><div class="who">${r.team.map((id) => pt(id)).join('')}</div><p>Equipo: ${esc(r.names)}.</p>
  <h3>Botín</h3><p>${r.got.length ? r.got.map(esc).join(' · ') : 'Nada.'}</p>
  ${r.worldLines && r.worldLines.length ? `<h3>En el exterior</h3><ul class="notes">${r.worldLines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
  ${r.hurt.length ? `<h3>Heridos</h3><p>${r.hurt.map((i) => esc(nm(i))).join(', ')} (necesitan la enfermería).</p>` : ''}
  ${r.dead.length ? `<h3>Caídos</h3><p class="bad">${r.dead.map((i) => esc(nm(i))).join(', ')} no ha${r.dead.length > 1 ? 'n' : ''} vuelto.</p>` : ''}
  <div class="row"><button class="btn pri" id="okM">Continuar</button></div></div>`, 'small');
  $('#okM').onclick = closeModal;
}));

/* ---------- muerte, asaltos, peleas, descubrimientos ---------- */
BK.on('death-aftermath', ({ id, cause, lines, unfinished }) => queueModal(() => {
  const d = P[id];
  openModal(`<div class="wh"><h2>${esc(d.name)} ${esc(d.surname || '')}</h2><span class="sub">${d.age} años · ${esc(d.job)}</span></div>
  <div class="wb pad story death"><div class="who big">${pt(id)}</div><p class="lead">Murió ${esc(cause)}. No hay vuelta atrás.</p>
  ${lines.length ? `<ul class="notes">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p>Nadie en el refugio tenía un vínculo fuerte con esta persona.</p>'}
  ${unfinished ? `<p class="hint">${esc(unfinished.trim())}</p>` : ''}<div class="row"><button class="btn" id="dOk">Continuar</button></div></div>`, 'small');
  $('#dOk').onclick = closeModal;
}));
BK.on('attack', (r) => {
  if (!r.hurt.length && !r.destroyed) return toast(`Asalto nocturno rechazado (${r.str} contra ${r.def}). Munición gastada: ${r.ammo}.`, 'good', 'ammo');
  queueModal(() => {
    openModal(`<div class="wh">${BK.icon('bell', 'currentColor')}<h2>Asalto nocturno</h2><span class="sub">Fuerza ${r.str} · defensa ${r.def}</span></div>
    <div class="wb pad"><p class="lead">Los infectados han roto las defensas exteriores.</p>${r.hurt.length ? `<p>Heridos: ${r.hurt.map((i) => esc(nm(i))).join(', ')}.</p>` : ''}${r.dead.length ? `<p class="bad">Ha muerto: ${r.dead.map((i) => esc(nm(i))).join(', ')}.</p>` : ''}${r.destroyed ? `<p class="bad">Destruida: ${esc(r.destroyed)}.</p>` : ''}
    <p class="hint">Más guardias en la Armería o en el Puesto de defensa, munición y gente con experiencia en combate reducen el riesgo. La amenaza crece cada día.</p><div class="row"><button class="btn pri" id="atOk">Continuar</button></div></div>`, 'small');
    $('#atOk').onclick = closeModal;
  });
});
BK.on('fight', ({ a, b }) => toast(`<b>${esc(nm(a))}</b> y <b>${esc(nm(b))}</b> se pelearon.`, 'bad', 'people'));
BK.on('discover', ({ id, what }) => toast(`Descubres algo de <b>${esc(nm(id))}</b>: ${esc(what)}.`, 'story', 'people'));
BK.on('chapter', ({ id, i }) => toast(`Nuevo capítulo de <b>${esc(nm(id))}</b>: «${esc(P[id].chapters[i].t)}».`, 'story', 'file'));
BK.on('left', ({ id }) => toast(`<b>${esc(nm(id))}</b> se fue del refugio.`, 'bad', 'people'));

/* ================= supervivientes ================= */
SHEETS.people = () => {
  const s = S();
  const rows = s.people.map((p) => { const j = p.room && BK.room(p.room); return `<button class="prow" data-id="${p.id}">${pt(p.id)}<span><b>${esc(P[p.id].name)}</b>${j ? esc(CAT[j.type].n) : BK.isChild(p.id) ? 'Menor' : '<span class="warnTxt">Sin puesto</span>'} · ${stateTxt(p)}</span>${p.grief > s.time ? '<i class="tag violet">Duelo</i>' : ''}${p.needs.salud < 50 ? '<i class="tag red">Herido</i>' : ''}</button>`; }).join('');
  const free = s.people.filter((p) => !p.room && !p.away && !BK.isChild(p.id)).length;
  return {
    title: `Supervivientes <em>${BK.pop()}</em>`,
    html: `<p class="lead">${BK.pop()} habitantes · ${BK.totalBeds()} camas${free ? ` · <b class="warnTxt">${free} sin puesto</b>` : ''}. Toca a alguien para ver su estado; su historia se descubre con el tiempo y la confianza.</p><div class="plist">${rows}</div>
      ${s.fallen.length ? `<h3>Caídos</h3><div class="plist">${s.fallen.map((f) => `<button class="prow dead" data-arch="${f.id}">${pt(f.id)}<span><b>${esc(P[f.id].name)} †</b>Día ${f.day} · ${esc(f.cause)}</span></button>`).join('')}</div>` : ''}
      ${(s.gone || []).length ? `<h3>Se marcharon</h3><div class="plist">${s.gone.map((f) => `<button class="prow dead" data-arch="${f.id}">${pt(f.id)}<span><b>${esc(P[f.id].name)}</b>Día ${f.day} · ${esc(f.why || '')}</span></button>`).join('')}</div>` : ''}
      <button class="btn wide" id="archBtn">Abrir las fichas de personaje</button>`,
    after(b) {
      $$('.prow[data-id]', b).forEach((x) => (x.onclick = () => openCard(x.dataset.id, 'info')));
      $$('.prow[data-arch]', b).forEach((x) => (x.onclick = () => openArchive(x.dataset.arch)));
      $('#archBtn', b).onclick = () => openArchive(s.people[0] && s.people[0].id);
    }
  };
};
const fieldHTML = (v) => {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '<span class="pend">Pendiente de redacción</span>';
  if (Array.isArray(v)) return typeof v[0] === 'object' ? `<div class="tl">${v.map((e) => `<div><b>${esc(e.d)}</b>${esc(e.t)}</div>`).join('')}</div>` : `<div class="chips">${v.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`;
  return esc(v);
};
const FIELD_N = { appearance: 'Apariencia', clothes: 'Vestimenta', voice: 'Voz', traits: 'Rasgos', strengths: 'Fortalezas', weaknesses: 'Debilidades', values: 'Valores', beliefs: 'Creencias', before: 'Su vida antes', timeline: 'Lo que vivió', fears: 'Miedos', phobia: 'Fobia', aspiration: 'Lo que busca', conflict: 'Conflicto', extreme: 'Bajo presión extrema', secret: 'Secreto' };
/* ================= ficha de personaje (v0.4) =================
   Lista de supervivientes · retrato ilustrado animado · información y pestañas.
   Todos los datos vienen del estado del juego y de data.js; no se muestra nada que no exista. */
const NEED_IC = { hambre: 'food', sed: 'water', sueno: 'bell', salud: 'med', estres: 'power', moral: 'flag', social: 'people' };
const pips = (v) => `<span class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</span>`;
function needRow([k, l, inv], v) {
  const val = Math.round(v), good = inv ? 100 - val : val;
  const cls = good >= 60 ? 'g' : good >= 35 ? 'y' : 'r';
  return `<div class="nrow"><span class="ni">${BK.icon(NEED_IC[k] || 'bell')}</span><span class="nl">${l}${inv ? ' <small>(menos es mejor)</small>' : ''}</span><span class="nb ${cls}"><i style="width:${Math.max(2, val)}%"></i><b>${val} / 100</b></span></div>`;
}
function openCard(id, tab = 'info') {
  const s = S(), ids = [...s.people.map((p) => p.id), ...s.fallen.map((f) => f.id), ...(s.gone || []).map((g) => g.id)];
  if (!ids.length) return;
  if (!ids.includes(id)) id = ids[0];
  BK.emit('archive-open', id);
  V().selPerson = BK.person(id) ? id : null;
  const d = P[id], p = BK.person(id), fall = s.fallen.find((f) => f.id === id), gone = (s.gone || []).find((g) => g.id === id);
  const list = ids.map((i) => {
    const dd = P[i], dead = s.fallen.some((f) => f.id === i), left = (s.gone || []).some((g) => g.id === i);
    return `<button class="pp ${i === id ? 'on' : ''} ${dead || left ? 'off' : ''}" data-id="${i}">${pt(i)}<span><b>${esc(dd.name)}${dead ? ' †' : ''}</b><small>${esc(dd.role || dd.job)}</small></span></button>`;
  }).join('');
  const status = fall ? `<span class="tag red">Murió el día ${fall.day}</span>` : gone ? `<span class="tag">Se marchó el día ${gone.day}</span>`
    : `${stateTxt(p)}${p.grief > s.time ? ' <span class="tag violet">De duelo</span>' : ''}${p.sick ? ' <span class="tag red">Enfermo</span>' : ''}${p.inf && p.inf.known ? ` <span class="tag green">Infectado · ${esc(BK.infStageText(p))}</span>` : ''}${p.infSurvived ? ' <span class="tag">Sobrevivió a la infección</span>' : ''}${p.quarantine > s.time ? ' <span class="tag amber">Cuarentena</span>' : ''}`;
  const sex = d.gender === 'Mujer' ? '♀' : d.gender === 'Hombre' ? '♂' : '';
  const tabs = [['info', 'Información', 'file'], ['perfil', 'Quién es', 'people'], ['hist', 'Capítulos', 'flag'], ['rel', 'Relaciones', 'link'], ['evo', 'Evolución', 'globe'], ['mem', 'Recuerdos', 'box']];
  const html = `<div class="fcard">
    <div class="fl">
      <div class="flh">${BK.icon('people')}<div><b>Supervivientes</b><small>${BK.pop()} en el refugio${s.fallen.length ? ` · ${s.fallen.length} caídos` : ''}</small></div></div>
      <div class="list">${list}</div>
    </div>
    <div class="fp ${fall ? 'dead' : ''}"><canvas data-portrait="${id}" data-anim="1" class="hero"></canvas><div class="fpn">${esc(d.nat || '')}${d.origin ? ' · ' + esc(d.origin) : ''}</div></div>
    <div class="fi">
      <button class="x" aria-label="Cerrar">×</button>
      <div class="fhd"><h2>${esc(d.name)} ${esc(d.surname)}</h2>
        <div class="frow"><span class="role">${esc(d.role || d.job)}</span><span class="age">${sex} ${d.age} años</span>${d.importance ? `<span class="imp">${esc(d.importance)}</span>` : ''}</div>
        <div class="fst">${status}</div></div>
      <div class="tb" id="tb"></div>
    </div>
    <div class="ftabs">${tabs.map(([k, l, ic]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${BK.icon(ic)}<span>${l}</span></button>`).join('')}</div>
  </div>`;
  openModal(html, 'big cardwin');
  $$('#win .pp').forEach((b) => (b.onclick = () => openCard(b.dataset.id, tab)));
  const on = $('#win .pp.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  const known = (k) => BK.isKnown(id, k);
  const lockTxt = (k) => esc(BK.condText(BK.sectionRule(id, BK.PROFILE.find((x) => x.k === k))));
  /* vida diaria: qué hace ahora, cómo está, su horario y su forma de ser (si ya se conoce su personalidad) */
  const lifeBox = (p, kp) => {
    if (!BK.lifeText) return '';
    const L = BK.LIFE, pe = BK.persOf(id), sw = L.sleepWindow(id), fh = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
    const emo = BK.emoOf(p), EM = { joy: 'Contento', anger: 'Enojado', fear: 'Con miedo', sad: 'Triste', tired: 'Agotado' };
    const pr = L.PREF[id], prT = pr && { draw: 'Dibujar', archive: 'Ordenar papeles y archivos', garden: 'Cuidar las plantas', cookfree: 'Cocinar', study: 'Estudiar', radio: 'Escuchar la radio', cameras: 'Mirar las cámaras', train: 'Entrenar', tinker: 'Arreglar cosas', patrol: 'Revisar la entrada', toy: 'Jugar con su radio' }[pr.act];
    const ways = [];
    if (pe.soc > 1) ways.push('busca compañía'); else if (pe.soc < -1) ways.push('habla poco');
    if (pe.sol > 1) ways.push('necesita ratos a solas');
    if (pe.care > 1.5) ways.push('cuida de los demás y visita a los enfermos');
    if (pe.irr > 1) ways.push('choca con facilidad');
    if (pe.dil > 1) ways.push('alarga sus turnos de trabajo');
    if (pe.anx > 1) ways.push('se asusta con facilidad');
    if (pe.anx < -1) ways.push('mantiene la calma');
    return `<section class="fbox wide"><h3>Vida diaria</h3><dl class="kv"><dt>Ahora</dt><dd data-live="lnow">${esc(BK.lifeText(p) || '—')}</dd><dt>Ánimo</dt><dd>${emo ? EM[emo] : 'Sin sobresaltos'}</dd>
      <dt>Duerme</dt><dd>de ${fh(sw[0])} a ${fh(sw[0] + sw[1])}</dd>${prT ? `<dt>En su tiempo libre</dt><dd>${esc(prT)}</dd>` : ''}
      ${kp && ways.length ? `<dt>Forma de ser</dt><dd>${esc(ways.join(' · '))}</dd>` : ''}</dl></section>`;
  };
  /* v0.8: infección (solo si se sabe: una mordida oculta no aparece hasta que hay síntomas) */
  const infLive = (p) => {
    const inf = p.inf, st = BK.infStage(p), tr = BK.infTrend(p), c = BK.infCare(p);
    return `<div class="infbar s${st}"><i style="width:${Math.max(2, Math.round(inf.load))}%"></i><b>${esc(BK.infStageText(p))} · carga ${Math.round(inf.load)} / 100</b></div>
      <dl class="kv"><dt>Tendencia</dt><dd class="${tr > 0 ? 'warnTxt' : 'okTxt'}">${tr > 0 ? `Empeora (+${fmt(tr)} por hora)` : tr < 0 ? `Mejora (−${fmt(-tr)} por hora)` : 'Estable'}</dd>
      <dt>Cuidados</dt><dd>${esc(BK.infCareText(p))} · ${esc(c.parts.join(' · '))}</dd></dl>`;
  };
  const infBox = (p) => {
    const inf = p.inf; if (!inf || !inf.known) return '';
    const V = BK.VARIANTS[inf.v], what = inf.kind === 'mordida' ? `Mordida de ${V.n.toLowerCase()} en ${inf.limb}` : `Fluidos de un ${V.n.toLowerCase()}`;
    const b = (k, l, dis) => `<button class="btn ${inf.care === k ? 'pri' : ''}" data-inf="${k}" ${dis ? 'disabled' : ''}>${l}</button>`;
    const enf = s.rooms.some((r) => r.type === 'enfermeria' && r.state === 'ok'), esc_ = s.rooms.some((r) => r.type === 'esclusa' && r.state === 'ok');
    return `<section class="fbox wide inf"><h3>Infección</h3><p class="hint">${esc(what)} ${esc(inf.src)}, hace ${Math.floor((s.time - inf.t0) / 60)} h. Gravedad ${['', 'leve', 'seria', 'muy seria'][inf.sev]}${inf.caut ? ' · herida cauterizada' : ''}. Si la carga llega a 100, muere y se levanta${inf.bound ? ' (está atado: no hará daño)' : inf.care === 'isolate' ? ' (está aislado: no hará daño)' : ''}. Si baja a 0, se recupera.</p>
      <div data-live="inf">${infLive(p)}</div>
      ${inf.bound ? '' : `<div class="row fact">${b('treat', 'Tratar en la enfermería', !enf)}${b('isolate', 'Aislar en la esclusa', !esc_)}${b('watch', 'Solo vigilar', false)}</div>`}</section>`;
  };
  const infoHTML = () => {
    const tr = p ? BK.trust(id) : null, job = p && p.room && BK.room(p.room), bed = p && p.bed && BK.room(p.bed);
    return `<div class="fgrid">
      ${p ? infBox(p) : ''}
      ${p ? `<section class="fbox wide"><h3>Estado general</h3><div class="needs2" data-live="needs">${NEEDS.map((n) => needRow(n, p.needs[n[0]])).join('')}</div></section>` : ''}
      <section class="fbox"><h3>Rasgos</h3>${known('personality') ? `<div class="traits">${(d.traits || []).map((t) => `<span>${esc(t)}</span>`).join('') || '<span class="pend">Pendiente de redacción</span>'}</div>` : `<p class="lk">Por descubrir · ${lockTxt('personality')}</p>`}
        ${p ? `<h3>Confianza en ti</h3><div class="trust2"><div><i style="width:${Math.max(0, tr)}%"></i></div><b>${Math.round(tr)}</b></div>` : ''}</section>
      <section class="fbox"><h3>Capacidades</h3><div class="skl">${SK.map(([k, l]) => `<div><span>${l}</span>${pips(d.skills[k])}<b>${d.skills[k]}</b></div>`).join('')}</div></section>
${p ? lifeBox(p, known('personality')) : ''}
      ${p ? `<section class="fbox wide"><h3>En el refugio</h3><dl class="kv"><dt>Puesto</dt><dd>${job ? esc(CAT[job.type].n) : BK.isChild(id) ? 'Menor, no trabaja' : '<span class="warnTxt">Ninguno</span>'}</dd><dt>Cama</dt><dd>${bed ? esc(CAT[bed.type].n) : 'Duerme en el suelo'}</dd><dt>Desde</dt><dd>Día ${day(p.joined || 0)}</dd></dl>
        <div class="row fact">${BK.isChild(id) || p.away ? '' : '<button class="btn pri" data-a="assign">Asignar a una instalación</button>'}${job ? '<button class="btn" data-a="unassign">Quitar del puesto</button>' : ''}${p.away ? '' : '<button class="btn" data-a="focus">Ver en el refugio</button>'}</div></section>` : ''}
    </div>`;
  };
  const fill = (k) => {
    const tb = $('#tb'); if (!tb) return;
    tb.scrollTop = 0;
    if (k === 'info') {
      tb.innerHTML = infoHTML();
      $$('[data-a]', tb).forEach((x) => (x.onclick = () => {
        const a = x.dataset.a;
        if (a === 'assign') { closeModal(); BK.UI.enterAssign(id); }
        if (a === 'unassign') { BK.unassign(id); fill('info'); }
        if (a === 'focus') { closeModal(); BK.world.focusPerson(p); }
      }));
      $$('[data-inf]', tb).forEach((x) => (x.onclick = () => { const r = BK.setInfCare(id, x.dataset.inf); if (r && r.ok) fill('info'); }));
    } else if (k === 'perfil') {
      tb.innerHTML = `<p class="hint">Lo que sabes de ${esc(d.name)} depende del tiempo que lleva aquí, de su confianza en ti y de lo que pase.</p>` + BK.PROFILE.map((sec) => {
        if (!known(sec.k)) return `<div class="sec lk"><h4>${esc(sec.n)}</h4><small>Por descubrir · ${esc(BK.condText(BK.sectionRule(id, sec)))}</small></div>`;
        return `<div class="sec"><h4>${esc(sec.n)}</h4><dl class="kv">${sec.f.map((f) => `<dt>${FIELD_N[f] || f}</dt><dd>${fieldHTML(d[f])}</dd>`).join('')}</dl></div>`;
      }).join('');
    } else if (k === 'hist') {
      const chs = d.chapters || [];
      tb.innerHTML = chs.length ? chs.map((ch, i) => {
        if (known('cap' + i)) return `<div class="ch"><h4>${esc(ch.t)}</h4><p>${esc(ch.text || '')}</p></div>`;
        const rule = BK.chapterRule(id, i);
        return `<div class="ch lk"><h4>${esc(ch.t.split('·')[0])}· ???</h4><small>${esc(BK.condText(rule))}</small>${ch.hint ? `<small class="note">Nota de diseño de v0.1, sin aprobar: ${esc(ch.hint)}</small>` : ''}</div>`;
      }).join('') + (fall || gone ? '<p class="hint">Su historia quedó inconclusa.</p>' : '') : '<p class="empty">Su arco personal está pendiente de redacción.</p>';
    } else if (k === 'evo') {
      const lg = BK.psychLog(id);
      tb.innerHTML = `<p class="hint">Estado psicológico de partida: ${esc(d.psych || 'sin datos')}.</p>` + (lg.length ? `<div class="chron">${lg.map((e) => `<div class="ce"><span class="h">Día ${day(e.t)}</span><div>${esc(e.txt)}</div></div>`).join('')}</div>` : '<p class="empty">Sin cambios registrados.</p>');
    } else if (k === 'rel') {
      const others = [...s.people.map((x) => x.id), ...s.fallen.map((f) => f.id)].filter((o) => o !== id);
      const rows = others.map((o) => ({ o, v: BK.rel(id, o), note: ((d.relations || []).find((r) => r.id === o) || {}).note })).filter((r) => Math.abs(r.v) >= 1 || r.note).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
      tb.innerHTML = rows.length ? rows.map(({ o, v, note }) => `<div class="rel">${pt(o)}<div><b>${esc(nm(o))}${s.fallen.some((f) => f.id === o) ? ' †' : ''}</b> · <span class="${v < 0 ? 'bad' : 'good'}">${BK.relLabel(v)} (${Math.round(v)})</span>${note && known('personality') ? `<div class="rn">${esc(note)}</div>` : ''}</div></div>`).join('') : '<p class="empty">Aún no tiene vínculos con nadie del refugio.</p>';
      BK.UI.paintPortraits(tb);
    } else {
      tb.innerHTML = (d.memories || []).length ? `<div class="mem">${d.memories.map((m) => `<div class="${m.found ? '' : 'no'}"><h5>${m.found ? esc(m.n) : 'Objeto sin descubrir'}</h5>${m.found ? esc(m.d) : ''}</div>`).join('')}</div>` : '<p class="empty">Ningún recuerdo descubierto.</p>';
    }
  };
  const tbs = $$('#win .ftabs button');
  tbs.forEach((b) => (b.onclick = () => { tbs.forEach((x) => x.classList.toggle('on', x === b)); tab = b.dataset.t; fill(tab); }));
  fill(tab);
  // barras de estado en vivo mientras la ficha está abierta
  if (p) {
    const iv = setInterval(() => {
      const e = $('#win [data-live="needs"]');
      if (!$('#win .fcard') || $('#modal').hidden) return clearInterval(iv);
      if (e) e.innerHTML = NEEDS.map((n) => needRow(n, p.needs[n[0]])).join('');
      const ln = $('#win [data-live="lnow"]');
      if (ln && BK.lifeText) ln.textContent = BK.lifeText(p) || '—';
      const il = $('#win [data-live="inf"]'); if (il && p.inf) il.innerHTML = infLive(p);
    }, 1000);
  }
}
function openArchive(id, tab = 'perfil') { openCard(id, tab); }
BK.UI.openCard = openCard;
BK.UI.openExpedition = openExpedition;
BK.UI.mapPlaces = mapPlaces;
BK.UI.openArchive = openArchive;

/* ================= relaciones ================= */
SHEETS.relations = (sel) => {
  const s = S(), ids = s.people.map((p) => p.id);
  if (!sel || !ids.includes(sel)) sel = ids[0];
  BK.emit('rel-open');
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const v = BK.rel(ids[i], ids[j]); if (v <= -40 || v >= 60) pairs.push([ids[i], ids[j], v]); }
  pairs.sort((a, b) => a[2] - b[2]);
  const relBar = (v) => `<div class="rb"><i style="${v < 0 ? `right:50%;width:${-v / 2}%` : `left:50%;width:${v / 2}%`}" class="${v < 0 ? 'neg' : 'pos'}"></i></div>`;
  const rows = ids.filter((o) => o !== sel).map((o) => ({ o, v: BK.rel(sel, o) })).sort((a, b) => b.v - a.v);
  return {
    title: 'Relaciones',
    html: `<p class="lead">Las relaciones cambian con la convivencia, el trabajo compartido, las peleas, los duelos y tus decisiones. Afectan a las expediciones, a los conflictos y a quién se queda.</p>
      <div class="pchips">${ids.map((i) => `<button class="pc2 ${i === sel ? 'on' : ''}" data-s="${i}">${pt(i)}<small>${esc(nm(i))}</small></button>`).join('')}</div>
      <h3>${esc(nm(sel))} · confianza en ti ${Math.round(BK.trust(sel))}</h3>
      <div class="rlist">${rows.map(({ o, v }) => `<div class="rr">${pt(o)}<span><b>${esc(nm(o))}</b><small>${BK.relLabel(v)} · ${Math.round(v)}</small></span>${relBar(v)}</div>`).join('') || '<p class="empty">Nadie más en el refugio.</p>'}</div>
      <h3>Tensiones y vínculos fuertes</h3>${pairs.length ? `<div class="rlist">${pairs.map(([a, b, v]) => `<div class="rr pair"><span><b>${esc(nm(a))} · ${esc(nm(b))}</b><small>${BK.relLabel(v)} · ${Math.round(v)}${v <= -50 ? ' · riesgo de pelea' : ''}</small></span>${relBar(v)}</div>`).join('')}</div>` : '<p class="empty">Ninguna por ahora.</p>'}`,
    after(b) { $$('[data-s]', b).forEach((x) => (x.onclick = () => openSheet('relations', x.dataset.s))); }
  };
};

/* ================= mapa ================= */
SHEETS.map = () => {
  BK.emit('map-open');
  const w = ST().world, s = S();
  const known = Object.keys(w.places).filter((k) => BK.MAP_PLACES[k]);
  const target = BK.EXPEDITIONS.filter((m) => BK.expStatus(m).state === 'available' && !w.places[m.place]).map((m) => m.place);
  const comms = Object.values(w.communities);
  return {
    title: 'Mapa',
    html: `<div class="bigmap sheetmap"><canvas id="smap"></canvas></div>
      <p class="hint"><span class="lg home"></span>Refugio <span class="lg seen"></span>Explorado <span class="lg target"></span>Destino de expedición disponible</p>
      <h3>Lugares conocidos</h3><div class="mlist">${known.map((k) => { const exps = BK.EXPEDITIONS.filter((m) => m.place === k); const z = BK.zoneOf(k), stir = BK.zoneStir(k); return `<div class="mrow done"><span><b>${esc(BK.MAP_PLACES[k].n)}</b> <span class="tag ${z.dens >= 4 ? 'red' : z.dens >= 3 ? 'amber' : ''}">Infectados: ${BK.DENS_TXT[z.dens]}${stir >= 0.5 ? ' · agitada' : ''}</span><br><small>${k === 'refugio' ? 'Su búnker' : exps.map((m) => `${esc(m.n)}${s.expeditions.done[m.id] ? ` ×${s.expeditions.done[m.id]}` : ''}`).join(' · ')}</small><br><small>${esc(z.d)} ${BK.zoneVariants(k).map((v) => esc(BK.VARIANTS[v].pl)).join(', ')}.</small></span></div>`; }).join('')}</div>
      <h3>Tipos de infectados</h3><div class="mlist">${Object.entries(BK.VARIANTS).map(([k, v]) => `<div class="mrow"><span><b>${esc(v.pl)}</b><br><small>${esc(v.d)}</small></span></div>`).join('')}</div>
      <p class="hint">Hécate se transmite por mordidas y fluidos. Una mordida no transforma al instante: provoca una enfermedad que se puede superar con cuidados. Quien muere por la infección se levanta.</p>
      <h3>Comunidades</h3>${comms.length ? comms.map((c) => `<div class="mrow"><span><b>${esc(c.n)}</b><br><small>${esc(c.d || '')}</small></span></div>`).join('') : '<p class="empty">Ninguna comunidad conocida todavía. Aparecerán a través de la campaña.</p>'}
      <h3>Amenaza exterior</h3><p>${'▮'.repeat(Math.min(10, Math.round(w.threat)))}${'▯'.repeat(Math.max(0, 10 - Math.round(w.threat)))} <b>${fmt(w.threat)}</b> · crece cada día; los asaltos nocturnos empiezan el día ${BK.THREAT.firstDay}.</p>`,
    after() { requestAnimationFrame(() => { const cv = $('#smap'); if (cv) BK.drawMap(cv, [-1.6, 1.2, 40.2, 41.9], true, { places: mapPlaces(target) }); }); }
  };
};

/* ================= investigación ================= */
SHEETS.research = () => {
  const s = S(), rate = BK.rates().research || 0;
  const rows = Object.entries(BK.RESEARCH).map(([k, r]) => {
    const done = s.research.done.includes(k), act = s.research.active === k, reqs = BK.researchReq(k), lock = reqs.some((q) => !q.ok), pr = s.research.prog[k] || 0;
    return `<button class="mrow ${done ? 'done' : lock ? 'locked' : 'available'}" data-id="${k}"><span><b>${esc(r.n)}</b><br><small>${esc(r.d)}</small><br><small>${r.pts} puntos${lock ? ` · <span class="bad">requiere: ${esc(reqs.filter((q) => !q.ok).map((q) => q.t).join(' · '))}</span>` : ''}</small>
      ${pr && !done ? `<div class="pb"><i style="width:${(pr / r.pts) * 100}%"></i></div>` : ''}</span>${done ? '<i class="tag teal">Hecha</i>' : act ? '<i class="tag amber">En curso</i>' : lock ? '<i class="tag">Bloqueada</i>' : '<i class="tag sky">Investigar</i>'}</button>`;
  }).join('');
  return {
    title: 'Investigación', html: `<p class="lead">Puntos acumulados: <b data-live="rp"></b> · ${rate > 0 ? `+${fmt(rate)}/h` : '<span class="bad">nadie investiga: asigna personal al Centro de mando o a la Biblioteca</span>'}. La investigación abre instalaciones nuevas.</p><div class="mlist">${rows}</div>`,
    after(b) {
      BK.UI.live(() => { const e = $('[data-live="rp"]'); if (e) e.textContent = fmt(s.res.research); });
      $$('.mrow.available', b).forEach((x) => (x.onclick = () => { if (BK.researchStart(x.dataset.id).ok) BK.emit('research-started'); }));
      $$('.mrow.locked', b).forEach((x) => (x.onclick = () => toast('Requiere: ' + esc(BK.researchReq(x.dataset.id).filter((q) => !q.ok).map((q) => q.t).join(' · ')), 'bad')));
    }
  };
};

/* ================= recursos ================= */
const RES_L = { food: 'Alimentos', water: 'Agua', mat: 'Materiales', med: 'Medicamentos', ammo: 'Munición', research: 'Investigación' };
SHEETS.resources = () => {
  const s = S(), r = BK.rates(), pw = s._power || { prod: 0, need: 0 };
  const tiles = [['power', 'Electricidad', `${fmt(pw.prod)} kW`, `demanda ${fmt(pw.need)}`, pw.need > pw.prod], ...Object.keys(RES_L).map((k) => [k, RES_L[k], fmt(s.res[k] || 0), `${(r[k] || 0) >= 0 ? '+' : ''}${fmt(r[k] || 0)}/h`, (r[k] || 0) < 0])];
  const items = Object.entries(s.items).filter(([, q]) => q > 0);
  return {
    title: 'Recursos',
    html: `<p class="lead">Capacidad de almacén: <b>${BK.cap()}</b> por recurso básico. Toca un recurso para ver de dónde sale y en qué se gasta.</p>
      <div class="tiles">${tiles.map(([k, l, v, sub, bad]) => `<button class="tile c-${k}" data-k="${k}">${BK.icon(k === 'research' ? 'flask' : k, 'currentColor')}<span>${l}</span><b>${v}</b><small class="${bad ? 'bad' : ''}">${sub}</small></button>`).join('')}</div>
      <h3>Objetos</h3>${items.length ? `<div class="chips">${items.map(([id, q]) => `<span>${esc(BK.ITEMS[id].n)} ×${q}</span>`).join('')}</div>` : '<p class="empty">Ninguno. Se consiguen en expediciones.</p>'}`,
    after(b) { $$('.tile', b).forEach((x) => (x.onclick = () => { BK.emit('res-open'); openSheet('res', x.dataset.k); })); }
  };
};
SHEETS.res = (k) => {
  const s = S(), r = BK.rates(), cap = BK.cap();
  if (k === 'people') return SHEETS.people();
  if (k === 'power') {
    const pw = s._power || { prod: 0, need: 0 };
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
  return {
    title: RES_L[k],
    html: `<p class="lead">Reserva <b>${fmt(s.res[k] || 0)}</b>${['food', 'water', 'mat'].includes(k) ? ` de ${cap} (amplía con almacenes)` : ''} · balance <b>${(r[k] || 0) >= 0 ? '+' : ''}${fmt(r[k] || 0)}/h</b> de juego.</p>
      ${(r[k] || 0) < 0 ? `<p class="bad">A este ritmo se agota en ${hrs(((s.res[k] || 0) / -(r[k] || 1)) * 60)}.</p>` : ''}
      <h3>Origen y gasto</h3><dl class="kv">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${b}</dd>`).join('') || '<dd>Ninguna instalación lo produce todavía.</dd>'}</dl>
      <p class="hint">${{ food: 'Cocina (con agua), Invernadero y expediciones.', water: 'Pozo, Purificación de agua.', mat: 'Taller mecánico y expediciones. Se gastan en obras y excavaciones.', med: 'Laboratorio y expediciones. La enfermería los consume al curar.', ammo: 'Armería y expediciones. Se gasta al defender el refugio.', research: 'Centro de mando, Biblioteca, Laboratorio, Centro de investigación.' }[k]}</p>
      <button class="btn wide" id="allRes">Todos los recursos</button>`,
    after(b) { $('#allRes', b).onclick = () => openSheet('resources'); }
  };
};

/* ================= refugio: indicadores (no son progreso narrativo) ================= */
SHEETS.shelter = () => {
  const s = S(), w = ST().world, pw = s._power || { prod: 0, need: 0 };
  const ok = s.rooms.filter((r) => r.state === 'ok' && !CAT[r.type].connector && r.type !== 'entrada');
  const dug = s.cells.flat().filter((c) => c === 'dug').length;
  const ppl = s.people.filter((p) => !p.away);
  const avg = (k) => (ppl.length ? ppl.reduce((a, p) => a + p.needs[k], 0) / ppl.length : 0);
  const guards = s.people.filter((p) => !p.away && p.room && ['defensa', 'armeria'].includes(BK.room(p.room).type)).length;
  const ind = (l, v, max, txt, warn) => `<div class="ind ${warn ? 'warn' : ''}"><span>${l}</span><div><i style="width:${Math.min(100, (v / max) * 100)}%"></i></div><b>${txt}</b></div>`;
  return {
    title: 'Refugio',
    html: `<p class="lead">Nivel e indicadores de desarrollo del refugio. El nivel abre nuevas instalaciones; <b>la historia avanza en la Campaña</b>.</p>
      <div class="inds">
        ${ind('Población', BK.pop(), Math.max(BK.totalBeds(), BK.pop(), 1), `${BK.pop()} / ${BK.totalBeds()} camas`, BK.pop() > BK.totalBeds())}
        ${ind('Aire respirable', BK.air(), Math.max(BK.air(), BK.pop(), 1), `para ${Math.round(BK.air())}`, BK.pop() > BK.air())}
        ${ind('Infraestructura', ok.length, 20, `${ok.length} instalaciones · ${dug} celdas excavadas`)}
        ${ind('Energía', pw.prod, Math.max(pw.prod, pw.need, 1), `${fmt(pw.prod)} / ${fmt(pw.need)} kW`, pw.need > pw.prod)}
        ${ind('Moral media', avg('moral'), 100, Math.round(avg('moral')), avg('moral') < 35)}
        ${ind('Salud media', avg('salud'), 100, Math.round(avg('salud')), avg('salud') < 45)}
        ${ind('Amenaza exterior', w.threat, 10, fmt(w.threat), w.threat > 4)}
        ${ind('Ruido del refugio', BK.noise(), 8, `${BK.noiseText()} · atrae infectados`, BK.noise() >= 4)}
        ${ind('Infectados', s.people.filter((p) => p.inf && p.inf.known).length, Math.max(1, BK.pop()), `${s.people.filter((p) => p.inf && p.inf.known).length} con infección${(s.walkers || []).length ? ` · ${(s.walkers || []).length} suelto${(s.walkers || []).length > 1 ? 's' : ''} dentro` : ''}`, s.people.some((p) => p.inf && p.inf.known) || (s.walkers || []).length > 0)}
        ${ind('Guardias', guards, 4, `${guards} en Armería o Defensa`, !guards && BK.day() >= BK.THREAT.firstDay)}
      </div>
      <div class="acts"><button class="act" id="shLvl"><b>Nivel del refugio: ${['', 'I', 'II', 'III', 'IV'][s.level || 1]} · ${esc(BK.SHELTER[s.level || 1].n)}</b><span>${(() => { const i = BK.shelterInfo(); return i.max ? 'Nivel máximo' : i.busy ? 'Consolidación en curso' : i.reqOk ? 'Listo para subir de nivel' : 'Siguiente: ' + esc(i.def.n) + ' · ' + i.reqs.filter((r) => r.ok).length + '/' + i.reqs.length + ' hitos'; })()}</span></button><button class="act" id="shJobs"><b>Obras en curso (${s.jobs.length}/${BK.PARALLEL(s)})</b><span>Cuadrillas de obra simultáneas</span></button></div>
      <h3>Registro del refugio</h3><div class="evs">${s.log.slice(0, 40).map((e) => `<div class="ev ${e.c}"><span class="h">${BK.fmtTime(e.t)}</span><div>${e.msg}</div></div>`).join('')}</div>`,
    after(b) { $('#shJobs', b).onclick = () => openSheet('jobs'); $('#shLvl', b).onclick = () => openSheet('level'); }
  };
};

BK.on('load', () => { trackKey = ''; arrLive = null; setTimeout(() => { renderTrack(true); if (BK.arrival()) toast('Hay alguien esperando en la puerta norte.', 'arrive', 'bell'); }, 50); });
}
/* refugio vacío: fin de la partida */
{
  const BK = window.BK, { openModal, closeModal, queueModal } = BK.UI;
  let shown = false;
  const check = () => setTimeout(() => {
    if (shown || !BK.S || BK.S.people.length) return;
    shown = true;
    queueModal(() => {
      openModal(`<div class="wh"><h2>El refugio ha caído</h2><span class="sub">Día ${BK.day()}</span></div><div class="wb pad story death"><p class="lead">No queda nadie con vida en el búnker. La crónica y las decisiones se conservan en esta partida, pero la historia termina aquí.</p><div class="row"><button class="btn" id="goStay">Ver la crónica</button><button class="btn pri" id="goNew">Nueva partida</button></div></div>`, 'small', { sticky: true });
      document.getElementById('goStay').onclick = () => { closeModal(); BK.UI.openSheet('campaign', 'chron'); };
      document.getElementById('goNew').onclick = () => { closeModal(); BK.wipe(); BK.newGame(); };
    });
  }, 200);
  BK.on('death', check); BK.on('left', check); BK.on('load', () => { shown = false; });
}
