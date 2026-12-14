/* BUNKAAR · Aprendizaje por la práctica (v0.11)
   Las capacidades de cada persona (data.js) son su punto de partida, no un techo. Quien trabaja en una sala
   practica la capacidad de esa sala; quien sale de expedición practica exploración y combate; quien negocia
   fuera practica negociación. Con la práctica suficiente la capacidad sube un punto (máximo 10).
   Es lento a propósito: un punto cuesta días de trabajo, y cada punto más cuesta más que el anterior.
   Trabajar junto a alguien que sabe más acelera el aprendizaje (+50 %). Los niños aprenden un poco más rápido.
   Estado: S.learn = { idPersona: { capacidad: práctica acumulada (horas) } }.
   Las capacidades efectivas = base de data.js + puntos aprendidos (se reaplican al cargar). */
(function () {
'use strict';
const S = () => BK.S, P = (id) => BK.PEOPLE.find((x) => x.id === id);
const BASE = {}; for (const d of BK.PEOPLE) BASE[d.id] = Object.assign({}, d.skills);
const SKN = { combate: 'Combate', inteligencia: 'Inteligencia', liderazgo: 'Liderazgo', medicina: 'Medicina', ingenieria: 'Ingeniería', negociacion: 'Negociación', exploracion: 'Exploración', investigacion: 'Investigación' };

/* horas de práctica para pasar del nivel L al L+1 */
BK.LEARN_NEED = (L) => 28 * (L + 1);
const L0 = () => (S().learn || (S().learn = {}));

function apply() { // capacidades efectivas = base + aprendido
  const ln = L0();
  for (const d of BK.PEOPLE) {
    const b = BASE[d.id]; if (!b) continue;
    for (const k of Object.keys(b)) d.skills[k] = b[k];
    const me = ln[d.id]; if (!me) continue;
    for (const k of Object.keys(b)) { let lv = b[k], xp = (me[k] || 0); while (lv < 10 && xp >= BK.LEARN_NEED(lv)) { xp -= BK.LEARN_NEED(lv); lv++; } d.skills[k] = lv; }
  }
}
/* información para la ficha: puntos ganados y progreso hacia el siguiente */
BK.learnInfo = (id, k) => {
  const b = BASE[id] ? BASE[id][k] : 0, me = (L0()[id] || {}); let lv = b, xp = me[k] || 0;
  while (lv < 10 && xp >= BK.LEARN_NEED(lv)) { xp -= BK.LEARN_NEED(lv); lv++; }
  return { base: b, lv, gain: lv - b, prog: lv >= 10 ? 1 : xp / BK.LEARN_NEED(lv), xp: me[k] || 0 };
};
/* practicar: h horas de práctica de la capacidad k */
BK.practice = (id, k, h, why) => {
  if (!BASE[id] || !(k in BASE[id]) || h <= 0) return;
  const before = BK.learnInfo(id, k).lv; if (before >= 10) return;
  const ln = L0(); ln[id] = ln[id] || {}; ln[id][k] = (ln[id][k] || 0) + h * (BK.isChild && BK.isChild(id) ? 1.25 : 1);
  const after = BK.learnInfo(id, k).lv;
  if (after > before) {
    P(id).skills[k] = after;
    BK.log('good', `<b>${P(id).name}</b> mejora en ${SKN[k]} (${before} → ${after})${why ? ' ' + why : ' a fuerza de práctica'}.`);
    BK.emit('skill-up', { id, k, from: before, to: after });
  }
};

/* trabajo en las salas: cada hora en el puesto es una hora de práctica */
BK.on('step', (dtMin) => {
  const s = S(); if (!s || !s.rooms || !BK.atWork) return;
  const h = dtMin / 60;
  for (const r of s.rooms) {
    const d = BK.CATALOG ? BK.CATALOG[r.type] : null; if (!d || !d.skill || r.state === 'build') continue;
    const ws = BK.atWork(r); if (!ws.length) continue;
    const best = Math.max(...ws.map((p) => P(p.id).skills[d.skill] || 0));
    for (const p of ws) { const mine = P(p.id).skills[d.skill] || 0; BK.practice(p.id, d.skill, h * (best > mine + 1 ? 1.5 : 1) * (p._help === r.id && p.room !== r.id ? 0.5 : 1)); }
  }
});
/* expediciones: lo que se aprende fuera */
BK.on('expedition-result', ({ m, out, team, dead, a }) => {
  const ok = out === 'ok' ? 1 : out === 'partial' ? 0.7 : 0.45, why = `tras la salida a ${m.n}`;
  const kills = a && a.live ? a.live.kills : 0;
  for (const id of team) {
    if (dead.includes(id)) continue;
    if (m.dyn === 'trade' || m.dyn === 'visit' || m.dyn === 'talk') BK.practice(id, 'negociacion', 10 * ok, why);
    else { BK.practice(id, 'exploracion', 10 * ok, why); BK.practice(id, 'combate', (out === 'ok' ? 3 : 6) + kills * 0.8, why); }
  }
});
BK.on('new-game', () => { S().learn = {}; apply(); });
BK.on('load', apply);
})();
