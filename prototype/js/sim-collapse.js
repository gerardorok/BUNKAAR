/* BUNKAAR · Reglas del colapso progresivo por regiones y del clima tropical (v0.11). Datos en content/colapso.js.
   Estado: S.story.world.order = { región: { st: 0|1|2, p: 0-100 } }. */
(function () {
'use strict';
const S = () => BK.S, W = () => S().story.world, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const O = () => (W().order || (W().order = {}));
const regOf = (m) => {
  if (!m) return null;
  if (m.zone && String(m.zone).startsWith('reg_')) return m.zone.slice(4);
  const L = BK.LOCATIONS[m.loc || m.place]; return L ? L.region : null;
};
BK.orderOf = (id) => { const o = O()[id]; return o ? o.st : (BK.COLLAPSE_START === 'tardio' ? 2 : (BK.REGION_ORDER[id] || {}).start || 0); };
BK.orderInfo = (id) => { const st = BK.orderOf(id), o = O()[id] || { p: 0 }; return Object.assign({ st, p: Math.round(o.p || 0) }, BK.ORDER_STAGES[st]); };
function init() {
  if (!S() || !S().story || !W()) return;
  for (const id of Object.keys(BK.REGIONS)) if (!O()[id]) O()[id] = { st: BK.COLLAPSE_START === 'tardio' ? 2 : (BK.REGION_ORDER[id] || {}).start || 0, p: 0 };
}
BK.on('new-game', init);
BK.on('load', () => { if (S() && S().story && W() && !W().order) { // partidas anteriores a la v0.11: el mundo ya había caído
  W().order = {}; for (const id of Object.keys(BK.REGIONS)) W().order[id] = { st: 2, p: 0 }; } init(); });
BK.on('new-day', () => {
  init();
  for (const [id, o] of Object.entries(O())) {
    if (o.st >= 2) { const rp = W().regions && W().regions[id]; if (rp) rp.press = clamp(rp.press + BK.ORDER_STAGES[2].press, 0, 100); continue; }
    const rt = (BK.REGION_ORDER[id] || { rate: 10 }).rate * (0.7 + Math.random() * 0.6);
    o.p += rt;
    if (o.p >= 100) {
      o.p = 0; o.st++;
      const r = BK.REGIONS[id];
      const txt = o.st === 1 ? `${r.n} entra en colapso: saqueos, incendios y columnas de gente huyendo.` : `${r.n} ha caído: ya no queda ninguna autoridad.`;
      BK.log('story', txt); BK.emit('region-order', { id, st: o.st, txt });
      if (BK.S.story.chronicle) BK.S.story.chronicle.unshift({ t: S().time, kind: 'world', text: txt });
    }
  }
});
/* efectos en las expediciones: probabilidad, botín y (clima tropical) duración */
const baseOdds = BK.worldOdds;
BK.worldOdds = (m, team, sup, ap, opt = {}) => {
  const o = baseOdds(m, team, sup, ap, opt), r = regOf(m); if (!r) return o;
  const st = BK.ORDER_STAGES[BK.orderOf(r)];
  if (st.odds) { o.mod += st.odds; o.notes.push(`${BK.REGIONS[r].n}: ${st.n.toLowerCase()} (${st.odds} %). Patrullas y controles.`); }
  if (BK.REGIONS[r].climate === 'tropical') o.notes.push('Clima tropical: lluvia y barro alargan el viaje.');
  return o;
};
const baseRew = BK.expRew;
BK.expRew = (m, a) => {
  const rw = baseRew(m, a), r = regOf(m); if (!r) return rw;
  const f = BK.ORDER_STAGES[BK.orderOf(r)].loot; if (f === 1) return rw;
  const out = {}; for (const [k, v] of Object.entries(rw)) out[k] = k === 'items' ? v : Math.round(v * f); return out;
};
const baseHours = BK.expHours;
BK.expHours = (m, opt = {}) => { const h = baseHours(m, opt), r = regOf(m); return r && BK.REGIONS[r].climate === 'tropical' && !opt.sea ? Math.round(h * 1.25) : h; };
/* lluvias tropicales: tormentas frecuentes en la selva */
BK.on('new-day', () => { const rg = W().regions; if (!rg) return; for (const [id, R] of Object.entries(BK.REGIONS)) if (R.climate === 'tropical' && Math.random() < 0.45) { rg[id] = rg[id] || { press: 0, storm: 0 }; rg[id].storm = S().time + (0.4 + Math.random() * 0.8) * 1440; } });
})();
/* el estado de orden se ve en el mapa y en la ficha de la región */
(function () { const base = BK.regionState; BK.regionState = (id) => { const s = base(id); if (BK.ORDER_STAGES && BK.S && BK.S.story && BK.S.story.world) { const o = BK.orderInfo(id); s.order = o; s.txt += ' · ' + o.n.toLowerCase(); } return s; }; })();
