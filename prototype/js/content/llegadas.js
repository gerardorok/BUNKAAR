/* BUNKAAR · Llegadas por varios caminos (v0.11)
   ESTADO: BORRADOR — propuesta para revisión del director creativo.
   No hay personajes nuevos: son las mismas llegadas de content/acontecimientos.js. Lo que cambia es CÓMO pueden
   llegar, según lo que ya sabemos de cada uno (su «intel» y su historia):
   · ruta: el equipo se los cruza durante una expedición (en esa región o tipo de lugar) y vuelven con ellos.
   · costa: se los encuentra en la costa (lugares costeros, o al viajar en lancha).
   · radio: con la sala de Comunicaciones funcionando, siguen la señal y llegan antes.
   · comunidad: una comunidad con la que tienes buena relación (≥ 20) te avisa de que alguien pregunta por el refugio.
   Si no se da ninguno de estos caminos, llegan a la puerta como siempre (su condición de días). */
(function () {
'use strict';
const S = () => BK.S, DAY = 1440;
BK.ARRIVAL_VIA = {
  pareja: { ruta: { regions: ['Bajo Altomira'], chance: 0.35, txt: 'El equipo se cruzó con ellos en el camino: Óscar conoce las rutas del Bajo Altomira y les ayudó a volver.' } },
  diego: { ruta: { types: ['carretera', 'abandonada'], places: ['gasolinera', 'desguace'], chance: 0.35, txt: 'El equipo oyó una moto en la carretera. Su dueño los siguió hasta el refugio.' } },
  camionero: { ruta: { types: ['carretera', 'estacion'], places: ['gasolinera'], chance: 0.3, txt: 'El equipo encontró un camión cisterna parado en la carretera, con dos personas dentro.' } },
  ferry: { costa: { locs: ['calablanca', 'puertolevante', 'embarcadero'], chance: 0.45, txt: 'El equipo las encontró en la costa: habían huido de Puerto Levante por el mar.' } },
  radio: { radio: { f: 0.6, txt: 'Siguieron la señal de la sala de Comunicaciones.' } },
  norte: { radio: { f: 0.8, txt: 'Llegan con una radio sintonizada en la banda 7: oyeron vuestras emisiones.' } },
  samira: { comunidad: { rel: 20, chance: 0.3, txt: '{c} te avisa: una joven pregunta por un cocinero sirio llamado Yusuf.' } }
};
const ST = () => S().story;
const viaTxt = () => (ST().viaTxt || (ST().viaTxt = {}));
const evPending = (id) => {
  const e = BK.STORY_EVENTS[id], st = ST(); if (!e || !st) return false;
  if (st.events.done[id] || st.events.queue.includes(id) || (st.events.arrival && st.events.arrival.id === id)) return false;
  if (e.people.some((p) => BK.person(p) || (S().fallen || []).some((f) => f.id === p) || (S().gone || []).some((g) => g.id === p))) return false;
  return BK.cond({ blockDone: 'b0' });
};
const bring = (id, txt) => { viaTxt()[id] = txt; BK.queueEvent(id); BK.log('story', txt); };
BK.arrivalVia = (id) => (ST() && ST().viaTxt ? ST().viaTxt[id] : null);

/* ruta y costa: durante las expediciones con éxito (total o parcial) */
BK.on('expedition-result', ({ m, out, dead, team, a }) => {
  if (out === 'fail' || dead.length >= team.length) return;
  const L = m.loc && BK.LOCATIONS ? BK.LOCATIONS[m.loc] : null, type = L ? L.type : null;
  for (const [id, v] of Object.entries(BK.ARRIVAL_VIA)) {
    if (!evPending(id)) continue;
    const r = v.ruta, c = v.costa;
    const hitR = r && ((r.regions && r.regions.includes(m.region)) || (r.types && type && r.types.includes(type)) || (r.places && r.places.includes(m.place)));
    const hitC = c && ((c.locs && (c.locs.includes(m.loc) || c.locs.includes(m.place))) || (a && a.opt && a.opt.sea));
    const ch = hitR ? r.chance : hitC ? c.chance : 0;
    if (ch && Math.random() < ch) { bring(id, (hitR ? r : c).txt); return; } // como mucho una por expedición
  }
});
/* radio: llegan antes si la sala de Comunicaciones funciona */
BK.on('new-day', () => {
  const s = S(), st = ST(); if (!st) return;
  const radio = s.rooms.some((r) => r.type === 'comunicaciones' && r.state === 'ok');
  for (const [id, v] of Object.entries(BK.ARRIVAL_VIA)) {
    if (!evPending(id)) continue;
    if (v.radio && radio) {
      const e = BK.STORY_EVENTS[id], when = (e.when || []).map((c) => (c.days != null ? { days: c.days * v.radio.f } : c));
      if (BK.cond(when) && !st.events.arrival && s.time - (st._lastArrival || -1e9) >= DAY) { bring(id, v.radio.txt); return; }
    }
    if (v.comunidad && BK.comms) {
      const c = BK.comms().find((q) => !q.gone && q.known && q.rel >= v.comunidad.rel);
      if (c && Math.random() < v.comunidad.chance) { bring(id, v.comunidad.txt.replace('{c}', c.n)); return; }
    }
  }
});
})();
