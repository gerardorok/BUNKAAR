/* BUNKAAR · Personalización estética del refugio (v0.11)
   Cada sala admite hasta dos acabados o decoraciones. Se ven en la sala (se pintan sobre su carcasa),
   cuestan recursos y mejoran un poco la moral de quien trabaja o duerme allí (máx. +5 por persona),
   más un pequeño efecto general cuando el refugio entero se siente más «casa» (máx. +3).
   Estado: room.decor = ['pintura', 'plantas', …]. Quitar una decoración no devuelve lo gastado. */
(function () {
'use strict';
const S = () => BK.S;
BK.DECOR = {
  pintura: { n: 'Pintura cálida', d: 'Paredes pintadas de ocre: menos gris, menos búnker.', cost: { mat: 12 }, moral: 1.5 },
  fotos: { n: 'Fotos y dibujos', d: 'Fotografías de antes y dibujos pegados con cinta en la pared.', cost: { mat: 4 }, moral: 2 },
  plantas: { n: 'Plantas en macetas', d: 'Esquejes en latas y cubos. Necesitan un poco de agua.', cost: { mat: 6, water: 6 }, moral: 2 },
  luces: { n: 'Guirnalda de luces', d: 'Una tira de bombillas pequeñas a lo largo del techo.', cost: { mat: 8, items: { componentes: 1 } }, moral: 2.5 },
  telas: { n: 'Alfombras y cortinas', d: 'Telas recuperadas en el suelo y en los rincones: amortiguan el eco.', cost: { mat: 10 }, moral: 1.5 }
};
BK.DECOR_MAX = 2;
const have = (cost) => Object.entries(cost).every(([k, v]) => k === 'items' ? Object.entries(v).every(([i, q]) => (S().items[i] || 0) >= q) : (S().res[k] || 0) >= v);
const pay = (cost) => { for (const [k, v] of Object.entries(cost)) { if (k === 'items') for (const [i, q] of Object.entries(v)) S().items[i] -= q; else S().res[k] -= v; } };
const costTxt = (cost) => Object.entries(cost).map(([k, v]) => k === 'items' ? Object.entries(v).map(([i, q]) => `${q} ${BK.ITEMS[i].n.toLowerCase()}`).join(', ') : `${v} ${({ mat: 'materiales', water: 'agua', food: 'raciones' })[k] || k}`).join(' · ');
BK.decorCheck = (r, k) => {
  const d = BK.DECOR[k]; if (!d || !r) return 'No existe';
  const cur = r.decor || [];
  if (cur.includes(k)) return null;
  if (r.state !== 'ok') return 'Obra en curso';
  const cat = BK.CATALOG[r.type]; if (cat.connector) return 'Las escaleras no se decoran';
  if (cur.length >= BK.DECOR_MAX) return `Máximo ${BK.DECOR_MAX} por sala: quita otra primero`;
  if (!have(d.cost)) return 'Recursos insuficientes';
  return null;
};
BK.decorate = (id, k) => {
  const r = BK.room(id), why = BK.decorCheck(r, k); if (why) return BK.fail(why);
  r.decor = r.decor || [];
  if (r.decor.includes(k)) { r.decor = r.decor.filter((x) => x !== k); BK.log('system', `Retiras «${BK.DECOR[k].n}» de ${BK.CATALOG[r.type].n}.`); }
  else { pay(BK.DECOR[k].cost); r.decor.push(k); BK.log('good', `${BK.CATALOG[r.type].n}: ${BK.DECOR[k].n.toLowerCase()}. La sala se siente un poco más vuestra.`); }
  BK.changed(); return { ok: true };
};
const roomMoral = (r) => (r && r.decor ? r.decor.reduce((a, k) => a + (BK.DECOR[k] ? BK.DECOR[k].moral : 0), 0) : 0);
/* moral: salas propias (trabajo y cama) + efecto general pequeño */
BK.decorMoral = (p) => {
  const s = S(), own = new Set([p.room, p.bed].filter(Boolean)); let v = 0;
  for (const id of own) v += roomMoral(BK.room(id));
  const all = s.rooms.reduce((a, r) => a + roomMoral(r), 0);
  return Math.min(5, v) + Math.min(3, all / 6);
};

/* ---------- dibujo (se llama al precalcular la carcasa de la sala) ---------- */
BK.bakeDecor = (g, rm, w, h, fy) => {
  const dec = rm.decor || []; if (!dec.length) return;
  const zy = h * 0.62, F = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); };
  let seed = rm.id * 131 + 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  if (dec.includes('pintura')) { F(7, 11, w - 14, zy - 11, 'rgba(214,150,76,.34)'); F(7, zy - 4, w - 14, 3, 'rgba(160,96,50,.45)'); }
  if (dec.includes('fotos')) {
    const n = Math.max(3, Math.floor(w / 45));
    for (let i = 0; i < n; i++) {
      const x = 18 + (i / n) * (w - 40) + r() * 8, y = 18 + r() * 16, a = (r() - 0.5) * 0.25, pw = 9 + r() * 5, ph = 11 + r() * 4;
      g.save(); g.translate(x, y); g.rotate(a); F(-1, -1, pw + 2, ph + 2, '#e8e0cc'); F(0, 0, pw, ph * 0.75, ['#7a8aa0', '#a07a5a', '#6a8a5a', '#c0a070', '#8a6a8a'][i % 5]);
      F(pw / 2 - 3, -3, 6, 3, 'rgba(220,210,150,.8)'); g.restore();
    }
  }
  if (dec.includes('luces')) {
    const y0 = 30; g.strokeStyle = 'rgba(30,26,20,.9)'; g.lineWidth = 0.8; g.beginPath();
    for (let x = 10; x <= w - 10; x += 2) { const t = ((x - 10) % 60) / 60; g.lineTo(x, y0 + Math.sin(t * Math.PI) * 7); } g.stroke();
    const cols = ['#ffd36a', '#ff9a5a', '#9ae6c8', '#ffe9a8'];
    for (let x = 16, i = 0; x < w - 10; x += 10, i++) { const t = ((x - 10) % 60) / 60, y = y0 + Math.sin(t * Math.PI) * 7 + 2;
      const gl = g.createRadialGradient(x, y, 0, x, y, 7); gl.addColorStop(0, cols[i % 4] + 'aa'); gl.addColorStop(1, cols[i % 4] + '00'); g.fillStyle = gl; g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = cols[i % 4]; g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill(); }
  }
  if (dec.includes('telas')) {
    F(w * 0.25, fy - 2, w * 0.5, 3, '#7a3a34'); F(w * 0.25 + 3, fy - 2, w * 0.5 - 6, 1, '#b0704a');
    for (const [x, dir] of [[9, 1], [w - 9, -1]]) { g.fillStyle = 'rgba(110,70,60,.85)'; g.beginPath(); g.moveTo(x, 11); g.lineTo(x + dir * 14, 11); g.quadraticCurveTo(x + dir * 6, zy * 0.6, x + dir * 10, fy - 6); g.lineTo(x, fy - 6); g.fill(); }
  }
  if (dec.includes('plantas')) {
    for (const x of [16, w - 26]) {
      F(x, fy - 12, 11, 12, '#8a5a3a'); F(x - 1, fy - 13, 13, 2, '#6a4430');
      g.fillStyle = '#5a8a3a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + 5.5 + (r() - 0.5) * 10, fy - 16 - r() * 12, 2.5, 5, (r() - 0.5) * 1.6, 0, 7); g.fill(); }
      g.fillStyle = '#7aaa4a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + 5.5 + (r() - 0.5) * 8, fy - 20 - r() * 8, 2, 4, (r() - 0.5) * 1.6, 0, 7); g.fill(); }
    }
  }
};

