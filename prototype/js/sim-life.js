/* BUNKAAR v0.6 — vida diaria autónoma de los habitantes.
   Cada persona decide por sí misma qué hacer (dormir, comer, trabajar, conversar, ayudar, visitar a un enfermo,
   distraerse, aislarse, reunirse, celebrar) según sus necesidades, su personalidad, sus relaciones, la hora,
   las salas que existen y lo que acaba de pasar. Nada de esto es un guion: las situaciones salen de los sistemas.
   La personalidad NO se inventa: se deriva de los rasgos, el estado psicológico y las notas que ya están en data.js
   (ver TRAIT_AX y PREF, cada preferencia cita la frase de la que sale). */
window.BK = window.BK || {};
(() => {
const S = () => BK.S;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const DAY = 1440;
const nm = (id) => (BK.PERSON[id] ? BK.PERSON[id].name : id);
const hourOf = (t) => ((t % DAY) + DAY) % DAY / 60;
const CAT = () => BK.CATALOG;

/* ---------- personalidad: ejes derivados de los rasgos y del estado psicológico de data.js ----------
   soc: sociable (+) / reservado (−) · dil: constante en el trabajo · care: cuida de los demás
   irr: irritable, choca con facilidad · anx: ansiedad, miedo · sol: necesita estar a solas */
const TRAIT_AX = {
  Competente: { dil: 1 }, Reservada: { soc: -2, sol: 2 }, Protectora: { care: 2 }, Culpable: { anx: 1, sol: 1 },
  Brillante: { dil: 1 }, Obsesiva: { dil: 2, soc: -1 }, Honesta: { care: 0.5 }, Fría: { soc: -2, care: -1, sol: 1 },
  Paciente: { irr: -2, care: 1 }, Testarudo: { irr: 1 }, Leal: { care: 1 },
  Observador: { soc: -1, sol: 1 }, Sensible: { anx: 1, care: 1 }, Impulsivo: { irr: 2 },
  Organizada: { dil: 1 }, Sobreprotectora: { care: 2, anx: 1 }, Justa: { care: 1 },
  Disciplinado: { dil: 2 }, Autoritario: { irr: 1.5, soc: 0.5 }, Valiente: { anx: -2 },
  Ingenioso: { soc: 0.5 }, Rebelde: { irr: 1.5, dil: -1 }, Generoso: { care: 2, soc: 1 },
  Serena: { anx: -2, irr: -1.5 }, Sabia: { care: 1 }, Terca: { irr: 1 },
  Alegre: { soc: 2, anx: -1 }, Hospitalario: { soc: 2, care: 1 }
};
/* quien no tiene rasgos escritos aún: se usa su estado psicológico declarado (campo psych de data.js) */
const PSYCH_AX = {
  'Ansiedad alta · insomnio': { anx: 2 }, 'Obsesión': { dil: 1, soc: -1 }, 'Duelo': { sol: 1, anx: 0.5 }, 'Ansiedad': { anx: 1.5 },
  'Irritable': { irr: 1.5 }, 'Tenso': { irr: 1, anx: 0.5 }, 'En paz': { anx: -1 }, 'Enamorado': { soc: 1 }, 'Animada': { soc: 1.5 },
  'Preocupado': { anx: 1 }, 'Alerta': { anx: 0.5, dil: 0.5 }, 'Nervioso': { anx: 1.5 }, 'Esperanza': { soc: 0.5 }, 'Cansado': { dil: -0.5 },
  'Inquieto': { anx: 1 }, 'Asustada': { anx: 2, soc: -0.5 }, 'Dolorido': { irr: 0.5 }, 'Mudo': { soc: -2, sol: 1.5 }, 'Fiebre': {}
};
const persCache = {};
function pers(id) {
  const p = S().people.find((q) => q.id === id), xp = (p && p.xp) || {};
  const base = persCache[id] || (persCache[id] = (() => {
    const d = BK.PERSON[id] || {}, o = { soc: 0, dil: 0, care: 0, irr: 0, anx: 0, sol: 0 };
    for (const t of d.traits || []) for (const [k, v] of Object.entries(TRAIT_AX[t] || {})) o[k] += v;
    if (!(d.traits || []).length) for (const [k, v] of Object.entries(PSYCH_AX[d.psych] || {})) o[k] += v;
    // pequeña variación individual estable para que dos personas sin rasgos no actúen igual
    const h = hash(id); o.soc += ((h & 7) - 3.5) * 0.12; o.dil += (((h >> 3) & 7) - 3.5) * 0.12;
    return o;
  })());
  const o = {}; for (const k of Object.keys(base)) o[k] = Math.max(-2.5, Math.min(2.5, base[k] + (xp[k] || 0)));
  return o;
}
BK.persOf = pers;

/* ---------- preferencias de tiempo libre: cada una sale de una frase de data.js ---------- */
const PREF = {
  mateo: { act: 'draw', src: 'status: «Dibujando»' },
  lucia: { act: 'archive', src: 'status: «Catalogando» · fortaleza: «Mantiene el archivo y las asambleas»' },
  hana: { act: 'garden', src: 'status: «Cosechando»' },
  yusuf: { act: 'cookfree', src: 'status: «Cocinando»' },
  samira: { act: 'cookfree', src: 'status: «Pelando papas»' },
  nadia: { act: 'study', src: 'status: «Concentrada» · «Antepone el estudio a las personas»' },
  amara: { act: 'radio', src: 'status: «Escuchando la banda 7»' },
  pau: { act: 'cameras', src: 'status: «Vigilando cámaras»' },
  bea: { act: 'archive', src: 'status: «Descifrando cuaderno»' },
  ines: { act: 'train', src: 'status: «Entrenando»' },
  diego: { act: 'tinker', src: 'fortaleza: «Hace funcionar cualquier vehículo»' },
  ramiro: { act: 'patrol', src: 'relación con Diego: «La llave del arsenal» · rasgo «Disciplinado»' },
  kofi: { act: 'tinker', src: 'status: «Cambiando filtros»' },
  noa: { act: 'toy', src: 'status: «Con su radio de juguete»' }
};
/* Irene y Tomasz: «Juegan al ajedrez cuando ninguno puede dormir» / «Ajedrez a las 4 de la mañana» */
const CHESS = ['irene', 'tomasz'];
/* horario de sueño propio: Irene «Insomnio»; niños antes a la cama; el resto, desplazado según la persona */
function sleepWindow(id) {
  const d = BK.PERSON[id] || {}, h = hash(id + 's');
  if (BK.isChild(id)) return [21 + (h % 3) * 0.25, 9.5];
  if (/Insomnio/.test(d.weaknesses || '') || /insomnio/.test(d.psych || '')) return [1.2, 4.8];
  return [22 + ((h % 9) - 3) * 0.25, 7.6 + ((h >> 4) % 5) * 0.2];
}
function inSleep(id, t) { const [st, len] = sleepWindow(id), h = hourOf(t); const e = (st + len) % 24; return st < e ? h >= st && h < e : h >= st || h < e; }
function mealTime(id, t) { const h = hourOf(t), o = ((hash(id + 'm') % 5) - 2) * 0.25; return [7.5, 13.5, 20].some((m) => h >= m + o && h < m + o + 1); }
function shift(id, t) { const h = hourOf(t), pe = pers(id), o = ((hash(id + 'w') % 5) - 2) * 0.4; return h >= 8 + o - Math.max(0, pe.dil) * 0.4 && h < 18 + o + Math.max(0, pe.dil) * 0.6; }

/* ---------- salas útiles ---------- */
const act = (r) => r && r.state === 'ok';
const rooms = (types) => S().rooms.filter((r) => act(r) && types.includes(r.type));
const firstRoom = (types) => { for (const t of types) { const r = S().rooms.find((x) => act(x) && x.type === t); if (r) return r; } return null; };
const commons = () => firstRoom(['comedor', 'reuniones', 'cocina', 'mando']) || S().rooms.find(act) || S().rooms[0];
const reach = (r) => r && BK.grid.reachable(r.lvl, r.col);
function spot(r, i, n) { const w = r.w * BK.G.CW; return BK.CX(r.col) + 26 + ((i + 0.5) / Math.max(1, n)) * (w - 52); }
/* un sitio libre en la sala: entre varios candidatos, el más alejado de la gente que ya está ahí */
function freeX(r, self) {
  const x0 = BK.CX(r.col) + 24, w = r.w * BK.G.CW - 48;
  const others = S().people.filter((q) => q !== self && !q.away && (q.lvl === r.lvl) && q.x > x0 - 30 && q.x < x0 + w + 30).map((q) => (q._act && q._act.x != null && q._act.r === r.id ? q._act.x : q.x));
  let best = x0 + Math.random() * w, bd = -1;
  for (let i = 0; i < 7; i++) { const x = x0 + Math.random() * w, d = others.length ? Math.min(...others.map((o) => Math.abs(o - x))) : 99; if (d > bd) { bd = d; best = x; } }
  return best;
}
/* salas con asiento (bancos, literas, sillas): en las demás nadie se sienta en el aire */
const SEATS = ['comedor', 'cocina', 'reuniones', 'biblioteca', 'dorm_prov', 'dormitorio', 'enfermeria'];
const seated = (r) => !!r && SEATS.includes(r.type);

/* ---------- conversación: frases generales escritas para el sistema (no biografías nuevas) ---------- */
const LINES = {
  greet: ['¿Cómo amaneciste?', '¿Dormiste algo?', '¿Qué tal todo?', '¿Cómo vas?'],
  answer: ['Ahí vamos.', 'Mejor que ayer.', 'No me quejo.', 'Más o menos.', 'Aguantando, como todos.'],
  work: {
    generador: ['El generador vuelve a toser.', 'Hay que revisar el diésel.'], planta: ['La planta anda bien hoy.'], pozo: ['El agua salió turbia otra vez.', 'La bomba aguanta, de milagro.'],
    cocina: ['Hoy hay sopa. Otra vez.', 'Con lo que hay, hago lo que puedo.'], invernadero: ['Los brotes van saliendo.', 'Esta tierra pide más luz.'], enfermeria: ['Faltan vendas.', 'Hay que lavar todo de nuevo.'],
    taller: ['Necesito más tornillos.', 'Esa pieza no va a durar.'], mando: ['Las cámaras de arriba no muestran nada.', 'Silencio en la radio.'], comunicaciones: ['Solo hay estática.', 'Anoche oí una voz en la banda 7.'],
    laboratorio: ['Las muestras no mienten.'], investigacion: ['Estamos cerca de algo.'], defensa: ['Esta noche toca guardia.'], entrada: ['La puerta aguanta.'], almacen_s: ['Hay que ordenar el almacén.'], almacen_g: ['El almacén está medio vacío.']
  },
  food: ['Quedan {food} raciones. No alcanza para mucho.', '¿Viste lo poco que queda de comida?', 'Si no sale nadie a buscar comida, no llegamos.'],
  water: ['El agua se está acabando.', 'Quedan {water} litros. Hay que racionar.'],
  power: ['Otra vez sin luz en la mitad del refugio.', 'Así no se puede trabajar, sin energía.'],
  crowd: [['Aquí abajo ya no cabemos.', ['Faltan camas.', 'Habrá que construir otro dormitorio.']], ['Dormir en el suelo me está matando la espalda.', ['Te entiendo.', 'Hay que conseguir más camas.']]],
  tired: ['No doy más.', 'Necesito dormir.', 'Llevo dos noches sin pegar un ojo.'],
  grief: ['Extraño a {dead}.', '{dead} habría sabido qué hacer.', 'Todavía guardo algo de {dead}.', 'No puedo dejar de pensar en {dead}.'],
  griefA: ['Yo también.', 'Lo sé.', 'Era de los buenos.', 'Vamos a recordarle.'],
  fear: ['¿Escuchaste eso?', 'No puedo dejar de pensar en anoche.', 'Cada ruido me despierta.'],
  fearA: ['Tranquilo. Aquí estamos.', 'Yo también lo oí.', 'La puerta aguantó. Va a aguantar.'],
  friend: ['Gracias por lo de ayer.', 'Me alegra que estés aquí.', 'Contigo esto se hace más llevadero.', 'Si me pasa algo, cuida mis cosas.'],
  friendA: ['Para eso estamos.', 'Lo mismo digo.', 'No digas eso.', 'Siempre.'],
  argue: ['No me hables en ese tono.', 'Siempre es lo mismo contigo.', '¿Y tú quién te crees?', 'Déjame en paz.', 'Esto no es justo y lo sabes.', 'Haz tu parte, para variar.'],
  argueA: ['¿Perdón?', 'Habla por ti.', 'Ya cállate.', 'No empieces.', 'Mira quién habla.'],
  news: { research: ['¿Ya viste? Terminaron {x}.', 'Lo de {x} nos va a servir.'], arrival: ['¿Qué opinas de {x}?', 'Todavía no sé si confiar en {x}.'], attack: ['Anoche casi entran.', 'Otra noche así y no lo contamos.'], expedition: ['Volvieron de {x}. ¿Viste lo que trajeron?'] },
  /* charla corta: cada frase con respuestas que le corresponden */
  small: [['Extraño el sol.', ['Yo también.', 'Ya volveremos a verlo.']], ['Anoche soñé con el mar.', ['Qué envidia.', '¿Y era bonito?']], ['¿Alguien vio mis lentes?', ['Ni idea.', 'Revisa el comedor.']],
    ['Hay que excavar más.', ['Con qué manos…', 'Mañana, si hay material.']], ['¿Cuánto llevamos aquí abajo?', ['Perdí la cuenta.', 'Demasiado.']], ['Algún día vamos a salir de aquí.', ['Ojalá.', 'Eso espero.']],
    ['Me duele todo.', ['Descansa un rato.', 'A todos.']], ['Te ves cansado.', ['Lo estoy.', 'No dormí nada.']]],
  smallA: ['Ya veremos.', 'Mmm.', 'Puede ser.'],
  workA: ['¿Te ayudo?', 'Avísame si necesitas algo.', 'Siempre hay algo.', 'Con lo que tenemos…'],
  celebrate: ['¡Por fin una buena noticia!', '¡Eso hay que festejarlo!', '¡Bien!', 'Hoy sí se puede sonreír.'],
  visit: ['¿Cómo te sientes?', 'Te traje algo de comer.', 'Vas a salir de esta.'],
  visitA: ['Mejor, gracias.', 'Me duele, pero aguanto.', 'Gracias por venir.'],
  help: ['Te doy una mano.', 'A ver, déjame ayudarte.'], helpA: ['Gracias, me hacía falta.', 'Justo a tiempo.'],
  lonely: ['…', 'Aquí abajo todos tienen a alguien.', 'Nadie pregunta por mí.'],
  group: ['Brindemos por seguir vivos.', '¿Se acuerdan del sol?', 'Mañana toca excavar.', 'Contemos algo bueno, aunque sea una vez.', '¿Alguien sabe una canción?', 'Por los que ya no están.'],
  chess: ['Jaque.', 'Te toca mover.', 'No me distraigas.', 'Esa torre está perdida.'],
  surfaceL: ['¿Dónde está Mateo?', '¿Alguien vio a Mateo?'],
  alone: ['…', 'Necesito un rato a solas.']
};
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : '');

/* ---------- estado transitorio (no se guarda: se rehace al cargar) ---------- */
const talks = []; // conversaciones activas con frases
BK.lifeTalks = talks;
let recent = []; // noticias recientes que se comentan
function news(kind, x) { recent.unshift({ kind, x, t: S().time }); recent = recent.slice(0, 6); }

/* emociones del momento: alegría, enojo, miedo, tristeza, cansancio */
function feel(p, k, mins) { const t = S().time; if (!p.emo || p.emo.until < t || p.emo.k === k || mins > 30) p.emo = { k, until: t + mins }; }
BK.feel = (id, k, mins) => { const p = BK.person(id); if (p) feel(p, k, mins); };
function emoNow(p) {
  const t = S().time, n = p.needs;
  if (p.emo && p.emo.until > t) return p.emo.k;
  if (p.grief > t) return 'sad';
  if (p.fearUntil > t && BK.isNight()) return 'fear';
  if (n.sueno < 18) return 'tired';
  if (n.moral < 25 || (n.social != null && n.social < 18)) return 'sad';
  if (n.estres > 82) return 'anger';
  if (n.moral > 82 && n.estres < 30) return 'joy';
  return null;
}
BK.emoOf = emoNow;

/* relación y experiencia */
const rel = (a, b) => (BK.rel ? BK.rel(a, b) : 0);
function addRel(a, b, d) {
  if (!BK.addRel) return;
  const v0 = rel(a, b); BK.addRel(a, b, d); const v1 = rel(a, b);
  const note = (x, y, txt) => BK.psychNote && BK.psychNote(x, txt.replace('{o}', nm(y)));
  if (v0 < 40 && v1 >= 40) { note(a, b, 'Se hace amigo/a de {o}.'); note(b, a, 'Se hace amigo/a de {o}.'); BK.log('system', `<b>${nm(a)}</b> y <b>${nm(b)}</b> se hicieron amigos.`); }
  if (v0 > -40 && v1 <= -40) { note(a, b, 'Ya no soporta a {o}.'); note(b, a, 'Ya no soporta a {o}.'); BK.log('system', `<b>${nm(a)}</b> y <b>${nm(b)}</b> no se soportan.`); }
}
function compat(a, b) {
  const x = pers(a), y = pers(b);
  return 0.6 - Math.abs(x.soc - y.soc) * 0.12 - (Math.max(0, x.irr) + Math.max(0, y.irr)) * 0.22 + (Math.max(0, x.care) + Math.max(0, y.care)) * 0.12;
}
/* las experiencias dejan huella en la personalidad (persistente) */
function scar(p, k, v, why) { p.xp = p.xp || {}; p.xp[k] = clamp((p.xp[k] || 0) + v, -2, 3); if (why && BK.psychNote) BK.psychNote(p.id, why); }

/* ---------- decidir la próxima actividad ---------- */
function present() { return S().people.filter((p) => !p.away && !p.leaving && !p.returning && !(p.quarantine > S().time)); }
function busy(p) { return p._act && ['talk', 'visit', 'gather', 'chess', 'celebrate', 'help'].includes(p._act.k); }
function free(p) { const a = p._act; return !a || ['idle', 'wander', 'leisure', 'alone', 'eat'].includes(a.k); }
function awake(p) { return p._act && p._act.k !== 'sleep' && p.state !== 'sleep'; }

function setAct(p, a) {
  const t = S().time;
  p._act = Object.assign({ since: t }, a);
  if (a.k !== 'help') p._help = null;
}
function decide(p) {
  const s = S(), t = s.time, n = p.needs, pe = pers(p.id), id = p.id, child = BK.isChild(id);
  const res = s.res, jitter = () => Math.random() * 14;
  const C = [];
  const add = (score, mk) => C.push([score + jitter(), mk]);
  const inf = firstRoom(['enfermeria']);
  // salud y sueño mandan
  if ((n.salud < 50 || (p.inf && (p.inf.care === 'treat' || p.inf.bound))) && inf) return setAct(p, { k: 'patient', r: inf.id, until: t + 120 });
  const night = inSleep(id, t);
  if (night || n.sueno < 12) {
    // ajedrez de madrugada de Irene y Tomasz (data.js)
    const h = hourOf(t);
    if (CHESS.includes(id) && h >= 3.5 && h < 5 && n.sueno > 25) { const o = BK.person(CHESS.find((x) => x !== id)); const r = commons(); if (o && !o.away && r && Math.random() < 0.5) return startPair(p, o, 'chess', r, 50); }
    return setAct(p, { k: 'sleep', until: t + rnd(50, 90) });
  }
  if (n.sueno < 22) add(70, () => setAct(p, { k: 'sleep', until: t + 90 }));
  // comer
  if (res.food > 0.5) {
    if (n.hambre < 40) add(60 + (40 - n.hambre) * 2, () => eat(p));
    else if (mealTime(id, t) && n.hambre < 78 && !(p._ate > t - 150)) add(58, () => eat(p));
  }
  // trabajo asignado
  const job = p.room && BK.room(p.room);
  if (job && job.state !== 'build' && shift(id, t)) add(52 + pe.dil * 8 - (n.estres > 80 ? 22 : 0) - (n.moral < 25 ? 15 : 0) - (p.grief > t ? 12 : 0), () => setAct(p, { k: 'work', r: job.id, until: t + rnd(70, 150) }));
  // visitar a un amigo herido o enfermo
  if (inf) for (const o of present()) if (o !== p && (o.needs.salud < 60 || o.sick) && rel(id, o.id) >= 30 && !(p._visited && p._visited[o.id] > t - 360)) add(50 + pe.care * 6 + rel(id, o.id) / 8, () => visit(p, o, inf));
  // conversar
  const soc = n.social == null ? 60 : n.social;
  add(16 + (100 - soc) * 0.45 + Math.min(2, pe.soc) * 4 + (p.grief > t ? -8 : 0) - (p._talked > t - 90 ? 25 : 0), () => socialize(p));
  // reunión de la tarde
  const h = hourOf(t);
  if (h >= 19 && h < 22.5) { const g = firstRoom(['reuniones', 'comedor']); if (g) add(34 + pe.soc * 6, () => gather(p, g)); }
  // ayudar donde falta gente (quien no tiene puesto o está libre)
  if (!child && (!job || !shift(id, t))) { const v = vacancy(p); if (v) add(26 + (pe.dil + pe.care) * 6, () => setAct(p, { k: 'help', r: v.id, until: t + rnd(60, 120) })); }
  // tiempo libre según lo que le gusta
  add(18 + n.estres * 0.35 + (PREF[id] ? 10 : 0), () => leisure(p));
  // estar a solas
  add((pe.sol > 0 ? 12 + pe.sol * 9 : 0) + (p.grief > t ? 30 : 0) + Math.max(0, n.estres - 60) * 0.4 * Math.max(0.3, pe.sol), () => alone(p));
  // Mateo «se escapa a la superficie» (data.js), de día y cuando está mal
  if (id === 'mateo' && h > 9 && h < 18 && n.estres > 55 && Math.random() < 0.25) add(40, () => setAct(p, { k: 'surface', until: t + rnd(40, 80) }));
  add(10, () => setAct(p, { k: 'wander', until: t + rnd(20, 45) }));
  C.sort((a, b) => b[0] - a[0]);
  C[0][1]();
}
function eat(p) { const r = firstRoom(['comedor', 'cocina']) || commons(); setAct(p, { k: 'eat', r: r && r.id, until: S().time + rnd(25, 45) }); p._ate = S().time; }
function vacancy(p) {
  const list = S().rooms.filter((r) => act(r) && BK.slots(r) > 0 && CAT()[r.type].prod && BK.workers(r).length + S().people.filter((q) => q._help === r.id).length < BK.slots(r) && reach(r));
  if (!list.length) return null;
  return list.sort((a, b) => BK.skillFor(p.id, b.type) - BK.skillFor(p.id, a.type))[0];
}
function leisure(p) {
  const pr = PREF[p.id], t = S().time;
  const opt = {
    draw: () => ({ r: commons(), pose: 'sit', work: 'read' }), archive: () => ({ r: firstRoom(['biblioteca', 'mando']), pose: 'work', work: 'read' }),
    garden: () => ({ r: firstRoom(['invernadero']), pose: 'work', work: 'plant' }), cookfree: () => ({ r: firstRoom(['cocina', 'comedor']), pose: 'work', work: 'cook' }),
    study: () => ({ r: firstRoom(['laboratorio', 'investigacion', 'mando']), pose: 'work', work: 'console' }), radio: () => ({ r: firstRoom(['comunicaciones', 'mando']), pose: 'work', work: 'console' }),
    cameras: () => ({ r: firstRoom(['mando']), pose: 'work', work: 'console' }), train: () => ({ r: firstRoom(['gimnasio']), pose: 'work', work: 'train' }),
    tinker: () => ({ r: firstRoom(['taller', 'generador']), pose: 'work', work: 'tool' }), patrol: () => ({ r: firstRoom(['armeria', 'entrada', 'defensa']), pose: 'work', work: 'guard' }),
    toy: () => ({ r: commons(), pose: 'sit' })
  };
  let o = pr && opt[pr.act] && opt[pr.act](), usePref = !!(o && o.r);
  if (!o || !o.r) {
    const lib = firstRoom(['biblioteca']), gym = firstRoom(['gimnasio']);
    o = pick([lib && { r: lib, pose: 'work', work: 'read' }, gym && { r: gym, pose: 'work', work: 'train' }, { r: commons(), pose: 'sit' }, { r: commons(), pose: 'stand' }].filter(Boolean));
  }
  setAct(p, { k: 'leisure', r: o.r && o.r.id, pose: o.pose, work: o.work, until: t + rnd(40, 90), pref: usePref ? pr.act : null });
}
function alone(p) {
  const t = S().time, bed = p.bed && BK.room(p.bed);
  const cands = S().rooms.filter((r) => act(r) && reach(r) && !CAT()[r.type].connector && S().people.filter((q) => !q.away && BK.grid.roomAt(q.lvl, BK.colOf(q.x)) === r).length < 2);
  const r = (bed && Math.random() < 0.5 ? bed : pick(cands)) || commons();
  setAct(p, { k: 'alone', r: r && r.id, pose: Math.random() < 0.5 ? 'sit' : 'stand', until: t + rnd(40, 90) });
  if (Math.random() < 0.3) say(p, pick(LINES.alone));
}
function socialize(p) {
  const t = S().time, n = p.needs;
  const valid = present().filter((o) => o !== p && awake(o) && free(o) && o._act.k !== 'surface' && (BK.isChild(o.id) === BK.isChild(p.id) || rel(p.id, o.id) > 30));
  if (!valid.length) {
    if ((n.social || 60) < 30) { feel(p, 'sad', 40); say(p, pick(LINES.lonely)); if (!(p._lonelyNote > t - DAY) && BK.psychNote) { p._lonelyNote = t; BK.psychNote(p.id, 'Se siente solo/a.'); } }
    return setAct(p, { k: 'wander', until: t + 30 });
  }
  // a quién busca: amigos primero, compatibilidad y un poco de azar
  const sc = (o) => rel(p.id, o.id) * 0.6 + compat(p.id, o.id) * 30 + Math.random() * 25;
  const o = valid.sort((a, b) => sc(b) - sc(a))[0];
  // el otro también decide si le apetece
  const po = pers(o.id), will = 0.55 + po.soc * 0.1 + rel(o.id, p.id) / 200 - (po.sol > 1 ? 0.2 : 0);
  if (Math.random() > will) { setAct(p, { k: 'wander', until: t + 25 }); return; }
  const r = BK.grid.roomAt(o.lvl, BK.colOf(o.x));
  p._talked = t;
  startPair(p, o, 'talk', r && act(r) ? r : commons(), rnd(25, 50));
}
function startPair(a, b, k, r, mins) {
  if (!r) return setAct(a, { k: 'wander', until: S().time + 20 });
  const t = S().time, cx = Math.max(BK.CX(r.col) + 40, Math.min(BK.CX(r.col) + r.w * BK.G.CW - 40, (k === 'talk' && b.lvl === r.lvl) ? b.x : spot(r, 0, 1)));
  const lines = k === 'chess' ? chessLines(a, b) : convo(a, b);
  const tk = { k, ids: [a.id, b.id], lines, i: 0, t: 0, done: false, r: r.id };
  talks.push(tk);
  setAct(a, { k, r: r.id, x: cx - 17, with: b.id, until: t + mins, tk, pose: k === 'chess' ? 'sit' : 'stand' });
  setAct(b, { k, r: r.id, x: cx + 17, with: a.id, until: t + mins, tk, pose: k === 'chess' ? 'sit' : 'stand' });
}
function visit(p, o, inf) {
  const t = S().time; p._visited = p._visited || {}; p._visited[o.id] = t;
  const tk = { k: 'visit', ids: [p.id, o.id], lines: [[p.id, pick(LINES.visit)], [o.id, pick(LINES.visitA)]], i: 0, t: 0 };
  talks.push(tk);
  const x = o.lvl === inf.lvl && BK.grid.roomAt(o.lvl, BK.colOf(o.x)) === inf ? o.x + 26 : spot(inf, 1, 2);
  setAct(p, { k: 'visit', r: inf.id, x, with: o.id, until: t + rnd(30, 50), tk, pose: 'comfort' });
}
function gather(p, g) {
  const t = S().time;
  const grp = talks.find((x) => x.k === 'gather' && x.r === g.id && !x.done);
  if (grp) { grp.ids.push(p.id); grp.lines.push([p.id, pick(LINES.group)]); }
  else talks.push({ k: 'gather', ids: [p.id], lines: [[p.id, pick(LINES.group)]], i: 0, t: 0, r: g.id });
  const n = S().people.filter((q) => q._act && q._act.k === 'gather' && q._act.r === g.id).length;
  setAct(p, { k: 'gather', r: g.id, x: spot(g, n % 6, 6), until: t + rnd(50, 90), tk: talks.find((x) => x.k === 'gather' && x.r === g.id && !x.done), pose: g.type === 'comedor' ? 'sit' : 'stand' });
}

/* ---------- guiones de conversación generados según el contexto ---------- */
function convo(a, b) {
  const s = S(), t = s.time, v = rel(a.id, b.id), A = a.id, B = b.id;
  const out = [];
  // 1) conversaciones escritas de data/config: si esa pareja tiene la suya, a veces la usan
  const own = (BK.CHATTER || []).filter((c) => c.who.length === 2 && c.who.includes(A) && c.who.includes(B));
  if (own.length && Math.random() < 0.45) return pick(own).lines.slice();
  // 2) tensión: puede acabar en discusión
  const pa = pers(A), pb = pers(B), stress = (a.needs.estres + b.needs.estres) / 2;
  if (v < -15 && Math.random() < 0.35 + (Math.max(0, pa.irr) + Math.max(0, pb.irr)) * 0.12 + stress / 250) return [[A, pick(LINES.argue)], [B, pick(LINES.argueA)], [A, pick(LINES.argue)], ['!argue']];
  // 3) lo que pasa en el refugio
  const rf = BK.rates();
  const lowFood = s.res.food < 6 || (rf.food < 0 && s.res.food / -rf.food < 24);
  const lowWater = s.res.water < 6 || (rf.water < 0 && s.res.water / -rf.water < 24);
  const dead = s.fallen.filter((f) => t - f.t < 6 * DAY && (rel(A, f.id) > 20 || rel(B, f.id) > 20));
  const topics = [];
  if (lowFood) topics.push(() => [[A, fill(pick(LINES.food), { food: Math.floor(s.res.food) })], [B, pick(['Lo sé.', 'Alguien tiene que salir.', 'Vamos a tener que comer menos.'])], ['!worry']]);
  if (lowWater) topics.push(() => [[A, fill(pick(LINES.water), { water: Math.floor(s.res.water) })], [B, pick(['Ya lo vi.', 'Hay que arreglar el pozo.', 'Racionemos, entonces.'])], ['!worry']]);
  if (s._power && s._power.need > s._power.prod) topics.push(() => [[A, pick(LINES.power)], [B, pick(['Ya lo sé.', 'Hay que mejorar el generador.'])], ['!worry']]);
  if (s.people.length > BK.totalBeds() && (!a.bed || !b.bed)) topics.push(() => { const [q, r] = pick(LINES.crowd); return [[!a.bed ? A : B, q], [!a.bed ? B : A, pick(r)]]; });
  if (dead.length) { const d = pick(dead); topics.push(() => [[A, fill(pick(LINES.grief), { dead: nm(d.id) })], [B, pick(LINES.griefA)], ['!comfort']]); }
  if (a.fearUntil > t || b.fearUntil > t) topics.push(() => [[a.fearUntil > t ? A : B, pick(LINES.fear)], [a.fearUntil > t ? B : A, pick(LINES.fearA)]]);
  for (const nw of recent) if (t - nw.t < DAY && LINES.news[nw.kind]) topics.push(() => [[A, fill(pick(LINES.news[nw.kind]), { x: nw.x })], [B, pick(['Sí, lo vi.', 'Ya era hora.', 'Veremos qué pasa.'])]]);
  if (a.needs.sueno < 30) topics.push(() => [[A, pick(LINES.tired)], [B, pick(['Ve a acostarte.', 'Todos estamos igual.'])]]);
  const ra = a.room && BK.room(a.room), wl = ra && LINES.work[ra.type];
  if (wl) topics.push(() => [[A, pick(wl)], [B, pick(LINES.workA)]]);
  if (v >= 40) topics.push(() => [[A, pick(LINES.friend)], [B, pick(LINES.friendA)], ['!warm']]);
  topics.push(() => [[A, pick(LINES.greet)], [B, pick(LINES.answer)]], () => { const [q, r] = pick(LINES.small); return [[A, q], [B, pick(r)]]; });
  // lo urgente se comenta más
  const urgent = topics.slice(0, (lowFood ? 1 : 0) + (lowWater ? 1 : 0) + (dead.length ? 1 : 0));
  out.push(...(urgent.length && Math.random() < 0.6 ? pick(urgent) : pick(topics))());
  return out;
}
function chessLines(a, b) { return [[a.id, pick(LINES.chess)], [b.id, pick(LINES.chess)], [a.id, pick(LINES.chess)]]; }
/* frase suelta de una persona */
function say(p, txt) { p._say = { txt, t: 3.6 }; }
BK.lifeSay = (id, txt) => { const p = BK.person(id); if (p) say(p, txt); };

/* ---------- objetivo físico para el movimiento (lo consulta sim.js) ---------- */
BK.lifeGoal = (p) => {
  const a = p._act; if (!a) return null;
  const s = S();
  if (a.k === 'sleep') {
    // sin cama: duerme en el suelo de un dormitorio (o donde se pueda), no en una sala de trabajo
    const r = (p.bed && BK.room(p.bed)) || firstRoom(['dorm_prov', 'dormitorio', 'enfermeria']) || commons(); if (!r) return null;
    const i = s.people.filter((q) => q.bed === r.id).indexOf(p);
    return { r, kind: 'sleep', x: BK.CX(r.col) + 46 + ((i < 0 ? s.people.indexOf(p) : i) % Math.max(1, r.w * 2)) * 40 };
  }
  if (a.k === 'surface') return { r: { id: 'surface', lvl: -1, col: 0, w: 2 }, kind: 'out', x: BK.CX(2) + 30 + (hash(p.id) % 60), st: 'idle' };
  const r = a.r && BK.room(a.r);
  if (a.k === 'patient' && r) return { r, kind: 'patient', x: BK.CX(r.col) + 50 + (s.people.indexOf(p) % 2) * 92 };
  if (a.k === 'work' && r) { const i = s.people.filter((q) => q.room === r.id).indexOf(p), n = BK.slots(r) || 1; return { r, kind: 'work', x: BK.CX(r.col) + ((i + 1) * r.w * BK.G.CW) / (n + 1) }; }
  if (a.k === 'help' && r) { p._help = r.id; const n = BK.slots(r) || 1; return { r, kind: 'work', x: BK.CX(r.col) + ((n + 0.5) * r.w * BK.G.CW) / (n + 1.5) - 10 }; }
  if (!r) return null;
  if (a.x == null) a.x = freeX(r, p);
  return { r, kind: a.k === 'wander' ? 'idle' : 'life:' + a.k, x: a.x, st: a.k === 'leisure' && a.pose === 'work' ? 'work' : 'idle' };
};

/* ---------- postura visible de cada actividad (la consulta world.js) ---------- */
BK.lifePose = (p) => {
  const a = p._act; if (!a || p.path.length) return null;
  const e = emoNow(p), rm = a.r && BK.room(a.r), sitOk = seated(rm);
  if (a.k === 'eat') return { pose: sitOk ? 'sit' : 'stand', work: 'eat', emo: e };
  if (a.k === 'celebrate') return { pose: 'cheer', emo: 'joy' };
  if (a.k === 'visit') return { pose: 'comfort', emo: e, face: a.with };
  if (a.k === 'talk' || a.k === 'gather' || a.k === 'chess') {
    const tk = a.tk, sp = tk && tk.lines[Math.min(tk.i, tk.lines.length - 1)];
    const speaking = sp && sp[0] === p.id && a.pose !== 'sit';
    return { pose: speaking ? 'talk' : a.pose === 'sit' && !sitOk ? 'stand' : a.pose || 'stand', work: a.k === 'chess' ? null : undefined, emo: tk && tk.angry ? 'anger' : e, face: a.with || (tk && tk.ids.find((x) => x !== p.id)) };
  }
  if (a.k === 'leisure') return { pose: a.pose === 'sit' && !sitOk ? 'stand' : a.pose || 'stand', work: a.work, emo: e };
  if (a.k === 'alone') return { pose: a.pose === 'sit' && !sitOk ? 'stand' : a.pose || 'stand', emo: e || 'sad' };
  if (a.k === 'help') return { pose: 'work', work: BK.WORKSTYLE ? BK.WORKSTYLE[(BK.room(a.r) || {}).type] : null, emo: e };
  return { emo: e };
};

/* ---------- bucle: cada persona revisa su actividad ---------- */
let acc = 0;
function tick(dtMin) {
  const s = S(); if (!s) return;
  const t = s.time;
  for (const p of s.people) {
    if (p.away || p.leaving || p.returning) { p._act = null; continue; }
    if (p.quarantine > t) { p._act = null; continue; }
    const n = p.needs; if (n.social == null) n.social = 60;
    const a = p._act;
    // interrupciones: sueño, hambre o salud urgentes, comienzo de la noche propia
    // una conversación no empieza a contar hasta que los dos han llegado (si no, se agota caminando)
    if (a && a.tk && !a.tk.done && a.tk.i === 0 && a.tk.t === 0 && t - (a.since || t) < 60 && a.tk.ids.some((id) => { const q = BK.person(id); return q && q.path.length; })) a.until = Math.max(a.until, t + 12);
    let redo = !a || t >= a.until;
    if (a && !redo) {
      if ((n.salud < 45 || (p.inf && (p.inf.care === 'treat' || p.inf.bound))) && a.k !== 'patient' && firstRoom(['enfermeria'])) redo = true;
      else if ((n.hambre < 22 && s.res.food > 0.5 && a.k !== 'eat') || (n.sueno < 10 && a.k !== 'sleep')) redo = true;
      else if (a.k !== 'sleep' && a.k !== 'chess' && inSleep(p.id, t) && !busy(p)) redo = true;
      else if (a.k === 'sleep' && !inSleep(p.id, t) && n.sueno > 70) redo = true;
      else if (a.k === 'work' && !shift(p.id, t)) redo = true;
      else if (a.with && !BK.person(a.with)) redo = true;
      else if ((a.k === 'talk' || a.k === 'visit' || a.k === 'chess') && a.tk && a.tk.done && t - a.since > 8) redo = true;
    }
    if (redo) { endAct(p); decide(p); p._goal = null; }
  }
  // efectos de lo que hace cada cual (por hora de juego)
  const h = dtMin / 60;
  for (const p of s.people) {
    const a = p._act; if (!a || p.away) continue;
    const n = p.needs, pe = pers(p.id), here = !p.path.length;
    if (a.k === 'eat' && here && s.res.food > 0.5) n.hambre = clamp(n.hambre + 85 * h, 0, 90);
    const social = ['talk', 'gather', 'chess', 'visit', 'celebrate'].includes(a.k) && here, nearWork = (a.k === 'help' || a.k === 'work') && here;
    n.social = clamp(n.social + (social ? 34 : nearWork ? 2 : a.k === 'sleep' ? 0 : -(3 + Math.max(0, pe.soc) * 1.2)) * h, 0, 100);
    if (social) n.estres = clamp(n.estres - (1.2 + Math.max(0, pe.soc) * 0.6) * h, 0, 100);
    if (a.k === 'leisure' && here) { n.estres = clamp(n.estres - (1.4 + (a.pref ? 1.2 : 0)) * h, 0, 100); n.moral = clamp(n.moral + 0.8 * h, 0, 100); }
    if (a.k === 'alone' && here) n.estres = clamp(n.estres - (pe.sol > 0 ? 2.5 : 0.5) * h, 0, 100);
    if (a.k === 'surface' && here) n.estres = clamp(n.estres - 4 * h, 0, 100);
    if (a.k === 'work' && here) n.estres = clamp(n.estres + Math.max(0, 0.6 - pe.dil * 0.3) * h, 0, 100);
    if (n.social < 20) n.moral = clamp(n.moral - 1.2 * h, 0, 100);
  }
  // Lucía: «Miedo paralizante cuando Mateo no está» (data.js)
  const m = BK.person('mateo'), l = BK.person('lucia');
  if (m && l && !l.away && (m.away || (m._act && m._act.k === 'surface' && m.lvl < 0))) { l.needs.estres = clamp(l.needs.estres + 12 * h, 0, 100); feel(l, 'fear', 20); if (Math.random() < 0.02 && !l._say) say(l, pick(LINES.surfaceL)); }
  // relaciones que crecen con el roce diario
  for (const tk of talks) if (!tk.done && tk.ids.length >= 2) {
    const [x, y] = tk.ids, px = BK.person(x), py = BK.person(y);
    if (!px || !py || px.path.length || py.path.length) continue;
    if (tk.angry) addRel(x, y, -6 * h); else addRel(x, y, (0.5 + compat(x, y)) * h * (tk.k === 'gather' ? 0.5 : 1));
  }
}
function endAct(p) {
  const a = p._act; if (!a) return;
  if (a.k === 'visit' && a.with) { const o = BK.person(a.with); if (o) { o.needs.moral = clamp(o.needs.moral + 8, 0, 100); o.needs.estres = clamp(o.needs.estres - 5, 0, 100); addRel(p.id, o.id, 3); } }
  if (a.k === 'help' && a.r) { const ws = BK.workers(BK.room(a.r) || { id: -1 }); for (const w of ws) addRel(p.id, w.id, 2); if (Math.random() < 0.2 && BK.psychNote) BK.psychNote(p.id, `Echa una mano en ${CAT()[(BK.room(a.r) || {}).type] ? CAT()[BK.room(a.r).type].n : 'el refugio'}.`); }
  if (a.k === 'surface' && p.id === 'mateo') { const l = BK.person('lucia'); if (l) feel(l, 'joy', 25); }
  p._act = null; p._help = null;
}

/* frases en curso: avanzan en tiempo real (más rápido a ▶▶) */
BK.lifeFrame = (dtReal) => {
  const s = S(); if (!s || !s.speed) return;
  const k = s.speed === 2 ? 1.6 : 1;
  for (const tk of talks) {
    if (tk.done) continue;
    // espera a que estén cerca
    const ps = tk.ids.map((id) => BK.person(id)).filter(Boolean);
    if (ps.some((q) => !q._act || q._act.tk !== tk)) { if (tk.k !== 'gather' || !ps.some((q) => q._act && q._act.tk === tk)) { tk.done = true; continue; } }
    if (ps.filter((q) => q._act && q._act.tk === tk).some((q) => q.path.length)) continue;
    tk.t += dtReal * k;
    if (tk.t > 3.4) {
      tk.t = 0; tk.i++;
      const cur = tk.lines[tk.i];
      if (cur && cur[0] === '!argue') { tk.angry = true; argue(ps[0], ps[1]); tk.i++; }
      else if (cur && cur[0] === '!worry') { for (const q of ps) { q.needs.estres = clamp(q.needs.estres + 3, 0, 100); feel(q, 'fear', 25); } tk.i++; }
      else if (cur && cur[0] === '!comfort') { for (const q of ps) q.needs.estres = clamp(q.needs.estres - 4, 0, 100); addRel(ps[0].id, ps[1].id, 2); tk.i++; }
      else if (cur && cur[0] === '!warm') { for (const q of ps) feel(q, 'joy', 25); tk.i++; }
      if (tk.i >= tk.lines.length) {
        if (tk.k === 'gather' && ps.filter((q) => q._act && q._act.tk === tk).length >= 2 && tk.lines.length < 10) { const sp = pick(ps.filter((q) => q._act && q._act.tk === tk)); tk.lines.push([sp.id, pick(LINES.group)]); }
        else if (tk.k === 'chess') tk.lines.push([pick(tk.ids), pick(LINES.chess)]);
        else tk.done = true;
      }
    }
  }
  for (let i = talks.length - 1; i >= 0; i--) if (talks[i].done) talks.splice(i, 1);
  for (const p of s.people) if (p._say) { p._say.t -= dtReal * k; if (p._say.t <= 0) p._say = null; }
};
function argue(a, b) {
  if (!a || !b) return;
  feel(a, 'anger', 60); feel(b, 'anger', 60);
  addRel(a.id, b.id, -4 - Math.random() * 4);
  a.needs.estres = clamp(a.needs.estres + 8, 0, 100); b.needs.estres = clamp(b.needs.estres + 8, 0, 100);
  if (BK.psychNote && Math.random() < 0.5) { BK.psychNote(a.id, `Discute con ${nm(b.id)}.`); BK.psychNote(b.id, `Discute con ${nm(a.id)}.`); }
  // quien cuida de los demás y está cerca intenta calmar las cosas
  const med = present().find((q) => q !== a && q !== b && pers(q.id).care >= 2 && q.lvl === a.lvl && Math.abs(q.x - a.x) < 200 && free(q));
  if (med) { say(med, pick(['Ya basta, los dos.', 'Calma. Así no arreglamos nada.', 'Hablemos con calma.'])); addRel(a.id, b.id, 2); }
}

/* lo que leemos en lo que pasa: lo que provoca celebraciones, miedo, preocupación o nuevas costumbres */
function celebrate(why) {
  const s = S(); if (!s) return;
  for (const p of present()) {
    if (!awake(p) || p._act.k === 'work' && Math.random() < 0.5) { feel(p, 'joy', 90); continue; }
    feel(p, 'joy', 120); p.needs.moral = clamp(p.needs.moral + 4, 0, 100);
    if (free(p) && Math.random() < 0.6) { endAct(p); setAct(p, { k: 'celebrate', r: (BK.grid.roomAt(p.lvl, BK.colOf(p.x)) || commons() || {}).id, x: p.x, until: s.time + rnd(10, 20) }); if (Math.random() < 0.5) say(p, pick(LINES.celebrate)); }
  }
  if (why) news(why.kind, why.x);
}
BK.lifeCelebrate = celebrate;
BK.on('research-done', (id) => celebrate({ kind: 'research', x: BK.RESEARCH[id] ? BK.RESEARCH[id].n : id }));
BK.on('expedition-result', ({ m, out }) => { if (out === 'ok') celebrate({ kind: 'expedition', x: m.n }); else news('expedition', m.n); });
BK.on('arrival-end', (d) => { if (d && d.choice && d.choice !== 'reject' && d.e) { news('arrival', d.e.people.map(nm).join(' y ')); for (const p of present()) if (pers(p.id).anx > 1 && Math.random() < 0.5) feel(p, 'fear', 60); } });
BK.on('attack', (res) => {
  news('attack', '');
  for (const p of present()) {
    p.fearUntil = S().time + 2 * DAY + Math.random() * DAY; feel(p, 'fear', 120);
    if (res.hurt && res.hurt.includes(p.id)) scar(p, 'anx', 0.5, 'Desde el asalto, duerme mal y se sobresalta con cualquier ruido.');
  }
});
BK.on('death', ({ id }) => {
  for (const p of present()) {
    if (rel(p.id, id) >= 50) { scar(p, 'sol', 0.4, `La muerte de ${nm(id)} marcó su forma de ser: busca más la soledad.`); feel(p, 'sad', 240); }
    else if (rel(p.id, id) >= 15) feel(p, 'sad', 120);
    if (p._act && p._act.with === id) { endAct(p); }
  }
});
BK.on('step', (dtMin) => { acc += dtMin; if (acc >= 2) { tick(acc); acc = 0; } });
BK.on('load', () => { talks.length = 0; recent = []; for (const k in persCache) delete persCache[k]; });

/* lo que la interfaz puede mostrar: qué hace y por qué */
BK.lifeText = (p) => {
  const a = p._act; if (!a) return null;
  const w = a.with ? nm(a.with) : '', r = a.r && BK.room(a.r), rn = r && CAT()[r.type] ? CAT()[r.type].n : '';
  const pr = a.pref && PREF[p.id];
  return ({
    sleep: 'Duerme', eat: 'Come', work: `Trabaja${rn ? ' en ' + rn : ''}`, talk: `Conversa con ${w}`, chess: `Juega al ajedrez con ${w}`, visit: `Visita a ${w}`,
    gather: 'En la reunión de la tarde', help: `Echa una mano${rn ? ' en ' + rn : ''}`, celebrate: 'Celebra', alone: 'Quiere estar a solas', wander: 'Da una vuelta',
    surface: 'Se escapó a la superficie', patient: 'En la enfermería',
    leisure: pr ? ({ draw: 'Dibuja', archive: 'Ordena papeles', garden: 'Cuida las plantas', cookfree: 'Cocina algo', study: 'Estudia', radio: 'Escucha la radio', cameras: 'Mira las cámaras', train: 'Entrena', tinker: 'Arregla cosas', patrol: 'Revisa la entrada', toy: 'Juega con su radio' })[pr.act] : 'Tiempo libre'
  })[a.k] || null;
};
BK.LIFE = { PREF, TRAIT_AX, PSYCH_AX, LINES, sleepWindow };
})();
