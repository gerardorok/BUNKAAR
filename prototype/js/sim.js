/* BUNKAAR — simulación: estado de partida, cuadrícula, construcción, economía,
   habitantes, progresión, investigación, misiones, llegadas y guardado.
   No dibuja nada: el render (world.js) y la interfaz (ui.js) leen BK.S y escuchan eventos. */
{
const BK = window.BK, G = BK.G, CAT = BK.CATALOG;
const SAVE_KEY = 'bunkaar.save.v3';

/* ---------- bus de eventos ---------- */
const subs = {};
BK.on = (ev, fn) => (subs[ev] = subs[ev] || []).push(fn);
BK.emit = (ev, d) => (subs[ev] || []).forEach((fn) => { try { fn(d); } catch (e) { console.error(e); } });

/* ---------- utilidades ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PEOPLE = Object.fromEntries(BK.PEOPLE.map((p) => [p.id, p]));
BK.PERSON = PEOPLE;
BK.LY = (l) => G.TOP + l * G.PITCH;                       // y superior de un nivel
BK.FLOOR = (l) => (l < 0 ? G.GROUND - 16 : BK.LY(l) + G.RH - 9);
BK.CX = (c) => G.M + c * G.CW;                            // x izquierda de una columna
BK.colOf = (x) => clamp(Math.floor((x - G.M) / G.CW), 0, G.COLS - 1);
BK.roomRect = (r) => ({ x: BK.CX(r.col) + 3, y: BK.LY(r.lvl), w: r.w * G.CW - 6, h: G.RH });
const ENTRY_COL = 1, GATE_X = 1060;

let S = null;
const key = (l, c) => l * 100 + c;

/* ---------- partida nueva ---------- */
function newGame() {
  const st = BK.START;
  S = BK.S = {
    v: 3, time: st.time, speed: 1,
    res: { ...st.res, research: 0 }, items: {}, flags: {},
    cells: Array.from({ length: G.LEVELS }, () => Array(G.COLS).fill('rock')),
    rooms: [], people: [], jobs: [], log: [], fallen: [],
    expeditions: { done: {}, active: [], sent: {} },
    research: { done: [], active: null, prog: {} },
    stats: { expeditions: 0, research: 0, built: 0, deaths: 0, short: false },
    level: 1, nextId: 1, cam: null, lastDay: 1
  };
  for (const c of G.SEALED.cols) S.cells[G.SEALED.lvl][c] = 'sealed';
  for (const [l, c] of st.dug) S.cells[l][c] = 'dug';
  for (const [type, l, c] of st.rooms) {
    for (let i = 0; i < CAT[type].w; i++) S.cells[l][c + i] = 'dug';
    S.rooms.push({ id: S.nextId++, type, lvl: l, col: c, w: CAT[type].w, tier: 1, state: 'ok' });
  }
  rebuild();
  for (const id of st.people) addPerson(id, null, false, true);
  for (const [pid, type] of Object.entries(st.jobs)) { const r = S.rooms.find((x) => x.type === type); if (r) person(pid).room = r.id; }
  BK.emit('new-game', S);
}
BK.newGame = () => { newGame(); BK.emit('load'); save(); };

/* ---------- ocupación y conectividad ---------- */
let occ = new Map(), reach = new Set();
function rebuild() {
  occ = new Map();
  for (const r of S.rooms) for (let i = 0; i < r.w; i++) occ.set(key(r.lvl, r.col + i), r);
  reach = computeReach();
}
const roomAt = (l, c) => occ.get(key(l, c)) || null;
const walk = (l, c, R) => l >= 0 && l < G.LEVELS && c >= 0 && c < G.COLS && S.cells[l][c] === 'dug' && (!R || !R.has(roomAt(l, c)));
const isConn = (l, c, R) => { const r = roomAt(l, c); return !!(r && (!R || !R.has(r)) && CAT[r.type].connector && r.state !== 'build'); };
function computeReach(removed) {
  const R = removed ? new Set([removed]) : null, seen = new Set(), q = [[0, ENTRY_COL]];
  if (!walk(0, ENTRY_COL, R)) return seen;
  seen.add(key(0, ENTRY_COL));
  while (q.length) {
    const [l, c] = q.shift();
    const nb = [[l, c - 1], [l, c + 1]];
    if (isConn(l, c, R)) { if (isConn(l - 1, c, R)) nb.push([l - 1, c]); if (isConn(l + 1, c, R)) nb.push([l + 1, c]); }
    for (const [a, b] of nb) { const k = key(a, b); if (!seen.has(k) && walk(a, b, R)) { seen.add(k); q.push([a, b]); } }
  }
  return seen;
}
BK.grid = { roomAt, reachable: (l, c) => reach.has(key(l, c)), isConn, rebuild };

/* ---------- requisitos ---------- */
const built = (type) => S.rooms.some((r) => r.type === type && r.state !== 'build');
const countType = (type) => S.rooms.filter((r) => r.type === type).length;
const hasRes = (cost) => Object.entries(cost).every(([k, v]) => (S.res[k] || 0) >= v);
const pay = (cost, f = 1) => Object.entries(cost).forEach(([k, v]) => (S.res[k] -= Math.round(v * f)));
const costTxt = (cost) => Object.entries(cost).map(([k, v]) => `${Math.round(v)} ${({ mat: 'materiales', ammo: 'munición', food: 'raciones', med: 'medicamentos' })[k] || k}`).join(' + ');
BK.costTxt = costTxt;

function reqList(type) {
  const d = CAT[type], out = [];
  for (const q of d.req || []) {
    if (q.item) { const have = S.items[q.item] || 0, free = q.once && S.flags['unlock_' + type]; out.push({ ok: free || have >= q.qty, t: `${BK.ITEMS[q.item].n} ×${q.qty} (tienes ${have})${q.once ? ' · solo la primera vez' : ''}`, item: true }); }
    else out.push({ ok: BK.cond(q), t: BK.condText(q) });
  }
  if (d.slv) out.unshift({ ok: (S.level || 1) >= d.slv, t: BK.condText({ shelter: d.slv }), shelter: d.slv });
  if (d.unique) out.push({ ok: countType(type) === 0, t: 'Solo se puede construir una' });
  return out;
}
BK.typeStatus = (type) => {
  const reqs = reqList(type), unlocked = reqs.every((r) => r.ok);
  return { reqs, unlocked, visible: true, afford: hasRes(CAT[type].cost) };
};
BK.built = built;

/* ---------- validación de ubicaciones ---------- */
BK.canPlace = (type, l, c, ignore) => {
  const d = CAT[type], w = ignore ? ignore.w : d.w;
  if (l < 0 || l >= G.LEVELS) return { ok: false, why: 'Fuera del refugio' };
  if (c < 0 || c + w > G.COLS) return { ok: false, why: 'No cabe en ese espacio' };
  if (d.onlyLvl != null && l !== d.onlyLvl) return { ok: false, why: `Solo en el nivel ${d.onlyLvl + 1}` };
  if (d.minLvl != null && l < d.minLvl) return { ok: false, why: `Debe estar en el nivel ${d.minLvl + 1} o más abajo` };
  for (let i = 0; i < w; i++) {
    const st = S.cells[l][c + i];
    if (st === 'rock' || st === 'sealed') return { ok: false, why: 'Hay roca: excava primero' };
    if (st === 'digging') return { ok: false, why: 'Excavación en curso' };
    const r = roomAt(l, c + i);
    if (r && r !== ignore) return { ok: false, why: 'Ocupado por ' + CAT[r.type].n };
    const linked = d.connector && ((isConn(l - 1, c + i) && reach.has(key(l - 1, c + i))) || (isConn(l + 1, c + i) && reach.has(key(l + 1, c + i))));
    if (!linked && !reach.has(key(l, c + i)) && !(ignore && roomAt(l, c + i) === ignore)) return { ok: false, why: d.connector ? 'Debe ir justo encima o debajo de otra escalera o ascensor, o en una zona conectada' : 'Sin conexión: construye una escalera' };
  }
  return { ok: true };
};
BK.canDig = (l, c, extra) => {
  if (l < 0 || l >= G.LEVELS || c < 0 || c >= G.COLS) return { ok: false, why: 'Fuera del refugio' };
  const st = S.cells[l][c];
  if (st === 'dug' || st === 'digging') return { ok: false, why: 'Ya excavado' };
  if (st === 'sealed' && !S.flags.seccionC) return { ok: false, why: 'Sección C sellada: su apertura depende de la campaña' };
  if (l >= G.DEEP && !S.research.done.includes('perforacion')) return { ok: false, why: 'Requiere «Perforación profunda»' };
  const near = (a, b) => reach.has(key(a, b)) || (extra && extra.has(key(a, b)));
  const side = near(l, c - 1) || near(l, c + 1);
  const vert = (isConn(l - 1, c) && reach.has(key(l - 1, c))) || (isConn(l + 1, c) && reach.has(key(l + 1, c)));
  if (!side && !vert) return { ok: false, why: 'Debe tocar una zona accesible o estar bajo una escalera' };
  return { ok: true };
};
const digCost = (l, c) => (S.cells[l][c] === 'sealed' ? 60 : l >= G.DEEP ? BK.EXCAVATE.deepMat : BK.EXCAVATE.mat);
BK.digCost = (cells) => Math.round(cells.reduce((a, [l, c]) => a + digCost(l, c), 0) * (1 - (BK.mod ? BK.mod('digCost') : 0)));

/* ---------- obras ---------- */
const parallel = () => BK.PARALLEL(S) + (BK.mod ? BK.mod('parallel') : 0);
BK.jobsFree = () => parallel() - S.jobs.length;
function jobGuard() { if (S.jobs.length >= parallel()) return `Máximo ${parallel()} obra(s) a la vez. Cada Taller mecánico operativo añade una cuadrilla (máx. +2).`; return null; }
function addJob(kind, total, data) { S.jobs.push({ id: S.nextId++, kind, t: 0, total, ...data }); }

BK.build = (type, l, c) => {
  const st = BK.typeStatus(type);
  if (!st.unlocked) return fail(st.reqs.filter((r) => !r.ok).map((r) => r.t).join(' · '));
  if (!st.afford) return fail('Recursos insuficientes: ' + costTxt(CAT[type].cost));
  const g = jobGuard(); if (g) return fail(g);
  const p = BK.canPlace(type, l, c); if (!p.ok) return fail(p.why);
  const d = CAT[type];
  pay(d.cost);
  for (const q of d.req || []) if (q.item && !(q.once && S.flags['unlock_' + type])) { S.items[q.item] -= q.qty; if (q.once) S.flags['unlock_' + type] = true; }
  const r = { id: S.nextId++, type, lvl: l, col: c, w: d.w, tier: 1, state: 'build' };
  S.rooms.push(r); rebuild();
  addJob('build', d.time * 60, { room: r.id });
  log('build', `Obra iniciada: <b>${d.n}</b> en el nivel ${l + 1}.`);
  BK.emit('build-placed', r); changed();
  return { ok: true, room: r };
};
BK.dig = (cells) => {
  if (!cells.length) return fail('Selecciona al menos una celda.');
  const g = jobGuard(); if (g) return fail(g);
  const extra = new Set();
  for (const [l, c] of cells) { const v = BK.canDig(l, c, extra); if (!v.ok) return fail(v.why); extra.add(key(l, c)); }
  const cost = BK.digCost(cells);
  if (S.res.mat < cost) return fail(`Faltan materiales: ${cost} necesarios.`);
  S.res.mat -= cost;
  for (const [l, c] of cells) S.cells[l][c] = 'digging';
  const deep = cells.some(([l]) => l >= G.DEEP) ? 1.6 : 1;
  addJob('dig', Math.round(BK.EXCAVATE.hours * 60 * cells.length * deep), { cells });
  log('build', `Excavación iniciada: ${cells.length} celda(s).`);
  BK.emit('dig-started', cells); changed();
  return { ok: true };
};
/* ---------- nivel del refugio ---------- */
BK.shelterInfo = () => {
  const lv = S.level || 1, next = BK.SHELTER[lv + 1];
  if (!next) return { lv, max: true };
  const reqs = next.req.map((q) => ({ ok: BK.cond(q), t: BK.condText(q) }));
  const busy = S.jobs.some((j) => j.kind === 'level');
  return { lv, next: lv + 1, def: next, reqs, reqOk: reqs.every((r) => r.ok), afford: hasRes(next.cost), busy };
};
BK.levelUp = () => {
  const i = BK.shelterInfo();
  if (i.max) return fail('El refugio ya está en su nivel máximo.');
  if (i.busy) return fail('La consolidación ya está en marcha.');
  if (!i.reqOk) return fail('Faltan hitos: ' + i.reqs.filter((r) => !r.ok).map((r) => r.t).join(' · '));
  if (!i.afford) return fail('Recursos insuficientes: ' + costTxt(i.def.cost));
  const g = jobGuard(); if (g) return fail(g);
  pay(i.def.cost);
  addJob('level', i.def.hours * 60, { to: i.next });
  log('build', `Consolidación del refugio iniciada: nivel ${['', 'I', 'II', 'III', 'IV'][i.next]}, «${i.def.n}».`);
  BK.emit('level-started', i.next); changed();
  return { ok: true };
};
// partidas anteriores a los niveles: el nivel se deduce de lo que ya está construido, sin quitar nada
BK.on('load', () => {
  if (S.level != null) return;
  let lv = 1;
  for (const r of S.rooms) { lv = Math.max(lv, CAT[r.type].slv || 1); if (r.tier >= 3) lv = Math.max(lv, 3); }
  S.level = lv;
});
BK.upgradeInfo = (r) => {
  const d = CAT[r.type];
  if (d.connector || r.tier >= 3 || !d.cost.mat) return null;
  const req = BK.TIER_REQ[r.tier] || [];
  return { cost: { mat: Math.max(20, Math.round(d.cost.mat * BK.TIER.costMult[r.tier])) }, hours: Math.max(1, d.time * BK.TIER.timeMult[r.tier]), req, reqOk: req.every((q) => BK.cond(q)), reqTxt: req.map((q) => BK.condText(q)).join(' · '), next: r.tier + 1 };
};
BK.upgrade = (id) => {
  const r = room(id), u = BK.upgradeInfo(r);
  if (!u) return fail('Esta instalación no se puede mejorar más.');
  if (r.state !== 'ok') return fail('La instalación está ocupada con otra obra.');
  if (!u.reqOk) return fail(`Para el nivel ${u.next} hace falta: ${u.reqTxt}.`);
  if (!hasRes(u.cost)) return fail('Recursos insuficientes: ' + costTxt(u.cost));
  const g = jobGuard(); if (g) return fail(g);
  pay(u.cost); r.state = 'upgrade';
  addJob('upgrade', u.hours * 60, { room: r.id });
  log('build', `Mejorando <b>${CAT[r.type].n}</b> a nivel ${u.next}.`);
  BK.emit('upgrade-started', r); changed();
  return { ok: true };
};
BK.expandInfo = (r) => {
  const d = CAT[r.type];
  if (!d.maxW || r.w >= d.maxW) return null;
  const cost = { mat: Math.ceil(d.cost.mat / d.w) };
  const sides = [];
  for (const [side, c] of [['right', r.col + r.w], ['left', r.col - 1]]) {
    const ok = c >= 0 && c < G.COLS && S.cells[r.lvl][c] === 'dug' && !roomAt(r.lvl, c) && reach.has(key(r.lvl, c));
    sides.push({ side, c, ok });
  }
  return { cost, hours: 1.5, sides };
};
BK.expand = (id, side) => {
  const r = room(id), e = BK.expandInfo(r);
  if (!e) return fail('No se puede ampliar más.');
  if (r.state !== 'ok') return fail('La instalación está ocupada con otra obra.');
  const s = e.sides.find((x) => x.side === side && x.ok) || e.sides.find((x) => x.ok);
  if (!s) return fail('Necesitas una celda excavada y libre a un lado de la sala.');
  if (!hasRes(e.cost)) return fail('Recursos insuficientes: ' + costTxt(e.cost));
  const g = jobGuard(); if (g) return fail(g);
  pay(e.cost); r.w++; if (s.side === 'left') r.col--; r.state = 'expand'; rebuild();
  addJob('expand', e.hours * 60, { room: r.id });
  log('build', `Ampliando <b>${CAT[r.type].n}</b> a ${r.w} celdas.`); changed();
  return { ok: true };
};
BK.moveCost = (r) => ({ mat: Math.ceil((CAT[r.type].cost.mat || 0) * 0.3) });
BK.move = (id, l, c) => {
  const r = room(id), d = CAT[r.type];
  if (d.fixed) return fail('Esta instalación no se puede trasladar.');
  if (r.state !== 'ok') return fail('La instalación está ocupada con otra obra.');
  if (d.connector) return fail('Las escaleras y ascensores no se trasladan: desmonta y construye otra.');
  const p = BK.canPlace(r.type, l, c, r); if (!p.ok) return fail(p.why);
  const cost = BK.moveCost(r); if (!hasRes(cost)) return fail('Recursos insuficientes: ' + costTxt(cost));
  const g = jobGuard(); if (g) return fail(g);
  pay(cost); r.lvl = l; r.col = c; r.state = 'move'; rebuild();
  addJob('move', Math.max(60, d.time * 30), { room: r.id });
  log('build', `Trasladando <b>${d.n}</b> al nivel ${l + 1}.`); changed();
  return { ok: true };
};
BK.demolishCheck = (r) => {
  const d = CAT[r.type];
  if (d.fixed) return { ok: false, why: 'Instalación esencial: no se puede desmontar.' };
  const rr = computeReach(r);
  const cut = S.rooms.find((o) => o !== r && !rr.has(key(o.lvl, o.col)));
  if (cut) return { ok: false, why: `Dejaría aislada: ${CAT[cut.type].n} (nivel ${cut.lvl + 1}).` };
  const away = S.people.some((p) => p.room === r.id && p.quarantine);
  if (away) return { ok: false, why: 'Hay personas en cuarentena dentro.' };
  return { ok: true, refund: Math.floor((d.cost.mat || 0) * (r.state === 'build' ? 1 : 0.5)) };
};
BK.demolish = (id) => {
  const r = room(id), chk = BK.demolishCheck(r);
  if (!chk.ok) return fail(chk.why);
  S.res.mat += chk.refund;
  S.jobs = S.jobs.filter((j) => j.room !== r.id);
  for (const p of S.people) { if (p.room === r.id) p.room = null; if (p.bed === r.id) p.bed = null; }
  S.rooms = S.rooms.filter((x) => x !== r); rebuild();
  log('build', `Desmontado: <b>${CAT[r.type].n}</b>. Recuperas ${chk.refund} materiales.`); changed();
  return { ok: true };
};

function finishJob(j) {
  if (j.kind === 'dig') {
    for (const [l, c] of j.cells) {
      const wasSealed = l === G.SEALED.lvl && G.SEALED.cols.includes(c) && !S.flags.sealedOpen;
      S.cells[l][c] = 'dug';
      if (wasSealed) { S.flags.sealedOpen = true; BK.emit('sealed-open'); }
    }
    rebuild(); BK.emit('dug', j.cells);
    log('build', `Excavación terminada (${j.cells.length} celda(s)).`);
  } else if (j.kind === 'level') {
    S.level = j.to; const d = BK.SHELTER[j.to];
    log('good', `El refugio sube a nivel ${['', 'I', 'II', 'III', 'IV'][j.to]}: <b>${d.n}</b>. ${d.gives.join('. ')}.`);
    BK.emit('level-up', j.to);
  } else {
    const r = room(j.room); if (!r) return;
    const d = CAT[r.type];
    if (j.kind === 'build') { r.state = 'ok'; rebuild(); S.stats.built++; log('good', `<b>${d.n}</b> está lista.`); BK.emit('built', r); }
    if (j.kind === 'upgrade') { r.tier++; r.state = 'ok'; log('good', `<b>${d.n}</b> mejorada a nivel ${r.tier}.`); BK.emit('upgraded', r); }
    if (j.kind === 'expand') { r.state = 'ok'; log('good', `<b>${d.n}</b> ampliada.`); }
    if (j.kind === 'move') { r.state = 'ok'; log('good', `<b>${d.n}</b> trasladada.`); }
  }
  changed();
}

/* ---------- capacidades de las salas ---------- */
const room = (id) => S.rooms.find((r) => r.id === id);
BK.room = room;
const tierMult = (r) => BK.TIER.mult[r.tier - 1];
BK.slots = (r) => { const d = CAT[r.type]; return d.slots ? Math.max(1, Math.round((d.slots * r.w) / d.w)) : 0; };
BK.beds = (r) => { const d = CAT[r.type]; return d.beds ? Math.floor((d.beds * r.w) / d.w) + (r.tier - 1) * 2 : 0; };
BK.store = (r) => { const d = CAT[r.type]; return d.store ? Math.round(((d.store * r.w) / d.w) * (1 + 0.5 * (r.tier - 1))) : 0; };
BK.cap = () => Math.round((200 + S.rooms.filter(active).reduce((a, r) => a + BK.store(r), 0)) * (1 + (BK.mod ? BK.mod('cap') : 0)));
const active = (r) => r.state === 'ok';
BK.workers = (r) => S.people.filter((p) => p.room === r.id && !p.away);
BK.atWork = (r) => S.people.filter((p) => (p.room === r.id || p._help === r.id) && p.state === 'work' && !p.path.length);
BK.air = () => 10 + (BK.mod ? BK.mod('air') : 0) + S.rooms.filter((r) => active(r) && CAT[r.type].air && r._powered !== false).reduce((a, r) => a + CAT[r.type].air * tierMult(r), 0);
BK.totalBeds = () => S.rooms.filter(active).reduce((a, r) => a + BK.beds(r), 0);

/* ---------- habitantes ---------- */
function person(id) { return S.people.find((p) => p.id === id); }
BK.person = person;
function addPerson(id, spawn, walkIn, founder) {
  const p = { id, room: null, bed: null, lvl: 0, x: BK.CX(ENTRY_COL + 2) + 20 + Math.random() * 120, path: [], state: 'idle', dir: 1, ph: Math.random() * 6,
    needs: { hambre: 75, sed: 75, sueno: 70, salud: id === 'aitor' || id === 'bilal' ? 40 : 90, estres: 30, moral: 60, social: 60 }, away: null, joined: S.time, quarantine: 0, founder: !!founder };
  if (walkIn) { p.lvl = -1; p.x = GATE_X; }
  p.y = BK.FLOOR(p.lvl);
  S.people.push(p);
  BK.emit('person-added', p);
  return p;
}
BK.addPerson = (id, quarantine) => {
  if (person(id) || S.fallen.some((f) => f.id === id)) return null;
  const p = addPerson(id, null, true);
  p.path = makePath(p, 0, BK.CX(ENTRY_COL + 2) + 20 + Math.random() * 100) || []; p.returning = true;
  if (quarantine) p.quarantine = S.time + 12 * 60;
  changed();
  return p;
};
BK.residents = () => S.people.filter((p) => !p.dead);
BK.present = () => S.people.filter((p) => !p.away);
const pop = () => S.people.length;
BK.pop = pop;
BK.isChild = (id) => !!PEOPLE[id].child || PEOPLE[id].age < 14;

BK.assign = (pid, rid) => {
  const p = person(pid), r = room(rid);
  if (!p || !r) return fail('Selección no válida.');
  if (p.away) return fail(`${PEOPLE[pid].name} está fuera del refugio.`);
  if (p.quarantine > S.time) return fail(`${PEOPLE[pid].name} está en cuarentena.`);
  if (BK.isChild(pid)) return fail('Es menor: no se le asignan trabajos.');
  if (r.state === 'build') return fail('La instalación todavía está en obras.');
  const n = BK.slots(r);
  if (!n) return fail(`${CAT[r.type].n} no tiene puestos de trabajo.`);
  if (p.room === r.id) return fail('Ya trabaja aquí.');
  if (BK.workers(r).length >= n) return fail(`No quedan puestos libres (${n}).`);
  p.room = r.id; p.path = []; p._goal = null;
  log('system', `<b>${PEOPLE[pid].name}</b> trabaja ahora en ${CAT[r.type].n}.`);
  BK.emit('assigned', { p, r }); changed();
  return { ok: true };
};
BK.unassign = (pid) => { const p = person(pid); if (p) { p.room = null; p._goal = null; log('system', `<b>${PEOPLE[pid].name}</b> queda sin puesto.`); changed(); } return { ok: true }; };
BK.skillFor = (pid, type) => { const sk = CAT[type].skill; return sk ? PEOPLE[pid].skills[sk] : 0; };

/* rutas: BFS sobre celdas transitables */
function cellPath(l0, c0, l1, c1) {
  const start = key(l0, c0), goal = key(l1, c1), prev = new Map([[start, null]]), q = [[l0, c0]];
  while (q.length) {
    const [l, c] = q.shift();
    if (key(l, c) === goal) break;
    const nb = [[l, c - 1], [l, c + 1]];
    if (isConn(l, c)) { if (isConn(l - 1, c)) nb.push([l - 1, c]); if (isConn(l + 1, c)) nb.push([l + 1, c]); }
    for (const [a, b] of nb) { const k = key(a, b); if (!prev.has(k) && walk(a, b)) { prev.set(k, [l, c]); q.push([a, b]); } }
  }
  if (!prev.has(goal)) return null;
  const out = []; let cur = [l1, c1];
  while (cur) { out.unshift(cur); cur = prev.get(key(cur[0], cur[1])); }
  return out;
}
function makePath(p, tl, tx) {
  const pts = [];
  let l = p.lvl, x = p.x;
  if (l < 0) { pts.push({ l: -1, x: BK.CX(ENTRY_COL) + 40 }); pts.push({ l: 0, x: BK.CX(ENTRY_COL) + 40, v: 'stairs' }); l = 0; x = BK.CX(ENTRY_COL) + 40; }
  if (tl < 0) { // salir a la superficie
    const sub = makePath({ lvl: l, x }, 0, BK.CX(ENTRY_COL) + 40) || [];
    return [...sub, { l: -1, x: BK.CX(ENTRY_COL) + 40, v: 'stairs' }, { l: -1, x: tx }];
  }
  const cells = cellPath(l, BK.colOf(x), tl, BK.colOf(tx));
  if (!cells) return null;
  for (let i = 1; i < cells.length; i++) {
    const [a, b] = cells[i], [pa] = cells[i - 1];
    if (a !== pa) { const cx = BK.CX(b) + G.CW / 2; pts.push({ l: pa, x: cx }); pts.push({ l: a, x: cx, v: roomAt(a, b) && CAT[roomAt(a, b).type].connector }); }
  }
  pts.push({ l: tl, x: tx });
  return pts;
}

function isNight() { const h = Math.floor((S.time % 1440) / 60); return h >= 23 || h < 7; }
BK.isNight = isNight;
function idleRoom() { return S.rooms.find((r) => r.type === 'comedor' && active(r)) || S.rooms.find((r) => r.type === 'mando') || S.rooms[0]; }

function goalOf(p) {
  if (p.away) return null;
  const qroom = p.quarantine > S.time && S.rooms.find((r) => r.type === 'esclusa');
  if (qroom) return { r: qroom, kind: 'idle', x: BK.CX(qroom.col) + qroom.w * G.CW - 40 - (S.people.indexOf(p) % 4) * 9 };
  /* v0.6: cada habitante decide su actividad (sim-life.js); esto queda como respaldo */
  if (BK.lifeGoal) { const g = BK.lifeGoal(p); if (g) return g; }
  if (isNight() || p.needs.sueno < 12) {
    const r = room(p.bed) || idleRoom();
    if (!r) return null;
    const i = S.people.filter((q) => q.bed === r.id).indexOf(p);
    return { r, kind: 'sleep', x: BK.CX(r.col) + 46 + ((i < 0 ? S.people.indexOf(p) : i) % Math.max(1, r.w * 2)) * 40 };
  }
  if (p.needs.salud < 50 || (p.inf && (p.inf.care === 'treat' || p.inf.bound))) { const inf = S.rooms.find((r) => r.type === 'enfermeria' && active(r)); if (inf) return { r: inf, kind: 'patient', x: BK.CX(inf.col) + 50 + (S.people.indexOf(p) % 2) * 92 }; }
  const work = room(p.room);
  if (work && work.state !== 'build') {
    const i = S.people.filter((q) => q.room === work.id).indexOf(p), n = BK.slots(work) || 1;
    return { r: work, kind: 'work', x: BK.CX(work.col) + ((i + 1) * work.w * G.CW) / (n + 1) };
  }
  const r = idleRoom();
  return r ? { r, kind: 'idle', x: BK.CX(r.col) + 20 + Math.random() * (r.w * G.CW - 40) } : null;
}

function allocateBeds() {
  const dorms = S.rooms.filter((r) => active(r) && BK.beds(r) > 0);
  const free = new Map(dorms.map((r) => [r.id, BK.beds(r)]));
  for (const p of S.people) { if (p.bed && free.get(p.bed) > 0) free.set(p.bed, free.get(p.bed) - 1); else p.bed = null; }
  for (const p of S.people) if (!p.bed) { const d = dorms.find((r) => free.get(r.id) > 0); if (d) { p.bed = d.id; free.set(d.id, free.get(d.id) - 1); } }
}

function movePeople(dtReal) {
  const mult = [0, 1, 3][S.speed];
  for (const p of S.people) {
    if (p.away && !p.leaving && !p.returning) continue;
    p.ph += dtReal * mult * (p.path.length ? 7 : 2.5);
    if (!p.leaving && !p.returning && S.speed) {
      const g = goalOf(p);
      const gk = g && `${g.r.id}:${g.kind}`;
      if (g && gk !== p._goal) { p._goal = gk; p.path = makePath(p, g.r.lvl, g.x) || []; p._kind = g.kind; p._st = g.st || null; p._gx = g.x; if (!p.path.length && g.r.lvl >= 0) { p.lvl = g.r.lvl; p.x = g.x; } }
      if (g && !p.path.length && p._kind === 'idle' && Math.random() < 0.004 * mult) { const x = BK.CX(g.r.col) + 20 + Math.random() * (g.r.w * G.CW - 40); p.path = [{ l: g.r.lvl, x }]; }
    }
    if (p.path.length) {
      const wp = p.path[0], ty = BK.FLOOR(wp.l);
      const vs = wp.v === 'elevator' ? 110 : 34;
      if (Math.abs(p.y - ty) > 0.5) { p.y += Math.sign(ty - p.y) * Math.min(Math.abs(ty - p.y), vs * dtReal * mult); p.state = 'climb'; }
      else {
        p.y = ty; p.lvl = wp.l;
        const dx = wp.x - p.x; if (Math.abs(dx) > 0.5) p.dir = Math.sign(dx);
        p.x += Math.sign(dx) * Math.min(Math.abs(dx), 42 * dtReal * mult);
        p.state = 'walk';
        if (Math.abs(dx) <= 0.5) p.path.shift();
      }
      if (!p.path.length) {
        if (p.leaving) { p.leaving = false; p.state = 'out'; continue; }
        if (p.returning) { p.returning = false; p._goal = null; }
        p.state = p._st || { work: 'work', sleep: 'sleep', patient: 'patient', idle: 'idle' }[p._kind] || 'idle';
        if (p._kind === 'work') p.dir = (S.people.indexOf(p) % 2) ? 1 : -1;
      }
    } else if (!p.away) {
      p.state = p._st || { work: 'work', sleep: 'sleep', patient: 'patient', idle: 'idle' }[p._kind] || 'idle';
    }
  }
}

/* ---------- economía ---------- */
const PRIORITY = ['dorm_prov', 'dormitorio', 'enfermeria', 'laboratorio', 'ventilacion', 'pozo', 'purificacion', 'cocina', 'mando', 'esclusa', 'invernadero', 'taller', 'defensa', 'armeria', 'comunicaciones', 'investigacion', 'biblioteca', 'comedor', 'reuniones', 'gimnasio', 'almacen_g', 'almacen_s', 'ascensor'];
function powerBalance() {
  let prod = 0;
  for (const r of S.rooms) {
    const d = CAT[r.type];
    if (d.power < 0 && active(r)) { const staffed = BK.atWork(r).length > 0; prod += -d.power * tierMult(r) * (d.staffBoost && !staffed ? 0.5 : 1); }
  }
  prod = prod * (1 + (BK.mod ? BK.mod('power') : 0)) + (BK.mod ? BK.mod('powerFlat') : 0);
  const useF = 1 - (BK.mod ? BK.mod('powerUse') : 0);
  const cons = S.rooms.filter((r) => active(r) && CAT[r.type].power > 0).sort((a, b) => PRIORITY.indexOf(a.type) - PRIORITY.indexOf(b.type));
  let used = (BK.mod ? BK.mod('powerExtra') : 0), need = used;
  for (const r of S.rooms) r._powered = true;
  for (const r of cons) { const pw = CAT[r.type].power * useF; need += pw; if (used + pw <= prod + 1e-6) used += pw; else r._powered = false; }
  S._power = { prod: Math.round(prod * 10) / 10, need: Math.round(need * 10) / 10, used };
}
BK.rates = () => S._rates || {};

function economy(dtMin) {
  const h = dtMin / 60, rates = { food: 0, water: 0, mat: 0, med: 0, ammo: 0, research: 0 }, add = (k, v) => (rates[k] += v);
  powerBalance();
  const cap = BK.cap();
  for (const r of S.rooms) {
    const d = CAT[r.type];
    if (!active(r) || !d.prod || r._powered === false) continue;
    const ws = BK.atWork(r);
    if (!ws.length) continue;
    const f = ws.reduce((a, p) => a + (0.5 + PEOPLE[p.id].skills[d.skill || 'inteligencia'] / 10) * (0.6 + p.needs.moral / 250) * (p.grief > S.time ? 0.7 : 1) * (p._help === r.id && p.room !== r.id ? 0.6 : 1), 0) * tierMult(r);
    if (d.cons) { const short = Object.entries(d.cons).some(([k, v]) => S.res[k] < v * f * h); if (short) { r._short = true; continue; } for (const [k, v] of Object.entries(d.cons)) add(k, -v * f); }
    r._short = false;
    for (const [k, v] of Object.entries(d.prod)) add(k, v * f * (1 + (BK.mod ? BK.mod('prod.' + k) : 0)));
  }
  const here = BK.present().length;
  const dn = (BK.D ? BK.D('need') : 1);
  add('food', -BK.NEED.food * here * dn * (1 - (BK.mod ? BK.mod('need.food') : 0))); add('water', -BK.NEED.water * here * dn * (1 - (BK.mod ? BK.mod('need.water') : 0)));
  // curación con medicamentos
  const inf = S.rooms.find((r) => r.type === 'enfermeria' && active(r) && r._powered !== false && BK.atWork(r).length);
  const patients = S.people.filter((p) => !p.away && p.needs.salud < 100 && p.needs.salud < 95);
  if (inf && S.res.med > 0) add('med', -0.05 * patients.length);
  for (const [k, v] of Object.entries(rates)) {
    S.res[k] = Math.max(0, (S.res[k] || 0) + v * h);
    if (['food', 'water', 'mat'].includes(k)) S.res[k] = Math.min(cap, S.res[k]);
  }
  S._rates = rates;
  if (S.res.food <= 0 || S.res.water <= 0) S.stats.short = true;
  // investigación activa
  const ra = S.research.active;
  if (ra) {
    const pts = BK.rPts ? BK.rPts(ra) : BK.RESEARCH[ra].pts, need = pts - (S.research.prog[ra] || 0), take = Math.min(need, S.res.research);
    S.research.prog[ra] = (S.research.prog[ra] || 0) + take; S.res.research -= take;
    if (S.research.prog[ra] >= pts - 1e-6) {
      S.research.done.push(ra); S.research.active = null; S.stats.research++;
      log('good', `Investigación completada: <b>${BK.RESEARCH[ra].n}</b>. ${BK.RESEARCH[ra].d}`);
      BK.emit('research-done', ra); changed();
    }
  }
  needs(h, inf);
}

function needs(h, inf) {
  const air = BK.air(), crowded = BK.present().length > air, gym = S.rooms.some((r) => r.type === 'gimnasio' && active(r) && BK.atWork(r).length);
  const mess = S.rooms.some((r) => r.type === 'comedor' && active(r)), meet = S.rooms.some((r) => r.type === 'reuniones' && active(r));
  const kitchenTier = Math.max(0, ...S.rooms.filter((r) => r.type === 'cocina' && active(r)).map((r) => r.tier));
  for (const p of S.people) {
    if (p.away) continue;
    const n = p.needs, asleep = p.state === 'sleep';
    n.hambre = clamp(n.hambre + (BK.lifeGoal ? -(asleep ? 2.2 : 4.6) - (S.res.food > 0.5 ? 0 : 1.5) : S.res.food > 0.5 ? 10 : -4) * h, 0, 90);
    n.sed = clamp(n.sed + (S.res.water > 0.5 ? 12 : -6) * h, 0, 90);
    if (p.state === 'patient' && S.res.food > 0.5 && n.hambre < 50) n.hambre = clamp(n.hambre + 6 * h, 0, 90); // en la enfermería les llevan la comida a la cama
    n.sueno = clamp(n.sueno + (asleep ? (p.bed ? 12 : 6) : -3.2) * h, 0, 100);
    let dh = 0;
    if (n.hambre < 15 || n.sed < 15) dh -= 3;
    if (n.salud < 100) dh += 0.8 + (inf && S.res.med > 0 && p.state === 'patient' ? CAT.enfermeria.heal * (inf.tier === 1 ? 1 : 1.4) + (BK.mod ? BK.mod('heal') : 0) : 0);
    n.salud = clamp(n.salud + dh * h, 0, 100);
    n.estres = clamp(n.estres + (0.4 * (1 - (BK.mod ? BK.mod('stress') : 0)) + (crowded ? 2 : 0) + (p.room && room(p.room) && room(p.room)._powered === false ? 1 : 0) - (gym ? CAT.gimnasio.calm : 0) - (asleep ? 1 : 0)) * h, 0, 100);
    const target = 58 + (BK.mod ? BK.mod('moral') : 0) + (p.grief > S.time ? -18 : 0) + (mess ? 8 : 0) + (meet ? 5 : 0) + kitchenTier * 3 + (BK.decorMoral ? BK.decorMoral(p) : 0) + (p.bed ? 0 : -15) + (n.hambre < 30 ? -20 : 0) + (n.sed < 30 ? -20 : 0) - n.estres / 5 + (S._moraleHit || 0);
    n.moral = clamp(n.moral + Math.sign(target - n.moral) * Math.min(Math.abs(target - n.moral), 3 * h), 0, 100);
    if (n.salud <= 0 && p.inf) die(p, 'por la infección', { kind: 'infeccion' });
    else if (n.salud <= 0) die(p, n.hambre < 15 ? 'de hambre' : n.sed < 15 ? 'de sed' : p.sick ? 'por la enfermedad' : 'por sus heridas', { kind: n.hambre < 15 || n.sed < 15 ? 'escasez' : p.sick ? 'enfermedad' : 'heridas' });
  }
  S._moraleHit = Math.min(0, (S._moraleHit || 0) + 0.5 * h);
}

function die(p, cause, ctx = {}) {
  const d = PEOPLE[p.id];
  S.people = S.people.filter((x) => x !== p);
  S.fallen.push({ id: p.id, day: day(), t: S.time, cause, kind: ctx.kind || 'otra' });
  S.stats.deaths++;
  S._moraleHit = (S._moraleHit || 0) - 12 + (S.rooms.some((r) => r.type === 'reuniones' && r.state === 'ok') ? 6 : 0);
  log('grief', `<b>${d.name} ${d.surname}</b> murió ${cause}.`);
  BK.emit('death', { p, id: p.id, cause, ...ctx }); changed();
}
BK.die = (id, cause, ctx) => { const p = person(id); if (p) die(p, cause, ctx); };
BK.leave = (id, why) => {
  const p = person(id); if (!p) return;
  S.people = S.people.filter((x) => x !== p);
  S.gone = S.gone || []; S.gone.push({ id, day: day(), t: S.time, why });
  log('grief', `<b>${PEOPLE[id].name}</b> se fue del refugio. ${why || ''}`);
  BK.emit('left', { id, why }); changed();
};
BK.destroyRoom = (id, why) => {
  const r = room(id); if (!r) return;
  S.jobs = S.jobs.filter((j) => j.room !== r.id);
  for (const p of S.people) { if (p.room === r.id) p.room = null; if (p.bed === r.id) p.bed = null; }
  S.rooms = S.rooms.filter((x) => x !== r); rebuild();
  log('grief', `<b>${CAT[r.type].n}</b> quedó destruida. ${why || ''}`);
  BK.emit('destroyed', r); changed();
};

/* ---------- investigación ---------- */
BK.researchReq = (id) => (BK.RESEARCH[id].req || []).map((q) => ({ ok: BK.cond(q), t: BK.condText(q) }));
BK.researchStart = (id) => {
  const r = BK.RESEARCH[id];
  if (S.research.done.includes(id)) return fail('Ya investigado.');
  const miss = BK.researchReq(id).filter((q) => !q.ok); if (miss.length) return fail('Requiere: ' + miss.map((q) => q.t).join(' · '));
  S.research.active = id; log('system', `Investigación en curso: <b>${r.n}</b>.`); changed();
  return { ok: true };
};

/* ---------- expediciones ---------- */
const EXP = (id) => BK.EXPEDITIONS.find((x) => x.id === id);
BK.expStatus = (m) => {
  if (S.expeditions.active.some((a) => a.id === m.id)) return { state: 'active' };
  if (S.expeditions.done[m.id] && !m.repeat) return { state: 'done' };
  if (m.check) { const w = m.check(); if (w) return { state: 'locked', why: [w], reqs: [] }; }
  const reqs = (m.req || []).map((q) => ({ ok: BK.cond(q), t: BK.condText(q) }));
  const why = reqs.filter((q) => !q.ok).map((q) => q.t);
  return { state: why.length ? 'locked' : 'available', why, reqs };
};
BK.canGo = (id) => { const p = person(id); if (!p) return 'No está'; if (p.away) return 'Fuera'; if (BK.isChild(id)) return 'Menor'; if (p.quarantine > S.time) return 'Cuarentena'; if (p.inf && p.inf.known) return 'Infectado'; if (p.needs.salud < 50) return 'Herido'; return null; };
BK.expOdds = (m, team, sup, ap, opt = {}) => {
  if (!team.length) return { odds: 0, notes: ['Elige al menos una persona.'] };
  const notes = [];
  const sk = team.map((id) => { const s = PEOPLE[id].skills; return s.combate + s.exploracion + s.medicina * 0.5; });
  let o = 30 + (sk.reduce((a, b) => a + b, 0) / sk.length) * 2.2 + (team.length - 1) * 5 - m.risk * 9 + BK.APPROACHES[ap].m;
  const foodNeed = Math.ceil((team.length * (BK.expHours ? BK.expHours(m, opt) : m.hours)) / 8);
  if (sup.food < foodNeed) { o -= 15; notes.push(`Raciones insuficientes: harían falta ${foodNeed}.`); }
  o += Math.min(sup.med, 6) * 1.5;
  if (BK.APPROACHES[ap].ammo && sup.ammo < BK.APPROACHES[ap].ammo) { o -= 12; notes.push(`El asalto requiere ${BK.APPROACHES[ap].ammo} de munición.`); }
  if (!team.some((id) => PEOPLE[id].skills.medicina >= 6)) notes.push('Nadie puede tratar heridas graves.');
  for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) { const v = BK.rel ? BK.rel(team[i], team[j]) : 0; if (v <= -40) { o -= 6; notes.push(`${PEOPLE[team[i]].name} y ${PEOPLE[team[j]].name} no se cubrirán las espaldas (−6 %).`); } }
  const grief = team.filter((id) => person(id).grief > S.time); if (grief.length) { o -= 5 * grief.length; notes.push(`De luto: ${grief.map((id) => PEOPLE[id].name).join(', ')} (−5 % cada uno).`); }
  if (m.flag && m.flag.k7 && !team.includes(m.flag.k7)) notes.push('Sin Nadia no se intentará capturar un espécimen.');
  if (S.rooms.some((r) => r.type === 'defensa' && active(r))) o += 5;
  const tm = (BK.mod ? BK.mod('expOdds') : 0); if (tm) { o += tm; notes.push(`Tecnología del refugio (+${tm} %).`); }
  const dm = (BK.D ? BK.D('exp') : 1); if (dm) { o += dm; notes.push(`Dificultad ${BK.diffName()} (${dm > 0 ? '+' : '−'}${Math.abs(dm)} %).`); }
  if (BK.zoneOdds) { const z = BK.zoneOdds(m, ap); o += z.mod; notes.unshift(...z.notes); }
  if (BK.worldOdds) { const z = BK.worldOdds(m, team, sup, ap, opt); o += z.mod; notes.unshift(...z.notes); }
  notes.push('Sus puestos quedarán vacíos mientras estén fuera. Pueden morir: no hay vuelta atrás.');
  return { odds: Math.round(clamp(o, 5, 95)), notes, foodNeed };
};
BK.sendExpedition = (id, team, sup, ap, opt = {}) => {
  const m = EXP(id), st = BK.expStatus(m);
  if (st.state !== 'available') return fail('Expedición no disponible.');
  if (team.length < m.team[0] || team.length > m.team[1]) return fail(`Equipo de ${m.team[0]} a ${m.team[1]} personas.`);
  const bad = team.find((t) => BK.canGo(t)); if (bad) return fail(`${PEOPLE[bad].name} no puede ir: ${BK.canGo(bad)}.`);
  for (const k of ['food', 'med', 'ammo']) if ((S.res[k] || 0) < sup[k]) return fail('No tienes esos suministros.');
  const optWhy = BK.expOptCheck ? BK.expOptCheck(m, opt) : null; if (optWhy) return fail(optWhy);
  const { odds } = BK.expOdds(m, team, sup, ap, opt), hours = BK.expHours ? BK.expHours(m, opt) : m.hours;
  for (const k of ['food', 'med', 'ammo']) S.res[k] -= sup[k];
  for (const t of team) { const p = person(t); p.away = m.id; p.leaving = true; p._goal = null; p.path = makePath(p, -1, GATE_X + 60) || []; }
  const a = { id, team, sup, ap, odds, opt, t0: S.time, ends: S.time + hours * 60 };
  S.expeditions.active.push(a);
  S.expeditions.sent[id] = (S.expeditions.sent[id] || 0) + 1;
  log('story', `Expedición a <b>${m.n}</b>: ${team.map((t) => PEOPLE[t].name).join(', ')}. Regreso previsto en ${hours} h. Probabilidad estimada ${odds} %.`);
  BK.emit('expedition-sent', { m, team, ap, a }); changed();
  return { ok: true };
};
function resolveExpedition(a) {
  const m = EXP(a.id), roll = Math.random() * 100, LV = a.live; // v0.11: a.live = resultado de la exploración en directo
  const out = LV ? LV.out : roll < a.odds ? 'ok' : roll < a.odds + 25 ? 'partial' : 'fail';
  const f = LV ? LV.f : out === 'ok' ? 1 : out === 'partial' ? 0.5 : 0, got = [], hurt = [], dead = [];
  const REW = BK.expRew ? BK.expRew(m, a) : m.rew, lootF = (BK.D ? BK.D('loot') : 1) * (1 + (BK.mod ? BK.mod('expLoot') : 0));
  for (const [k, v] of Object.entries(REW)) {
    if (k === 'items') { if (f > 0) for (const [it, q] of Object.entries(v)) { S.items[it] = (S.items[it] || 0) + q; got.push(`${BK.ITEMS[it].n} ×${q}`); } }
    else if (f > 0) { const q = Math.round(v * f * lootF * (k === 'research' ? 1 + (BK.mod ? BK.mod('loot.research') : 0) : 1)); S.res[k] = (S.res[k] || 0) + q; got.push(`${q} ${({ mat: 'materiales', food: 'raciones', med: 'medicamentos', ammo: 'munición', research: 'investigación' })[k]}`); }
  }
  const team = a.team.map(person).filter(Boolean);
  const injuries = LV ? 0 : out === 'ok' ? (Math.random() < 0.2 ? 1 : 0) : out === 'partial' ? 1 : Math.min(2, team.length);
  if (LV) for (const p of team) { if (LV.dead.includes(p.id)) { dead.push(p); continue; } p.needs.salud = Math.min(p.needs.salud, Math.max(20, LV.hp[p.id] ?? p.needs.salud)); if (LV.hurt.includes(p.id)) { p.needs.estres = Math.min(100, p.needs.estres + 25); hurt.push(p); } }
  for (let i = 0; i < injuries; i++) { const p = team[Math.floor(Math.random() * team.length)]; if (!hurt.includes(p)) { p.needs.salud = Math.max(20, p.needs.salud - 45 - Math.random() * 20); p.needs.estres = Math.min(100, p.needs.estres + 25); hurt.push(p); } }
  if (!LV && out === 'fail' && Math.random() < (0.12 + m.risk * 0.08) * (1 - (BK.mod ? BK.mod('expDeath') : 0)) * (BK.expDeathMul ? BK.expDeathMul(a) : 1)) { const p = team[Math.floor(Math.random() * team.length)]; dead.push(p); }
  if (m.flag && m.flag.k7 && f > 0 && a.team.includes(m.flag.k7)) { S.flags.k7 = true; got.push('Espécimen vivo «K-7»'); }
  for (const p of team) {
    if (dead.includes(p)) continue;
    p.away = null; p.returning = true; p.lvl = -1; p.x = GATE_X + 60; p.y = BK.FLOOR(-1); p._goal = null;
    p.path = makePath(p, 0, BK.CX(ENTRY_COL + 2) + 30) || [];
  }
  S.expeditions.active = S.expeditions.active.filter((x) => x !== a);
  if (f > 0) { S.expeditions.done[m.id] = (S.expeditions.done[m.id] || 0) + 1; S.stats.expeditions++; }
  for (const p of dead) { p.away = null; die(p, `en la expedición a ${m.n}`, { kind: 'expedicion', exp: m.id, team: a.team, byDecision: true }); }
  const names = a.team.map((t) => PEOPLE[t].name).join(', ');
  const title = { ok: 'Éxito', partial: 'Éxito parcial', fail: 'Fracaso' }[out];
  log(out === 'fail' ? 'conflict' : 'good', `Regreso de <b>${m.n}</b> (${title}). ${got.length ? 'Traen: ' + got.join(', ') + '.' : 'Vuelven con las manos vacías.'}${hurt.length ? ' Heridos: ' + hurt.map((p) => PEOPLE[p.id].name).join(', ') + '.' : ''}`);
  BK.emit('expedition-result', { m, out, title, got, hurt: hurt.map((p) => p.id), dead: dead.map((p) => p.id), names, team: a.team, a });
  changed();
}

