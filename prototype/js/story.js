/* BUNKAAR — motor narrativo.
   Sistemas separados en un solo archivo, cada uno con su sección:
   · condiciones (consultas sobre el estado y las decisiones pasadas)
   · consecuencias (efectos permanentes sobre el mundo)
   · crónica y registro de decisiones (persistentes)
   · campaña por bloques → misiones → objetivos → decisión
   · acontecimientos (llegadas, episodios personales, sucesos del refugio)
   · relaciones, confianza, descubrimiento progresivo y evolución psicológica
   · muerte permanente y sus consecuencias humanas
   · amenazas, accidentes, enfermedad y abandono
   El contenido (bloques y acontecimientos) vive en js/content/*.js y se registra con
   BK.registerBlock / BK.registerEvent: añadir un bloque no requiere tocar este motor. */
{
const BK = window.BK, CAT = BK.CATALOG, P = BK.PERSON;
const S = () => BK.S, ST = () => BK.S.story;
const nm = (id) => (P[id] ? P[id].name : id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DAY = 1440;

/* ======================= registros de contenido ======================= */
BK.BLOCKS = [];
BK.registerBlock = (b) => { BK.BLOCKS.push(b); BK.BLOCKS.sort((x, y) => (x.order ?? 99) - (y.order ?? 99)); };
BK.STORY_EVENTS = {};
BK.registerEvent = (e) => { BK.STORY_EVENTS[e.id] = e; };
const block = (id) => BK.BLOCKS.find((b) => b.id === id);
const missionDef = (id) => { for (const b of BK.BLOCKS) for (const m of b.missions) if (m.id === id) return { b, m }; return null; };

/* ======================= estado narrativo ======================= */
function initStory() {
  const s = S();
  s.story = Object.assign({
    blocks: {}, missions: {}, decisions: {}, chronicle: [], counters: {},
    events: { done: {}, queue: [], arrival: null }, rel: {}, trust: {}, know: {}, psych: {}, low: {},
    world: { threat: BK.THREAT.start, places: { refugio: true }, communities: {}, lastAttackDay: 0 },
    guide: true, hourAcc: 0
  }, s.story || {});
  for (const p of s.people) personJoined(p, true);
  checkKnowledge(true);
}
BK.on('new-game', () => { initStory(); chron('story', 'Día 1. Tomasz enciende la luz de un búnker abandonado. Seis personas y muy poco más.'); });
BK.on('load', () => {
  if (!S().story) initStory();
  // 15/12/2026: Irene es fundadora. En partidas guardadas antes del cambio entra al cargar, salvo que
  // el jugador la rechazara en la antigua misión 5 o haya muerto (se respeta lo que ya pasó).
  const di = S().story.decisions.llegada_irene;
  if (!BK.person('irene') && !S().fallen.some((f) => f.id === 'irene') && !(di && di.choice === 'reject')) {
    const ar = S().story.events.arrival; if (ar && ar.id === 'irene') S().story.events.arrival = null;
    S().story.events.queue = S().story.events.queue.filter((id) => id !== 'irene');
    BK.addPerson('irene');
  }
  for (const id of [...S().story.events.queue]) if (id.startsWith('quiere_irse:')) defineLeave(id.split(':')[1]);
  // los acontecimientos de infección y del mundo se vuelven a definir en sus propios módulos al cargar
  S().story.events.queue = S().story.events.queue.filter((id) => BK.STORY_EVENTS[id] || /^(infeccion|crisis|mundo):/.test(id));
});

/* ======================= crónica y decisiones ======================= */
function chron(kind, text, extra) { const e = { t: S().time, kind, text, ...extra }; ST().chronicle.unshift(e); BK.emit('chronicle', e); return e; }
BK.chron = chron;
function decide(id, choice, label, extra) {
  ST().decisions[id] = { choice, label, t: S().time, ...extra };
  chron('decision', label, { decision: id, choice });
}
BK.decide = decide;
BK.decision = (id) => ST().decisions[id] || null;

/* contadores de acciones del jugador (para objetivos de aprendizaje y de campaña) */
const count = (k, n = 1) => { const c = ST().counters; c[k] = (c[k] || 0) + n; };
BK.count = count;
const COUNT_EVENTS = ['cam', 'res-open', 'assigned', 'upgrade-started', 'dig-started', 'archive-open', 'research-started', 'map-open', 'rel-open'];
for (const ev of COUNT_EVENTS) BK.on(ev, () => S() && S().story && count(ev));
BK.on('build-placed', (r) => { count('build-placed'); count('build-placed:' + r.type); });
BK.on('speed', (s) => { if (s === 2) count('speed-fast'); if (s === 0) count('speed-pause'); });
BK.on('expedition-sent', ({ m }) => { count('expedition-sent'); count('expedition-sent:' + m.id); });

/* ======================= condiciones ======================= */
const present = (id) => S().people.some((p) => p.id === id);
const inside = (id) => S().people.some((p) => p.id === id && !p.away);
const dead = (id) => S().fallen.some((f) => f.id === id);
const gone = (id) => (S().gone || []).some((g) => g.id === id);
const days = () => S().time / DAY;
const builtAny = (t) => (Array.isArray(t) ? t : [t]).some((x) => S().rooms.some((r) => r.type === x && r.state !== 'build'));
function cond(c, ctx = {}) {
  if (c == null) return true;
  if (Array.isArray(c)) return c.every((x) => cond(x, ctx));
  const s = S(), st = ST();
  if (c.any) return c.any.some((x) => cond(x, ctx));
  if (c.not) return !cond(c.not, ctx);
  if (c.pop != null) return s.people.length >= c.pop;
  if (c.shelter != null) return (s.level || 1) >= c.shelter;
  if (c.roomsOk != null) return s.rooms.filter((r) => r.state === 'ok' && !CAT[r.type].connector).length >= c.roomsOk;
  if (c.tierCount) return s.rooms.filter((r) => r.tier >= c.tierCount[0] && !CAT[r.type].connector).length >= c.tierCount[1];
  if (c.researchCount != null) return s.research.done.length >= c.researchCount;
  if (c.built) return builtAny(c.built);
  if (c.placed) return s.rooms.some((r) => r.type === c.placed);
  if (c.builtCount) return s.rooms.filter((r) => r.type === c.builtCount[0] && r.state !== 'build').length >= c.builtCount[1];
  if (c.tier) return s.rooms.some((r) => r.type === c.tier[0] && r.tier >= c.tier[1]);
  if (c.staffed) return s.rooms.some((r) => r.type === c.staffed && r.state !== 'build' && BK.workers(r).length > 0);
  if (c.research) return s.research.done.includes(c.research);
  if (c.item) return (s.items[Array.isArray(c.item) ? c.item[0] : c.item] || 0) >= (Array.isArray(c.item) ? c.item[1] : c.qty || 1);
  if (c.res) return Object.entries(c.res).every(([k, v]) => (s.res[k] || 0) >= v);
  if (c.flag) return !!s.flags[c.flag];
  if (c.noFlag) return !s.flags[c.noFlag];
  if (c.decision) { const [id, ch] = Array.isArray(c.decision) ? c.decision : [c.decision]; const d = st.decisions[id]; return !!d && (ch == null || d.choice === ch || (Array.isArray(ch) && ch.includes(d.choice))); }
  if (c.noDecision) return !st.decisions[c.noDecision];
  if (c.blockDone) return (st.blocks[c.blockDone] || {}).state === 'done';
  if (c.blockActive) return (st.blocks[c.blockActive] || {}).state === 'active';
  if (c.missionDone) return ['done', 'skipped'].includes((st.missions[c.missionDone] || {}).state);
  if (c.missionFailed) return (st.missions[c.missionFailed] || {}).state === 'failed';
  if (c.expedition) return (s.expeditions.done[c.expedition] || 0) >= 1;
  if (c.expeditions != null) return s.stats.expeditions >= c.expeditions;
  if (c.expeditionSent) return (s.expeditions.sent[c.expeditionSent] || 0) >= 1;
  if (c.expReturned) return (s.expeditions.sent[c.expReturned] || 0) >= 1 && !s.expeditions.active.some((a) => a.id === c.expReturned);
  if (c.person) return present(c.person);
  if (c.inside) return inside(c.inside);
  if (c.dead) return dead(c.dead);
  if (c.gone) return gone(c.gone);
  if (c.known) return present(c.known) || dead(c.known) || gone(c.known);
  if (c.rel) { const [a, b, min] = c.rel; return rel(a, b) >= min; }
  if (c.relBelow) { const [a, b, max] = c.relBelow; return rel(a, b) <= max; }
  if (c.trust) { const [id, min] = c.trust; return present(id) && trust(id) >= min; }
  if (c.days != null) return days() >= c.days;
  if (c.daysIn) { const [id, n] = c.daysIn; const p = BK.person(id); return !!p && (s.time - p.joined) / DAY >= n; }
  if (c.skill) { const [k, n] = c.skill; return s.people.some((p) => !p.away && P[p.id].skills[k] >= n); }
  if (c.did) { const [k, n] = c.did; const base = (ctx.base || {})[k] || 0; return ((st.counters[k] || 0) - base) >= (n || 1); }
  if (c.counter) { const [k, n] = c.counter; return (st.counters[k] || 0) >= n; }
  if (c.eventDone) return !!st.events.done[c.eventDone];
  if (c.idleMax != null) return s.people.filter((p) => !p.away && !BK.isChild(p.id) && !p.room && !(p.quarantine > s.time)).length <= c.idleMax;
  if (c.deaths != null) return s.stats.deaths >= c.deaths;
  if (c.place) return !!st.world.places[c.place];
  if (c.community) return !!st.world.communities[c.community];
  if (c.hour) { const h = (s.time % DAY) / 60; return h >= c.hour[0] && h < c.hour[1]; }
  console.warn('Condición desconocida', c);
  return false;
}
BK.cond = cond;
const R_N = { food: 'raciones', water: 'agua', mat: 'materiales', med: 'medicamentos', ammo: 'munición', research: 'investigación' };
function condText(c) {
  if (c == null) return '';
  if (c.t) return c.t;
  if (Array.isArray(c)) return c.map(condText).join(' y ');
  if (c.any) return c.any.map(condText).join(' o ');
  if (c.not) return 'No: ' + condText(c.not);
  if (c.pop != null) return `${c.pop} habitantes`;
  if (c.shelter != null) return `Refugio de nivel ${['', 'I', 'II', 'III', 'IV'][c.shelter]}`;
  if (c.roomsOk != null) return `${c.roomsOk} instalaciones terminadas`;
  if (c.tierCount) return `${c.tierCount[1]} instalación${c.tierCount[1] > 1 ? 'es' : ''} mejorada${c.tierCount[1] > 1 ? 's' : ''} a nivel ${['', 'I', 'II', 'III'][c.tierCount[0]]}`;
  if (c.researchCount != null) return `${c.researchCount} investigaciones completadas`;
  if (c.built) return 'Construido: ' + (Array.isArray(c.built) ? c.built : [c.built]).map((b) => CAT[b].n).join(' o ');
  if (c.placed) return 'Obra iniciada: ' + CAT[c.placed].n;
  if (c.builtCount) return `${c.builtCount[1]} × ${CAT[c.builtCount[0]].n}`;
  if (c.tier) return `${CAT[c.tier[0]].n} mejorada a nivel ${['', 'I', 'II', 'III'][c.tier[1]]}`;
  if (c.staffed) return `Alguien trabajando en ${CAT[c.staffed].n}`;
  if (c.research) return 'Investigación: ' + BK.RESEARCH[c.research].n;
  if (c.item) { const id = Array.isArray(c.item) ? c.item[0] : c.item; return `${BK.ITEMS[id].n} ×${Array.isArray(c.item) ? c.item[1] : c.qty || 1}`; }
  if (c.res) return Object.entries(c.res).map(([k, v]) => `${v} ${R_N[k] || k}`).join(', ');
  if (c.flag) return 'Acontecimiento: ' + c.flag;
  if (c.decision) return 'Decisión tomada: ' + (Array.isArray(c.decision) ? c.decision[0] : c.decision);
  if (c.blockDone) return 'Completar el bloque «' + (block(c.blockDone) || { n: c.blockDone }).n + '»';
  if (c.missionDone) return 'Completar la misión «' + ((missionDef(c.missionDone) || { m: { n: c.missionDone } }).m.n) + '»';
  if (c.expedition) return 'Expedición completada: ' + (BK.EXPEDITIONS.find((x) => x.id === c.expedition) || {}).n;
  if (c.expReturned) return 'Regreso de la expedición: ' + (BK.EXPEDITIONS.find((x) => x.id === c.expReturned) || {}).n;
  if (c.expeditionSent) return 'Enviar la expedición: ' + (BK.EXPEDITIONS.find((x) => x.id === c.expeditionSent) || {}).n;
  if (c.person) return `${nm(c.person)} vive en el refugio`;
  if (c.inside) return `${nm(c.inside)} está dentro del refugio`;
  if (c.dead) return `${nm(c.dead)} murió`;
  if (c.rel) return `Relación ${nm(c.rel[0])}–${nm(c.rel[1])} ≥ ${c.rel[2]}`;
  if (c.trust) return `Confianza de ${nm(c.trust[0])} ≥ ${c.trust[1]}`;
  if (c.days != null) return `Día ${Math.floor(c.days) + 1}`;
  if (c.daysIn) return `${nm(c.daysIn[0])}: ${c.daysIn[1]} días en el refugio`;
  if (c.skill) return `Alguien con ${({ medicina: 'Medicina', ingenieria: 'Ingeniería', combate: 'Combate', investigacion: 'Investigación', liderazgo: 'Liderazgo', negociacion: 'Negociación', exploracion: 'Exploración', inteligencia: 'Inteligencia' })[c.skill[0]]} ≥ ${c.skill[1]}`;
  if (c.idleMax != null) return c.idleMax ? `Como mucho ${c.idleMax} adulto(s) sin puesto` : 'Ningún adulto sin puesto';
  if (c.place) return 'Lugar descubierto: ' + (BK.MAP_PLACES[c.place] || { n: c.place }).n;
  if (c.eventDone) return 'Acontecimiento resuelto';
  return 'Condición';
}
BK.condText = condText;

/* ======================= consecuencias ======================= */
function apply(list, ctx = {}) {
  const out = [];
  for (const e of list || []) {
    const s = S(), st = ST();
    if (e.res) for (const [k, v] of Object.entries(e.res)) { s.res[k] = Math.max(0, (s.res[k] || 0) + v); out.push(`${v > 0 ? '+' : ''}${v} ${R_N[k] || k}`); }
    if (e.item) { const [id, q] = e.item; s.items[id] = Math.max(0, (s.items[id] || 0) + q); out.push(`${q > 0 ? '+' : ''}${q} ${BK.ITEMS[id].n}`); }
    if (e.flag) s.flags[e.flag] = e.value ?? true;
    if (e.unflag) delete s.flags[e.unflag];
    if (e.addPerson) for (const id of [].concat(e.addPerson)) { if (BK.addPerson(id, e.quarantine)) { out.push(`Se une: ${nm(id)}`); if (e.trustStart != null) st.trust[id] = e.trustStart; } }
    if (e.kill) { const [id, cause] = e.kill; if (present(id)) { BK.die(id, cause || 'en circunstancias que nadie quiere recordar', { kind: 'historia', byDecision: !!ctx.byDecision }); out.push(`Muere: ${nm(id)}`); } }
    if (e.leave) { const [id, why] = e.leave; if (present(id)) { BK.leave(id, why); out.push(`Se marcha: ${nm(id)}`); } }
    if (e.rel) { const [a, b, d] = e.rel; addRel(a, b, d); out.push(`Relación ${nm(a)}–${nm(b)} ${d > 0 ? '+' : ''}${d}`); }
    if (e.trust) { const [id, d] = e.trust; if (id === '*') for (const p of s.people) addTrust(p.id, d); else addTrust(id, d); out.push(`Confianza ${id === '*' ? 'de todos' : 'de ' + nm(id)} ${d > 0 ? '+' : ''}${d}`); }
    if (e.moral) { s._moraleHit = (s._moraleHit || 0) + e.moral; out.push(`Moral ${e.moral > 0 ? '+' : ''}${e.moral}`); }
    if (e.stress) for (const p of s.people) p.needs.estres = clamp(p.needs.estres + e.stress, 0, 100);
    if (e.research) { if (!s.research.done.includes(e.research)) { s.research.done.push(e.research); out.push('Investigación obtenida: ' + BK.RESEARCH[e.research].n); } }
    if (e.place) { st.world.places[e.place] = true; out.push('Nuevo lugar en el mapa: ' + BK.MAP_PLACES[e.place].n); }
    if (e.community) { st.world.communities[e.community.id] = { ...e.community, t: s.time }; out.push('Comunidad descubierta: ' + e.community.n); }
    if (e.threat) { st.world.threat = Math.max(0, st.world.threat + e.threat); out.push(e.threat > 0 ? 'La amenaza exterior aumenta' : 'La amenaza exterior disminuye'); }
    if (e.destroy) { const r = s.rooms.find((x) => x.type === e.destroy && x.state === 'ok'); if (r) { BK.destroyRoom(r.id, e.why || ''); out.push('Destruida: ' + CAT[r.type].n); } }
    if (e.event) queueEvent(e.event);
    if (e.reveal) { const [id, k] = e.reveal; know(id)[k] = true; out.push(`Descubres algo de ${nm(id)}`); }
    if (e.chapter) { const [id, i] = e.chapter; s.flags[`cap_${id}_${i}`] = true; }
    if (e.psych) { const [id, txt] = e.psych; psych(id, txt); }
    if (e.chron) chron(e.kind || 'story', e.chron);
    if (e.say) out.push(e.say);
  }
  BK.changed();
  return out;
}
BK.applyEffects = apply;

/* ======================= relaciones, confianza, conocimiento ======================= */
const rk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
function baseRel(a, b) {
  const ra = (P[a].relations || []).find((r) => r.id === b), rb = (P[b] && (P[b].relations || []).find((r) => r.id === a));
  /* la relación se guarda una sola vez por pareja: si los datos dan un valor distinto a cada lado, se parte de la media */
  return ra && rb ? (ra.v + rb.v) / 2 : ra ? ra.v : rb ? rb.v : 0;
}
function rel(a, b) { if (a === b) return 100; const v = ST().rel[rk(a, b)]; return v == null ? baseRel(a, b) : v; }
function addRel(a, b, d) { if (a === b || !P[a] || !P[b]) return; ST().rel[rk(a, b)] = clamp(rel(a, b) + d, -100, 100); }
BK.rel = rel; BK.addRel = addRel;
BK.relLabel = (v) => (v >= 70 ? 'Vínculo profundo' : v >= 40 ? 'Amistad' : v >= 15 ? 'Cordialidad' : v > -15 ? 'Indiferencia' : v > -40 ? 'Recelo' : v > -70 ? 'Hostilidad' : 'Odio');
function trust(id) { return ST().trust[id] ?? 0; }
function addTrust(id, d) { if (!P[id]) return; const before = trust(id); ST().trust[id] = clamp(before + d, -100, 100); }
BK.trust = trust; BK.addTrust = addTrust;
function know(id) { return (ST().know[id] = ST().know[id] || {}); }
function psych(id, txt) { const l = (ST().psych[id] = ST().psych[id] || []); l.unshift({ t: S().time, txt }); if (l.length > 30) l.length = 30; }
BK.psychLog = (id) => ST().psych[id] || [];
BK.psychNote = psych;

/* Perfil por secciones. Cada sección se descubre con una condición (por defecto, genérica; el personaje puede fijar la suya en data.js con reveal:{clave: condición}). */
BK.PROFILE = [
  { k: 'identity', n: 'Identidad', f: ['appearance', 'clothes', 'voice'], rule: (id) => ({ known: id }) },
  { k: 'personality', n: 'Personalidad', f: ['traits', 'strengths', 'weaknesses'], rule: (id) => ({ daysIn: [id, 1] }) },
  { k: 'values', n: 'Valores y creencias', f: ['values', 'beliefs'], rule: (id) => ({ daysIn: [id, 2] }) },
  { k: 'before', n: 'Antes del colapso', f: ['before'], rule: (id) => ({ trust: [id, 20] }) },
  { k: 'during', n: 'Durante el colapso', f: ['timeline'], rule: (id) => ({ trust: [id, 25] }) },
  { k: 'fears', n: 'Miedos', f: ['fears', 'phobia'], rule: (id) => ({ any: [{ trust: [id, 35] }, { daysIn: [id, 6] }] }) },
  { k: 'goal', n: 'Objetivo personal', f: ['aspiration'], rule: (id) => ({ trust: [id, 40] }) },
  { k: 'conflict', n: 'Conflicto interior', f: ['conflict', 'extreme'], rule: (id) => ({ trust: [id, 50] }) },
  { k: 'secret', n: 'Secreto', f: ['secret'], rule: () => ({ flag: '__nunca__', t: 'Solo se descubre con un acontecimiento' }) }
];
BK.sectionRule = (id, sec) => (P[id].reveal && P[id].reveal[sec.k]) || sec.rule(id);
BK.isKnown = (id, k) => !!know(id)[k];
/* capítulos del arco personal */
BK.chapterRule = (id, i) => {
  const ch = P[id].chapters[i];
  if (ch.cond) return ch.cond;
  if (i === 0) return { known: id };
  if (ch.open) return [{ daysIn: [id, 2 * i] }, { trust: [id, 20 + 15 * i] }];
  return { flag: `cap_${id}_${i}`, t: 'Un acontecimiento de campaña aún no escrito' };
};
function checkKnowledge(silent) {
  for (const p of S().people) {
    const k = know(p.id), d = P[p.id], found = [];
    for (const sec of BK.PROFILE) if (!k[sec.k] && cond(BK.sectionRule(p.id, sec))) { k[sec.k] = true; if (sec.k !== 'identity') found.push(sec.n); }
    if (found.length && !silent) BK.emit('discover', { id: p.id, what: found.join(', ') });
    (d.chapters || []).forEach((ch, i) => {
      const key = 'cap' + i;
      if (!k[key] && cond(BK.chapterRule(p.id, i))) { k[key] = true; if (i > 0 && !silent) { chron('personal', `Nuevo capítulo de ${d.name}: «${ch.t}».`, { who: p.id }); BK.emit('chapter', { id: p.id, i }); } }
    });
  }
}
function personJoined(p, silent) {
  const st = ST();
  if (st.trust[p.id] == null) st.trust[p.id] = p.founder ? 35 : 10;
  know(p.id).identity = true; know(p.id).cap0 = true;
  if (!silent) psych(p.id, 'Llega al refugio.');
  else if (!(st.psych[p.id] || []).length) psych(p.id, p.founder ? 'Fundador del refugio.' : 'En el refugio.');
}
BK.on('person-added', (p) => { if (S().story) personJoined(p); });

/* ======================= campaña ======================= */
function bstate(id) { return (ST().blocks[id] = ST().blocks[id] || { state: 'locked' }); }
function mstate(id) { return (ST().missions[id] = ST().missions[id] || { state: 'locked' }); }
BK.blockState = (id) => bstate(id);
BK.missionState = (id) => mstate(id);
BK.missionReqs = (b, m, i) => m.requires || (i > 0 ? { missionDone: b.missions[i - 1].id } : null);
const finished = (st) => ['done', 'skipped', 'failed'].includes(st);
let busy = false, again = false;
function updateCampaign() {
  if (busy) { again = true; return; }
  busy = true;
  try { updateCampaignInner(); } finally { busy = false; }
  if (again) { again = false; updateCampaign(); }
}
function updateCampaignInner() {
  for (const b of BK.BLOCKS) {
    const bs = bstate(b.id);
    if (bs.state === 'locked' && cond(b.unlock)) {
      bs.state = 'active'; bs.started = S().time;
      chron('block', `Comienza el bloque «${b.n}».`, { block: b.id });
      apply(b.onStart);
      BK.emit('block-start', b);
    }
    if (bs.state !== 'active') continue;
    b.missions.forEach((m, i) => {
      const ms = mstate(m.id);
      if (ms.state === 'locked' && cond(BK.missionReqs(b, m, i))) {
        ms.state = 'active'; ms.started = S().time; ms.base = { ...ST().counters };
        apply(m.onStart);
        BK.emit('mission-start', m);
      }
      if (ms.state === 'active') {
        const lost = (m.needsAlive || []).find((id) => dead(id) || gone(id));
        if (lost) {
          ms.state = 'failed'; ms.end = S().time;
          const fx = apply(m.onFail);
          chron('failed', `Misión «${m.n}» imposible: ${nm(lost)} ya no está.`, { mission: m.id, fx });
          BK.emit('mission-failed', { m, who: lost, fx });
          return;
        }
        if ((m.objectives || []).every((o) => cond(o.cond, ms)) && !ms.pendingDecision) {
          if (m.decision) { ms.pendingDecision = true; BK.emit('decision', { m, b }); }
          else completeMission(m, null);
        }
      }
    });
    if (b.missions.every((m) => finished(mstate(m.id).state) || m.optional) && cond(b.complete)) {
      bs.state = 'done'; bs.end = S().time;
      const fx = apply(b.rewards);
      chron('block', `Bloque completado: «${b.n}». ${b.consequences || ''}`, { block: b.id, fx });
      BK.emit('block-done', { b, fx });
    }
  }
}
function completeMission(m, opt) {
  const ms = mstate(m.id);
  ms.state = 'done'; ms.end = S().time; ms.pendingDecision = false;
  const fx = apply(m.onDone, { byDecision: true });
  if (opt) fx.push(...apply(opt.effects, { byDecision: true }));
  chron('mission', `Misión completada: «${m.n}».${opt ? ' Decisión: ' + opt.t + '.' : ''}`, { mission: m.id, fx });
  BK.emit('mission-done', { m, opt, fx });
  updateCampaign();
}
BK.chooseMission = (mid, optId) => {
  const d = missionDef(mid); if (!d) return BK.fail('Misión desconocida.');
  const ms = mstate(mid); if (!ms.pendingDecision) return BK.fail('No hay ninguna decisión pendiente.');
  const opt = d.m.decision.options.find((o) => o.id === optId);
  if (!opt || (opt.cond && !cond(opt.cond))) return BK.fail('Esa opción no está disponible.');
  decide(d.m.decision.id, opt.id, `${d.m.decision.q} → ${opt.t}`, { mission: mid });
  completeMission(d.m, opt);
  return { ok: true };
};
BK.pendingDecisions = () => { const out = []; for (const b of BK.BLOCKS) for (const m of b.missions) if (mstate(m.id).pendingDecision) out.push({ b, m }); return out; };
BK.activeMissions = () => { const out = []; for (const b of BK.BLOCKS) if (bstate(b.id).state === 'active') for (const m of b.missions) if (mstate(m.id).state === 'active') out.push({ b, m, ms: mstate(m.id) }); return out; };
BK.objectiveOk = (o, m) => cond(o.cond, mstate(m.id));
/* guía (tutorial): las misiones guiadas pueden omitirse; la historia continúa */
BK.skipGuide = () => {
  ST().guide = false;
  for (const b of BK.BLOCKS) for (const m of b.missions) if (m.guide && !finished(mstate(m.id).state)) { const ms = mstate(m.id); ms.state = 'skipped'; ms.end = S().time; apply(m.onDone); }
  chron('system', 'Tutorial omitido.');
  updateCampaign(); BK.changed();
};
BK.restartGuide = () => { ST().guide = true; BK.changed(); };

/* ======================= acontecimientos ======================= */
function queueEvent(id) {
  const e = BK.STORY_EVENTS[id], st = ST();
  if (!e || st.events.done[id] || st.events.queue.includes(id) || (st.events.arrival && st.events.arrival.id === id)) return;
  if (e.kind === 'arrival') {
    if (st.events.arrival) { st.events.queue.push(id); return; }
    if (e.people.some((p) => present(p) || dead(p) || gone(p))) { st.events.done[id] = 'imposible'; return; }
    /* v0.6: sin plazo. Quien llega espera en la puerta hasta que el director decide */
    st.events.arrival = { id, deadline: null, since: S().time, investigated: false };
    chron('arrive', e.title + '.', { event: id });
    BK.emit('arrival', e);
  } else { st.events.queue.push(id); BK.emit('story-event', e); }
  BK.changed();
}
BK.queueEvent = queueEvent;
function checkEvents() {
  const st = ST();
  if (st.events.arrival == null) {
    const qa = st.events.queue.find((id) => BK.STORY_EVENTS[id].kind === 'arrival');
    if (qa) { st.events.queue = st.events.queue.filter((x) => x !== qa); queueEvent(qa); }
  }
  for (const e of Object.values(BK.STORY_EVENTS)) {
    if (e.manual || st.events.done[e.id] || st.events.queue.includes(e.id) || (st.events.arrival && st.events.arrival.id === e.id)) continue;
    if (e.when && cond(e.when)) {
      /* llegadas espaciadas: varios días entre una y otra, con margen variable */
      if (e.kind === 'arrival' && (st.events.arrival || S().time - (st._lastArrival || -1e9) < (st._arrGap || 240))) continue;
      queueEvent(e.id);
    }
  }
  const a = st.events.arrival;
  if (a && a.deadline != null && !a.timed) a.deadline = null; // partidas antiguas: se quita el plazo
  if (a && a.deadline != null && S().time > a.deadline) {
    const e = BK.STORY_EVENTS[a.id];
    st.events.done[a.id] = 'perdida'; st.events.arrival = null; st._lastArrival = S().time;
    S()._moraleHit = (S()._moraleHit || 0) - 8;
    decide('llegada_' + a.id, 'perdida', `${e.title} → No se decidió a tiempo: los infectados llegaron antes.`);
    apply(e.on && e.on.perdida);
    BK.emit('arrival-end'); BK.changed();
  }
}
BK.eventQueue = () => ST().events.queue.map((id) => BK.STORY_EVENTS[id]).filter((e) => e && e.kind !== 'arrival');
BK.resolveEvent = (id, choiceId) => {
  const e = BK.STORY_EVENTS[id], st = ST();
  if (!st.events.queue.includes(id)) return BK.fail('Ese acontecimiento ya no está pendiente.');
  let opt = null;
  if (e.choices) {
    opt = e.choices.find((c) => c.id === choiceId);
    if (!opt || (opt.cond && !cond(opt.cond))) return BK.fail('Opción no disponible.');
  }
  st.events.queue = st.events.queue.filter((x) => x !== id);
  st.events.done[id] = opt ? opt.id : 'visto';
  let fx = apply(e.effects, { byDecision: true });
  if (opt) { fx = fx.concat(apply(opt.effects, { byDecision: true })); if (opt.run) fx = fx.concat(opt.run() || []); decide('ev_' + id, opt.id, `${e.title} → ${opt.t}`, { event: id }); }
  else chron(e.kind === 'episode' ? 'personal' : 'story', e.title + '.', { event: id });
  BK.emit('event-done', { e, opt, fx });
  BK.changed();
  return { ok: true, fx };
};

/* ---------- llegadas: decisión del director ---------- */
BK.arrival = () => { const a = ST().events.arrival; return a && { ...BK.STORY_EVENTS[a.id], st: a }; };
BK.decideArrival = (choice) => {
  const st = ST(), a = st.events.arrival; if (!a) return BK.fail('No hay ninguna llegada pendiente.');
  const e = BK.STORY_EVENTS[a.id];
  if (choice === 'investigate') {
    if (a.investigated) return BK.fail('Ya investigaste.');
    a.investigated = true;
    for (const id of e.people) know(id).investigated = true;
    chron('story', `Se interroga en la puerta a: ${e.people.map(nm).join(', ')}.`, { event: e.id });
    BK.changed(); return { ok: true };
  }
  if (choice === 'quarantine' && !builtAny('esclusa')) return BK.fail('Necesitas una Esclusa de descontaminación.');
  let ids = e.people;
  if (choice === 'split') ids = e.split || ids.slice(0, 1);
  const label = { accept: 'Se les abre la puerta', quarantine: 'Entran con cuarentena', split: `Solo entran ${ids.map(nm).join(' y ')}`, reject: 'Se les cierra la puerta' }[choice];
  if (choice === 'reject') {
    S()._moraleHit = (S()._moraleHit || 0) - 6;
    for (const p of S().people) if (e.people.some((x) => rel(x, p.id) > 20)) addTrust(p.id, -10);
  } else {
    for (const id of ids) {
      BK.addPerson(id, choice === 'quarantine');
      st.trust[id] = 10 + (choice === 'quarantine' ? -5 : 0) + (a.investigated ? -3 : 0) + (choice === 'split' ? -10 : 0);
      if (a.investigated) know(id).investigated = true;
    }
    if (choice === 'split') S()._moraleHit = (S()._moraleHit || 0) - 5;
    if (S().people.length > BK.totalBeds()) BK.log('system', `Hay ${S().people.length} habitantes y solo ${BK.totalBeds()} camas: algunos dormirán en el suelo (moral −).`);
  }
  st.events.done[e.id] = choice; st.events.arrival = null; st._lastArrival = S().time; st._arrGap = (2 + Math.random() * 2.5) * DAY;
  decide('llegada_' + e.id, choice, `${e.title} → ${label}`, { event: e.id, people: e.people });
  const fx = apply(e.on && e.on[choice], { byDecision: true });
  BK.emit('arrival-end', { e, choice, fx }); BK.changed();
  return { ok: true };
};

/* ======================= muerte permanente: consecuencias humanas ======================= */
BK.on('death', ({ id, cause, kind, byDecision, team }) => {
  const s = S(), d = P[id];
  const lines = [];
  for (const o of s.people) {
    const v = rel(id, o.id);
    if (v >= 35) {
      o.grief = s.time + 3 * DAY; o.needs.moral = clamp(o.needs.moral - 20, 0, 100); o.needs.estres = clamp(o.needs.estres + 20, 0, 100);
      psych(o.id, `Duelo por ${d.name}.`); lines.push(`${nm(o.id)} está de duelo`);
      if (v >= 60 && byDecision) { addTrust(o.id, -20); psych(o.id, `Culpa al director de la muerte de ${d.name}.`); lines.push(`${nm(o.id)} te culpa`); }
      if (kind === 'expedicion' && team) for (const t of team) if (t !== id && t !== o.id && present(t)) { addRel(o.id, t, -15); }
    } else if (v <= -40) psych(o.id, `No lamenta la muerte de ${d.name}.`);
  }
  // quienes comparten duelo se acercan
  const grievers = s.people.filter((o) => rel(id, o.id) >= 35);
  for (let i = 0; i < grievers.length; i++) for (let j = i + 1; j < grievers.length; j++) addRel(grievers[i].id, grievers[j].id, 8);
  const unknownChapters = (d.chapters || []).filter((_, i) => !know(id)['cap' + i]).length;
  const unfinished = unknownChapters ? ` Su historia queda inconclusa: ${unknownChapters} capítulo(s) que nunca conocerás.` : '';
  chron('death', `${d.name} ${d.surname || ''} murió ${cause}.${unfinished}`, { who: id, kind });
  ST().lastDeath = { id, cause, lines, unfinished };
  BK.emit('death-aftermath', { id, cause, lines, unfinished });
});
BK.on('left', ({ id, why }) => { for (const o of S().people) if (rel(id, o.id) >= 40) { o.needs.moral = clamp(o.needs.moral - 10, 0, 100); psych(o.id, `${nm(id)} se marchó.`); } chron('left', `${nm(id)} abandonó el refugio. ${why || ''}`, { who: id }); });

/* ======================= dinámica horaria y diaria ======================= */
function hourly() {
  const s = S();
  // relaciones por convivencia y trabajo compartido
  for (const r of s.rooms) {
    const ws = BK.atWork(r);
    for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) if (rel(ws[i].id, ws[j].id) < 60) addRel(ws[i].id, ws[j].id, 0.2);
  }
  // conflictos internos
  const here = s.people.filter((p) => !p.away && p.state !== 'sleep');
  for (let i = 0; i < here.length; i++) for (let j = i + 1; j < here.length; j++) {
    const a = here[i], b = here[j], v = rel(a.id, b.id);
    if (v > -50) continue;
    const stress = (a.needs.estres + b.needs.estres) / 2;
    if (Math.random() < 0.006 * (stress / 50)) fight(a, b);
  }
  // accidentes laborales
  for (const r of s.rooms) if (['taller', 'generador', 'planta', 'armeria'].includes(r.type)) for (const p of BK.atWork(r)) if (Math.random() < 0.0012) {
    p.needs.salud = clamp(p.needs.salud - 30 - Math.random() * 20, 0, 100);
    BK.log('conflict', `Accidente en ${CAT[r.type].n}: <b>${nm(p.id)}</b> está herido.`);
    psych(p.id, `Accidente en ${CAT[r.type].n}.`);
    if (p.needs.salud <= 0) BK.die(p.id, `en un accidente en ${CAT[r.type].n}`, { kind: 'accidente' });
  }
  // enfermedad
  for (const p of s.people) if (p.sick) { if (p.state !== 'patient') p.needs.salud = clamp(p.needs.salud - 1.2, 0, 100); if (p.needs.salud >= 90) { p.sick = false; BK.log('good', `<b>${nm(p.id)}</b> se recuperó.`); } }
  // ataques nocturnos
  const h = (s.time % DAY) / 60, d = Math.floor(s.time / DAY) + 1, w = ST().world;
  if ((h >= 23 || h < 5) && d >= BK.THREAT.firstDay && w.lastAttackDay !== d && Math.random() < BK.THREAT.nightChance * w.threat / 6 * (BK.noiseFactor ? BK.noiseFactor() : 1)) { w.lastAttackDay = d; attack(); }
  checkKnowledge();
}
function fight(a, b) {
  const s = S();
  a.needs.salud = clamp(a.needs.salud - 15 - Math.random() * 25, 0, 100); b.needs.salud = clamp(b.needs.salud - 15 - Math.random() * 25, 0, 100);
  addRel(a.id, b.id, -10); a.needs.estres = clamp(a.needs.estres + 15, 0, 100); b.needs.estres = clamp(b.needs.estres + 15, 0, 100);
  psych(a.id, `Pelea con ${nm(b.id)}.`); psych(b.id, `Pelea con ${nm(a.id)}.`);
  chron('conflict', `Pelea entre ${nm(a.id)} y ${nm(b.id)}.`);
  BK.log('conflict', `<b>${nm(a.id)}</b> y <b>${nm(b.id)}</b> se pelearon. Hay heridos.`);
  for (const p of [a, b]) if (p.needs.salud <= 0) BK.die(p.id, `en una pelea con ${nm(p === a ? b.id : a.id)}`, { kind: 'conflicto' });
  if (s.people.length) BK.emit('fight', { a: a.id, b: b.id });
}
function attack() {
  const s = S(), w = ST().world;
  const noise = BK.noise ? BK.noise() : 0;
  const str = (5 * w.threat + Math.random() * 8 + noise * 1.2) * (BK.D ? BK.D('threat') : 1);
  const guards = s.people.filter((p) => !p.away && p.room && ['defensa', 'armeria'].includes(BK.room(p.room).type));
  const ammo = Math.min(s.res.ammo || 0, 25);
  let def = 3 + guards.reduce((a, p) => a + P[p.id].skills.combate, 0) + s.people.filter((p) => !p.away && !BK.isChild(p.id)).reduce((a, p) => a + P[p.id].skills.combate * 0.25, 0) + ammo / 4 + (builtAny('defensa') ? 14 : 0) + (BK.allyDef ? BK.allyDef() : 0);
  def = (def + (BK.mod ? BK.mod('def') : 0)) * (1 + (BK.mod ? BK.mod('defMult') : 0));
  s.res.ammo = Math.max(0, (s.res.ammo || 0) - ammo);
  const mix = BK.attackMix ? Object.keys(BK.attackMix(w.threat)).map((k) => BK.VARIANTS[k].pl.toLowerCase()) : ['errantes'];
  const res = { str: Math.round(str), def: Math.round(def), hurt: [], dead: [], destroyed: null, ammo, mix, noise };
  if (def < str) {
    const pool = s.people.filter((p) => !p.away);
    const n = Math.min(pool.length, def < str * 0.6 ? 2 : 1);
    for (let i = 0; i < n; i++) { const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; p.needs.salud = clamp(p.needs.salud - 35 - Math.random() * 25, 0, 100); res.hurt.push(p.id); psych(p.id, 'Herido en el asalto nocturno.'); }
    if (Math.random() < 0.25) { const id = res.hurt[0]; if (id) { res.dead.push(id); BK.die(id, 'defendiendo el refugio de un asalto nocturno', { kind: 'ataque' }); } }
    if (str > def * ((BK.mod ? BK.mod('fortify') : 0) ? 2.4 : 1.6)) { const top = s.rooms.filter((r) => r.lvl === 0 && r.state === 'ok' && !CAT[r.type].fixed && !CAT[r.type].connector); if (top.length) { const r = top[Math.floor(Math.random() * top.length)]; res.destroyed = CAT[r.type].n; BK.destroyRoom(r.id, 'Los infectados entraron por la superficie.'); } }
    s._moraleHit = (s._moraleHit || 0) - 8;
    chron('attack', `Asalto nocturno de ${mix.join(' y ')}: rompen las defensas (${res.str} contra ${res.def}).${res.destroyed ? ' Destruida: ' + res.destroyed + '.' : ''}`);
  } else {
    w.threat = Math.max(1, w.threat - 0.4);
    chron('attack', `Asalto nocturno de ${mix.join(' y ')} rechazado (${res.str} contra ${res.def}). Munición gastada: ${ammo}.`);
  }
  BK.emit('attack', res); BK.changed();
}
function daily() {
  const s = S(), w = ST().world, low = ST().low;
  w.threat += BK.THREAT.perDay * (BK.D ? BK.D('threat') : 1) * (1 - (BK.mod ? BK.mod('threat') : 0));
  for (const p of s.people) {
    if (p.away) continue;
    const n = p.needs;
    if (n.moral >= 60 && p.bed) addTrust(p.id, 1.5);
    if (n.moral < 30) addTrust(p.id, -2);
    if (p.room && BK.skillFor(p.id, BK.room(p.room).type) >= 7) addTrust(p.id, 1);
    // abandono
    if (n.moral < 18 && trust(p.id) < 10 && !BK.isChild(p.id)) low[p.id] = (low[p.id] || 0) + 1; else low[p.id] = 0;
    if (low[p.id] >= 2 && !ST().events.queue.includes('quiere_irse:' + p.id)) wantsToLeave(p.id);
    if (Math.random() < 0.08) psych(p.id, n.moral > 65 ? 'Ánimo estable.' : n.moral < 35 ? 'Desanimado.' : 'Aguanta.');
  }
  // enfermedad por hacinamiento
  if (s.people.length > BK.totalBeds() + 2 || s.people.length > BK.air()) {
    const pool = s.people.filter((p) => !p.away && !p.sick);
    if (pool.length && Math.random() < 0.3) { const p = pool[Math.floor(Math.random() * pool.length)]; p.sick = true; BK.log('conflict', `<b>${nm(p.id)}</b> se enfermó. El hacinamiento pasa factura.`); psych(p.id, 'Enferma.'); chron('ill', `${nm(p.id)} enferma por el hacinamiento.`); }
  }
}
function wantsToLeave(id) {
  const eid = defineLeave(id);
  delete ST().events.done[eid];
  queueEvent(eid);
}
function defineLeave(id) {
  const eid = 'quiere_irse:' + id;
  BK.STORY_EVENTS[eid] = {
    id: eid, kind: 'system', manual: true, who: [id], title: `${nm(id)} quiere marcharse`,
    text: `${nm(id)} recogió sus cosas. Lleva días sin dormir bien, sin ánimo y sin fe en cómo se dirige el refugio.`,
    choices: [
      { id: 'dejar', t: 'Dejarle ir', d: 'Se marcha para siempre.', effects: [{ leave: [id, 'Lo dejaste marchar.'] }] },
      { id: 'convencer', t: 'Hablar con calma y pedirle que se quede', d: 'Depende de cuánto confíe en ti.', run: () => { if (Math.random() < 0.35 + trust(id) / 100) { addTrust(id, 8); const p = BK.person(id); if (p) p.needs.moral = 40; ST().low[id] = 0; psych(id, 'Decide quedarse, por ahora.'); return [`${nm(id)} se queda`]; } BK.leave(id, 'No hubo forma de convencerle.'); return [`${nm(id)} se marcha igualmente`]; } }
    ]
  };
  return eid;
}

/* ======================= bucle ======================= */
let acc = 0;
BK.on('step', (dtMin) => {
  const st = ST(); if (!st) return;
  st.hourAcc += dtMin;
  while (st.hourAcc >= 60) { st.hourAcc -= 60; hourly(); }
  acc += dtMin;
  if (acc >= 2) { acc = 0; updateCampaign(); checkEvents(); }
});
BK.on('new-day', daily);
BK.on('change', () => { if (ST()) { updateCampaign(); } });
BK.storyTick = () => { updateCampaign(); checkEvents(); checkKnowledge(); };
/* para que las expediciones descubran lugares */
BK.on('expedition-result', ({ m, out }) => { if (out !== 'fail' && m.place && !ST().world.places[m.place]) { ST().world.places[m.place] = true; chron('map', `Nuevo lugar explorado: ${BK.MAP_PLACES[m.place].n}.`); } });
}
