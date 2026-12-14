/* BUNKAAR · Tecnología y dificultad (v0.10)
   · BK.mod(k): suma de los efectos (fx) de todo lo investigado. La simulación los consulta en
     producción, consumo, energía, obras, expediciones, asaltos, infección, comercio y vehículos.
   · Especializaciones: dentro de cada rama, dos investigaciones comparten «excl»; al completar una,
     la otra queda cerrada para siempre.
   · Fabricación: recetas que abren algunas investigaciones (una a la vez, en su sala).
   · Dificultad: BK.D(k) devuelve el valor del parámetro k según la configuración de la partida. */
(function () {
'use strict';
const S = () => BK.S;
const R = () => BK.RESEARCH;

/* ======================= efectos ======================= */
let cacheN = -1, cacheS = null, cache = {};
BK.mod = (k) => {
  const s = S(); if (!s || !s.research) return 0;
  const done = s.research.done;
  if (done.length !== cacheN || s !== cacheS) {
    cache = {}; cacheN = done.length; cacheS = s;
    for (const id of done) { const fx = R()[id] && R()[id].fx; if (fx) for (const [x, v] of Object.entries(fx)) cache[x] = (cache[x] || 0) + v; }
  }
  return cache[k] || 0;
};
BK.allMods = () => { BK.mod('_'); return { ...cache }; };

/* texto legible de un efecto */
BK.fxText = (k, v) => {
  const t = BK.FX_TXT[k]; if (!t) return k;
  const [n, kind, neg] = t;
  if (kind === 2) return n;
  if (kind === 1) return `${n} ${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)} %`;
  if (kind === -1) return `${n} ${v >= 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)} %`;
  const num = Math.round(Math.abs(v) * 10) / 10;
  return `${neg ? '+' : v >= 0 ? '+' : '−'}${String(num).replace('.', ',')} ${n}`;
};
BK.fxList = (fx) => Object.entries(fx || {}).map(([k, v]) => BK.fxText(k, v));

/* ======================= investigación ======================= */
BK.rPts = (id) => Math.round(R()[id].pts * BK.D('research'));
BK.exclTaken = (id) => {
  const r = R()[id]; if (!r || !r.excl) return null;
  const s = S().research;
  return Object.keys(R()).find((k) => k !== id && R()[k].excl === r.excl && (s.done.includes(k) || s.active === k)) || null;
};
const baseReq = BK.researchReq;
BK.researchReq = (id) => {
  const out = baseReq(id);
  const other = BK.exclTaken(id);
  if (other) out.push({ ok: false, t: `Especialización ya elegida: ${R()[other].n}`, excl: true });
  return out;
};
BK.researchState = (id) => {
  const s = S().research;
  if (s.done.includes(id)) return 'done';
  if (s.active === id) return 'active';
  const other = BK.exclTaken(id);
  if (other && s.done.includes(other)) return 'closed';
  return BK.researchReq(id).every((q) => q.ok) ? 'available' : 'locked';
};
BK.researchStop = () => { const s = S().research; if (!s.active) return; BK.log('system', `Investigación en pausa: <b>${R()[s.active].n}</b> (el progreso se conserva).`); s.active = null; BK.changed(); };
/* al completar una especialización se avisa de lo que se cierra */
BK.on('research-done', (id) => {
  const r = R()[id]; if (!r || !r.excl) return;
  const other = Object.keys(R()).find((k) => k !== id && R()[k].excl === r.excl);
  if (other) { BK.log('system', `Especialización de ${BK.BRANCHES[r.br].n}: <b>${r.n}</b>. Queda descartada «${R()[other].n}».`); BK.chron && BK.chron('story', `El refugio se especializa en ${BK.BRANCHES[r.br].n.toLowerCase()}: ${r.n}.`); }
});

/* ======================= fabricación ======================= */
const okRoom = (t) => S().rooms.some((r) => r.type === t && r.state === 'ok');
BK.recipeUnlocked = (rid) => { const rc = BK.RECIPES[rid]; return !!rc && (rc.always || (rc.research && S().research.done.includes(rc.research)) || Object.keys(R()).some((k) => R()[k].recipe === rid && S().research.done.includes(k))); };
const haveCost = (cost) => Object.entries(cost).every(([k, v]) => k === 'items' ? Object.entries(v).every(([i, q]) => (S().items[i] || 0) >= q) : (S().res[k] || 0) >= v);
BK.recipeStatus = (rid) => {
  const rc = BK.RECIPES[rid], s = S();
  if (!BK.recipeUnlocked(rid)) return 'Sin investigar';
  if (!okRoom(rc.room)) return `Necesita ${BK.CATALOG[rc.room].n} en funcionamiento`;
  if (s.tech && s.tech.craft) return 'Ya hay una fabricación en marcha';
  if (!haveCost(rc.cost)) return 'Recursos insuficientes';
  return null;
};
BK.craft = (rid) => {
  const why = BK.recipeStatus(rid); if (why) return BK.fail(why);
  const rc = BK.RECIPES[rid], s = S();
  for (const [k, v] of Object.entries(rc.cost)) { if (k === 'items') for (const [i, q] of Object.entries(v)) s.items[i] -= q; else s.res[k] -= v; }
  s.tech.craft = { id: rid, t0: s.time, end: s.time + rc.hours * 60 };
  BK.log('build', `Fabricación iniciada: <b>${rc.n}</b> (${rc.hours} h).`);
  BK.changed(); return { ok: true };
};
function craftTick() {
  const s = S(), c = s.tech && s.tech.craft; if (!c || s.time < c.end) return;
  const rc = BK.RECIPES[c.id]; s.tech.craft = null;
  if (!okRoom(rc.room)) { BK.log('conflict', `La fabricación «${rc.n}» se perdió: la sala dejó de funcionar.`); BK.changed(); return; }
  const got = [];
  for (const [k, v] of Object.entries(rc.out)) {
    if (k === 'items') for (const [it, q] of Object.entries(v)) { s.items[it] = (s.items[it] || 0) + q; got.push(`${BK.ITEMS[it].n} ×${q}`); }
    else { s.res[k] = (s.res[k] || 0) + v; got.push(`${v} ${({ ammo: 'de munición', mat: 'materiales', med: 'medicamentos' })[k] || k}`); }
  }
  s.tech.made = (s.tech.made || 0) + 1;
  BK.log('good', `Fabricación terminada: ${got.join(', ')}.`);
  BK.changed();
}

/* ======================= dificultad ======================= */
const P = () => BK.DIFF_PARAMS;
BK.D = (k) => {
  const s = S(), d = s && s.diff, lv = d && d.l && d.l[k] != null ? d.l[k] : 1;
  return P()[k].v[lv];
};
BK.diffName = () => { const d = S().diff; return d && d.p === 'custom' ? 'Personalizada' : BK.DIFF_PRESETS[(d && d.p) || 'normal'].n; };
const levelsOf = (preset) => Object.fromEntries(Object.keys(P()).map((k) => [k, BK.DIFF_PRESETS[preset].lv]));
/* fija la dificultad. atStart: también recalcula los recursos iniciales */
BK.setDifficulty = (preset, levels, atStart) => {
  const s = S(), was = s.diff ? BK.diffName() : null;
  s.diff = { p: preset, l: preset === 'custom' ? { ...levels } : levelsOf(preset), t: s.time };
  if (atStart) {
    for (const [k, v] of Object.entries(BK.START.res)) s.res[k] = Math.round(v * BK.D('res'));
    s.diff.start = true;
  }
  if (was && was !== BK.diffName()) { BK.log('system', `Dificultad cambiada: ${was} → ${BK.diffName()}.`); BK.chron && BK.chron('story', `Dificultad cambiada a ${BK.diffName()} el día ${BK.day()}.`); }
  BK.emit('difficulty', s.diff); BK.changed(); BK.save();
};

/* ======================= arranque y tiempo ======================= */
function init() {
  const s = S();
  s.tech = s.tech || { craft: null, made: 0 };
  if (!s.diff) s.diff = { p: 'normal', l: levelsOf('normal'), t: s.time, old: true };
  cacheN = -1;
}
BK.on('new-game', () => { init(); S().diff.fresh = true; delete S().diff.old; });
BK.on('load', init);
let acc = 0;
BK.on('step', (dt) => { acc += dt; if (acc < 5) return; acc = 0; craftTick(); });
})();