/* ---------- tiempo ---------- */
const day = () => Math.floor(S.time / 1440) + 1;
BK.day = day;
BK.clock = () => { const m = S.time % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`; };
BK.setSpeed = (s) => { S.speed = s; BK.emit('speed', s); };

let bedT = 0, lastChange = 0;
BK.step = (dtReal) => {
  if (!S) return;
  dtReal = Math.min(dtReal, 0.1);
  const mult = [0, 1, 3][S.speed];
  const dtMin = dtReal * G.MIN_PER_SEC * mult;
  movePeople(dtReal);
  if (!dtMin) return;
  S.time += dtMin;
  for (const j of [...S.jobs]) { j.t += dtMin * (1 + (BK.mod ? BK.mod('buildSpeed') : 0)); if (j.t >= j.total) { S.jobs = S.jobs.filter((x) => x !== j); finishJob(j); } }
  economy(dtMin);
  bedT -= dtMin; if (bedT <= 0) { allocateBeds(); bedT = 30; }
  for (const a of [...S.expeditions.active]) if (S.time >= a.ends) resolveExpedition(a);
  if (day() !== S.lastDay) {
    S.lastDay = day();
    log('system', `Amanece el <b>día ${S.lastDay}</b>.${S.stats.short ? ' Ayer faltó comida o agua.' : ''}`);
    BK.emit('new-day', { day: S.lastDay, short: S.stats.short });
    S.stats.short = false;
  }
  BK.emit('step', dtMin);
  const now = performance.now(); if (now - lastChange > 400) { lastChange = now; BK.emit('tick'); }
};

/* ---------- registro ---------- */
function log(c, msg) { S.log.unshift({ t: S.time, c, msg }); S.log.length = Math.min(S.log.length, 80); BK.emit('log', S.log[0]); }
BK.log = log;
BK.fail = fail;
BK.changed = changed;
function fail(why) { BK.emit('fail', why); return { ok: false, why }; }
function changed() { BK.emit('change'); }
BK.fmtTime = (t) => { const m = t % 1440; return `D${Math.floor(t / 1440) + 1} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`; };

/* ---------- guardado ---------- */
function save(manual) {
  try {
    const data = JSON.stringify(S, (k, v) => (k.startsWith('_') ? undefined : v));
    localStorage.setItem(SAVE_KEY, data);
    S._savedAt = Date.now();
    BK.emit('saved', manual);
    return true;
  } catch (e) { if (manual) fail('No se pudo guardar en este navegador.'); return false; }
}
BK.save = save;
BK.load = () => {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (d.v !== 3) return false;
    S = BK.S = d;
    for (const p of S.people) { p.path = []; p.leaving = p.returning = false; if (p.away) { p.state = 'out'; } else { p.lvl = Math.max(0, p.lvl); p.y = BK.FLOOR(p.lvl); } }
    rebuild(); allocateBeds(); powerBalance();
    BK.emit('load');
    return true;
  } catch (e) { console.warn('Partida guardada no válida', e); return false; }
};
BK.hasSave = () => { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } };
BK.wipe = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* sin almacenamiento */ } };
setInterval(() => S && save(), 20000);
addEventListener('pagehide', () => S && save());
document.addEventListener('visibilitychange', () => { if (document.hidden && S) save(); });
}