/* ---------- ficha de sala: sección «Decoración» ---------- */
const { SHEETS, esc, toast } = BK.UI;
const baseRoom = SHEETS.room;
SHEETS.room = function (id) {
  const o = baseRoom.call(this, id); const r = BK.room(id);
  if (!o || !r || BK.CATALOG[r.type].connector) return o;
  const cur = r.decor || [];
  o.html += `<details class="fold" data-f="room-deco" open><summary>Decoración (${cur.length}/${BK.DECOR_MAX})</summary><div class="acts deco">${Object.entries(BK.DECOR).map(([k, d]) => {
    const on = cur.includes(k), why = on ? null : BK.decorCheck(r, k);
    return `<button class="act ${on ? 'on' : ''}" data-deco="${k}" ${why ? `data-why="${esc(why)}"` : ''}><b>${on ? '✓ ' : ''}${esc(d.n)}</b><span>${on ? 'Puesta · toca para quitarla' : `${esc(costTxt(d.cost))}${why ? ' · ' + esc(why) : ''}`}</span><em>${esc(d.d)} Moral +${d.moral} para quien trabaja o duerme aquí.</em></button>`;
  }).join('')}</div></details>`;
  const after = o.after;
  o.after = (b) => {
    if (after) after(b);
    b.querySelectorAll('[data-deco]').forEach((x) => (x.onclick = () => {
      if (x.dataset.why) return toast(esc(x.dataset.why), 'bad');
      const res = BK.decorate(id, x.dataset.deco); if (res && res.ok) BK.UI.renderSheet(true);
    }));
  };
  return o;
};
})();
