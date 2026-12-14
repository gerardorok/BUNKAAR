/* BUNKAAR · Interfaz del árbol tecnológico, la fabricación y la dificultad (v0.10) */
(function () {
'use strict';
const { $, $$, esc, fmt, toast, openModal, closeModal, ask, SHEETS } = BK.UI;
const S = () => BK.S;
const R = () => BK.RESEARCH;
let branch = null, pausedForDiff = false;
/* si la ventana inicial se cierra sin elegir, el tiempo vuelve a correr (dificultad Normal) */
BK.UI.hud(() => { if (pausedForDiff && $('#modal').hidden) { pausedForDiff = false; if (S().diff) delete S().diff.fresh; BK.setSpeed(1); } });

/* ======================= investigación ======================= */
function node(id) {
  const r = R()[id], s = S().research, st = BK.researchState(id), pts = BK.rPts(id), pr = s.prog[id] || 0;
  const fx = BK.fxList(r.fx);
  if (r.recipe) fx.push('Fabricar: ' + BK.RECIPES[r.recipe].d);
  const reqs = BK.researchReq(id).filter((q) => !q.ok && !q.excl);
  const tag = { done: '<i class="tag teal">Hecha</i>', active: '<i class="tag amber">En curso</i>', available: '<i class="tag sky">Investigar</i>', locked: '<i class="tag">Bloqueada</i>', closed: '<i class="tag red">Descartada</i>' }[st];
  return `<button class="tnode ${st}" data-id="${id}"><span class="tn-h"><b>${esc(r.n)}</b>${tag}</span>
    <small>${esc(r.d)}</small>
    ${fx.length ? `<span class="fx">${fx.map((t) => `<em>${esc(t)}</em>`).join('')}</span>` : ''}
    <small class="tn-f">${st === 'done' ? 'Completada' : `${pts} puntos${pr ? ` · ${Math.floor((pr / pts) * 100)} %` : ''}`}${st === 'locked' && reqs.length ? ` · <span class="bad">${esc(reqs.map((q) => q.t).join(' · '))}</span>` : ''}${st === 'closed' ? ' · <span class="bad">se eligió la otra especialización</span>' : ''}</small>
    ${pr && st !== 'done' ? `<span class="pb"><i style="width:${Math.min(100, (pr / pts) * 100)}%"></i></span>` : ''}</button>`;
}
function branchHTML(br) {
  const ids = Object.keys(R()).filter((k) => R()[k].br === br);
  let html = '';
  for (let t = 1; t <= 4; t++) {
    const tier = ids.filter((k) => R()[k].t === t); if (!tier.length) continue;
    const fork = tier.filter((k) => R()[k].excl), rest = tier.filter((k) => !R()[k].excl);
    html += `<div class="ttier"><span class="tt">${['', 'Básico', 'Avanzado', 'Especialización', 'Culminación'][t]}</span>`;
    if (rest.length) html += `<div class="tgrid">${rest.map(node).join('')}</div>`;
    if (fork.length) html += `<div class="tfork">${fork.map(node).join('<span class="tor">o</span>')}</div><p class="hint">Solo se puede completar una de las dos: la otra queda descartada para siempre. Mientras no se termine, se puede pausar y cambiar.</p>`;
    html += '</div>';
  }
  return html;
}
function modsHTML() {
  const m = BK.allMods(), list = Object.entries(m).filter(([k, v]) => v && BK.FX_TXT[k]).map(([k, v]) => BK.fxText(k, v));
  return list.length ? `<div class="chips">${list.map((t) => `<span class="rw">${esc(t)}</span>`).join('')}</div>` : '<p class="empty">Todavía no hay mejoras activas.</p>';
}
function craftHTML() {
  const s = S(), c = s.tech && s.tech.craft;
  const lockTxt = (id, rc) => rc.research ? `Requiere investigar «${R()[rc.research].n}»` : `Requiere investigar «${R()[Object.keys(R()).find((k) => R()[k].recipe === id)].n}»`;
  const rows = Object.entries(BK.RECIPES).map(([id, rc]) => {
    if (!BK.recipeUnlocked(id)) return `<div class="mrow locked"><span><b>${esc(rc.n)}</b><br><small>${esc(rc.d)} · <span class="bad">${esc(lockTxt(id, rc))}</span></small></span></div>`;
    const why = BK.recipeStatus(id), running = c && c.id === id;
    return `<div class="mrow"><span><b>${esc(rc.n)}</b><br><small>${esc(rc.d)} · ${rc.hours} h · en ${esc(BK.CATALOG[rc.room].n)}</small>${running ? `<div class="pb"><i style="width:${Math.min(100, ((s.time - c.t0) / (c.end - c.t0)) * 100)}%"></i></div>` : ''}</span>
      ${running ? '<i class="tag amber">En marcha</i>' : `<button class="btn sm" data-craft="${id}" ${why ? 'disabled' : ''} title="${esc(why || '')}">${why ? esc(why) : 'Fabricar'}</button>`}</div>`;
  }).join('');
  return rows;
}
SHEETS.research = () => {
  const s = S(), rate = BK.rates().research || 0, act = s.research.active;
  if (!branch) branch = act ? R()[act].br : 'med';
  const spec = Object.values(BK.BRANCHES).length;
  const chosen = Object.keys(R()).filter((k) => R()[k].excl && s.research.done.includes(k));
  const tabs = Object.entries(BK.BRANCHES).map(([k, b]) => {
    const ids = Object.keys(R()).filter((x) => R()[x].br === k), done = ids.filter((x) => s.research.done.includes(x)).length;
    const can = ids.some((x) => BK.researchState(x) === 'available');
    return `<button class="ttab ${k === branch ? 'on' : ''} ${can ? 'dot' : ''}" data-br="${k}" style="--bc:${b.c}">${BK.icon(b.icon, 'currentColor')}<span>${esc(b.n)}</span><i>${done}/${ids.length}</i></button>`;
  }).join('');
  const total = Object.keys(R()).length;
  return {
    title: 'Investigación',
    html: `<p class="lead">Puntos acumulados: <b data-live="rp"></b> · ${rate > 0 ? `+${fmt(rate)}/h` : '<span class="bad">nadie investiga: asigna personal al Centro de mando, la Biblioteca o el Centro de investigación</span>'} · ${s.research.done.length}/${total} completadas · dificultad ${esc(BK.diffName())}.</p>
      ${act ? `<div class="mrow tact"><span><b>En curso: ${esc(R()[act].n)}</b><br><small>${esc(BK.BRANCHES[R()[act].br].n)}</small><div class="pb"><i data-live="rpb" style="width:${((s.research.prog[act] || 0) / BK.rPts(act)) * 100}%"></i></div></span><button class="btn sm" id="rStop">Pausar</button></div>` : '<p class="hint">Elige una investigación disponible. Los puntos se gastan en ella a medida que se producen.</p>'}
      <div class="ttabs">${tabs}</div>
      <div class="tbranch">${branchHTML(branch)}</div>
      <h3>Especializaciones elegidas (${chosen.length}/${spec})</h3>${chosen.length ? `<div class="chips">${chosen.map((k) => `<span>${esc(BK.BRANCHES[R()[k].br].n)}: ${esc(R()[k].n)}</span>`).join('')}</div>` : '<p class="empty">Ninguna todavía. Cada rama tiene una bifurcación: lo que elijas define al refugio.</p>'}
      <h3>Mejoras activas</h3>${modsHTML()}
      <h3>Fabricación</h3><p class="hint">Una cosa a la vez, en su sala. El equipamiento se elige al preparar una expedición. Inventario de equipamiento: ${Object.keys(BK.GEAR || {}).map((g) => `${esc(BK.GEAR[g].n)} ×${BK.gearCount(g)}`).join(' · ')}.</p><div class="mlist">${craftHTML()}</div>`,
    after(b) {
      BK.UI.live(() => { const e = $('[data-live="rp"]'); if (e) e.textContent = fmt(S().res.research); const a = S().research.active, pb = $('[data-live="rpb"]'); if (a && pb) pb.style.width = Math.min(100, ((S().research.prog[a] || 0) / BK.rPts(a)) * 100) + '%'; });
      $$('.ttab', b).forEach((x) => (x.onclick = () => { branch = x.dataset.br; BK.UI.renderSheet(true); }));
      $$('.tnode', b).forEach((x) => (x.onclick = () => {
        const id = x.dataset.id, st = BK.researchState(id);
        if (st === 'available') { const r = BK.researchStart(id); if (r.ok) { BK.emit('research-started'); BK.UI.renderSheet(true); } return; }
        if (st === 'locked') toast('Requiere: ' + esc(BK.researchReq(id).filter((q) => !q.ok).map((q) => q.t).join(' · ')), 'bad');
        if (st === 'closed') toast('Descartada: el refugio ya eligió la otra especialización de esta rama.', 'bad');
        if (st === 'done') toast(esc(R()[id].n) + ': completada.');
        if (st === 'active') toast('Ya se está investigando.');
      }));
      const stop = $('#rStop', b); if (stop) stop.onclick = () => { BK.researchStop(); BK.UI.renderSheet(true); };
      $$('[data-craft]', b).forEach((x) => (x.onclick = () => { if (BK.craft(x.dataset.craft).ok) BK.UI.renderSheet(true); }));
    }
  };
};

/* ======================= dificultad ======================= */
function openDifficulty(atStart) {
  const s = S(), cur = s.diff || { p: 'normal', l: {} };
  let preset = cur.p || 'normal';
  const lv = { ...Object.fromEntries(Object.keys(BK.DIFF_PARAMS).map((k) => [k, cur.l && cur.l[k] != null ? cur.l[k] : 1])) };
  const prevSpeed = s.speed;
  if (atStart) { BK.setSpeed(0); pausedForDiff = true; }
  const val = (k, i) => { const p = BK.DIFF_PARAMS[k], v = p.v[i]; return p.days ? `${v} días` : k === 'exp' ? (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)} %` : '±0') : `×${String(v).replace('.', ',')}`; };
  const draw = () => {
    const presets = Object.entries(BK.DIFF_PRESETS).map(([k, p]) => `<button class="dpre ${preset === k ? 'on' : ''}" data-p="${k}"><b>${esc(p.n)}</b><small>${esc(p.d)}</small></button>`).join('')
      + `<button class="dpre ${preset === 'custom' ? 'on' : ''}" data-p="custom"><b>Personalizada</b><small>Elige cada aspecto por separado.</small></button>`;
    const rows = Object.entries(BK.DIFF_PARAMS).map(([k, p]) => {
      const off = k === 'res' && !atStart;
      return `<div class="drow ${off ? 'off' : ''}"><span><b>${esc(p.n)}</b><br><small>${esc(off ? 'Solo se elige al empezar la partida.' : p.d)}</small></span><div class="seg">${BK.DIFF_LEVELS.map((n, i) => `<button data-k="${k}" data-i="${i}" class="${lv[k] === i ? 'on' : ''}" ${off ? 'disabled' : ''} title="${esc(n)}">${val(k, i)}</button>`).join('')}</div></div>`;
    }).join('');
    openModal(`<div class="wh">${BK.icon('flag', 'currentColor')}<h2>${atStart ? '¿Cómo quieres sobrevivir?' : 'Dificultad'}</h2><span class="sub">${atStart ? 'Se puede cambiar después desde el menú ☰' : 'Actual: ' + esc(BK.diffName())}</span>${atStart ? '' : '<button class="x" aria-label="Cerrar">×</button>'}</div>
      <div class="wb pad diff"><div class="dpres">${presets}</div>
      <div class="row dact"><button class="btn pri" id="diffOk">${atStart ? 'Empezar' : 'Aplicar'}</button><span class="hint">La muerte de un personaje es permanente en todas las dificultades.</span></div>
      <details class="fold" ${preset === 'custom' ? 'open' : ''}><summary>Detalle por aspecto (de Accesible a Extrema)</summary><div class="drows">${rows}</div></details></div>`, 'diffw', { sticky: atStart });
    const w = $('#win');
    $$('.dpre', w).forEach((x) => (x.onclick = () => { preset = x.dataset.p; if (preset !== 'custom') for (const k of Object.keys(lv)) if (atStart || k !== 'res') lv[k] = BK.DIFF_PRESETS[preset].lv; draw(); }));
    $$('.drow .seg button', w).forEach((x) => (x.onclick = () => { lv[x.dataset.k] = +x.dataset.i; preset = 'custom'; draw(); }));
    $('#diffOk', w).onclick = () => {
      BK.setDifficulty(preset, lv, atStart);
      closeModal(); if (atStart) { pausedForDiff = false; BK.setSpeed(prevSpeed || 1); }
      toast(`Dificultad: ${BK.diffName()}`);
    };
  };
  draw();
}
BK.UI.openDifficulty = openDifficulty;
/* partida nueva: elegir la dificultad antes de empezar */
// partida recién empezada (también al recargar antes de elegir): elegir la dificultad
BK.on('load', () => { const d = S().diff; if (d && d.fresh && !$('.diffw')) setTimeout(() => { if (S().diff && S().diff.fresh && !$('.diffw')) BK.UI.queueModal(() => { if (S().diff && S().diff.fresh) openDifficulty(true); }); }, 80); });

/* menú: acceso a la dificultad */
const menu = SHEETS.menu;
SHEETS.menu = (...a) => {
  const o = menu(...a);
  o.html = o.html.replace('<button class="act danger" data-a="new">', `<button class="act" data-a="diff"><b>Dificultad: ${esc(BK.diffName())}</b><span>Cambiarla queda anotado en la crónica.</span></button><button class="act danger" data-a="new">`);
  const after = o.after;
  o.after = (b) => { if (after) after(b); const d = $('[data-a="diff"]', b); if (d) d.onclick = () => { BK.UI.closeSheet(); openDifficulty(false); }; };
  return o;
};
})();
