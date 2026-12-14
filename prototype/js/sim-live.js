/* BUNKAAR · Exploración en directo (v0.11)
   Al preparar una salida de saqueo puedes elegir «En directo». Cuando el equipo llega al lugar, el juego se
   detiene y tomas el control: mueves a quien encabeza el grupo por una vista lateral del lugar, registras
   contenedores, peleas cuerpo a cuerpo, disparas (gasta munición y hace ruido) y te retiras cuando quieras.
   El resultado sustituye a la tirada de dados: botín según lo registrado, heridas según los golpes recibidos,
   muertes reales y mordidas o contagios según lo que pasó en la escena (a.live).
   Este archivo contiene solo la simulación (sin dibujo) para poder probarla de forma automática: ui-live.js la dibuja. */
(function () {
'use strict';
const S = () => BK.S, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V = () => BK.VARIANTS;
const P = (id) => BK.PEOPLE.find((x) => x.id === id);

/* características de cada variante en la escena. spd: px/s · see: distancia a la que detecta · hide: no se ve hasta esa distancia */
BK.LIVE_Z = {
  errante: { hp: 3, spd: 34, chase: 46, see: 190, dmg: 12, cd: 1.3 },
  corredor: { hp: 2, spd: 40, chase: 128, see: 260, dmg: 16, cd: 1.0, tire: 6 },
  ahogado: { hp: 4, spd: 26, chase: 58, see: 150, dmg: 15, cd: 1.4, hide: 150 },
  bilis: { hp: 2, spd: 24, chase: 40, see: 170, dmg: 9, cd: 1.5, burst: 70 },
  susurrante: { hp: 3, spd: 30, chase: 92, see: 230, dmg: 15, cd: 1.1, hide: 120 }
};
/* contenedores que se pueden registrar, por tipo de lugar */
const BOXES = {
  ciudad: ['coche', 'armario', 'caja', 'puerta', 'nevera'], pueblo: ['armario', 'nevera', 'puerta', 'caja', 'coche'], fabrica: ['caja', 'taquilla', 'caja', 'armario'],
  hospital: ['botiquin', 'taquilla', 'armario', 'camilla'], supermercado: ['estante', 'estante', 'nevera', 'caja'], carretera: ['coche', 'coche', 'caja', 'maletero'],
  estacion: ['taquilla', 'caja', 'vagon', 'armario'], base: ['taquilla', 'caja', 'armario', 'coche'], laboratorio: ['armario', 'botiquin', 'taquilla', 'caja'],
  especial: ['caja', 'armario', 'coche'], abandonada: ['coche', 'caja', 'maletero'], bosque: ['caja', 'armario'], embalse: ['caja', 'coche', 'armario']
};
BK.LIVE_BOX_N = { coche: 'Coche abandonado', armario: 'Armario', caja: 'Cajas', puerta: 'Casa cerrada', nevera: 'Despensa', taquilla: 'Taquillas', botiquin: 'Botiquín de pared', camilla: 'Carro de curas', estante: 'Estantería', maletero: 'Maletero', vagon: 'Vagón de carga' };
/* lugares de la campaña (config.js) que no son lugares del mundo */
const PLACE_TYPE = { gasolinera: 'carretera', alcaniz: 'pueblo', caspe: 'fabrica', desguace: 'abandonada', repetidor: 'bosque', mequinenza: 'embalse' };

BK.liveTypeOf = (m) => {
  const L = m.loc && BK.LOCATIONS && BK.LOCATIONS[m.loc];
  if (L && L.type && L.type !== 'especial' && L.type !== 'abandonada') return L.type;
  return PLACE_TYPE[m.place] || (L && L.type) || 'pueblo';
};
const mixOf = (m) => { const L = m.loc && BK.LOCATIONS && BK.LOCATIONS[m.loc]; return (L && L.mix) || (BK.zoneOf ? BK.zoneOf(m.place || m.zone).mix : { errante: 1 }); };
const pick = (mix, r) => { const t = Object.values(mix).reduce((a, b) => a + b, 0); let x = r() * t; for (const [k, v] of Object.entries(mix)) { x -= v; if (x <= 0) return k; } return Object.keys(mix)[0]; };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* ¿se puede explorar en directo esta salida? (saqueo y salidas de la campaña; no visitas ni comercio) */
BK.liveAllowed = (m) => !m.dyn || m.dyn === 'loot';

/* ---------- crear la escena ---------- */
BK.liveCreate = (a, seed = (Math.random() * 1e9) | 0) => {
  const m = BK.EXPEDITIONS.find((x) => x.id === a.id), r = rng(seed), type = BK.liveTypeOf(m);
  const g = {}; for (const k of (a.gear || [])) Object.assign(g, (BK.GEAR[k] && BK.GEAR[k].live) || {});
  const hourNow = (S().time % 1440) / 60, night = hourNow < 6 || hourNow >= 20;
  const risk = m.risk || 1, stir = (S().zones || {})[m.place || m.zone] || 0;
  const len = 1500 + risk * 260;
  const team = a.team.map((id) => { const p = BK.person(id), sk = P(id).skills; return { id, x: 70 - a.team.indexOf(id) * 34, hp: clamp(p ? p.needs.salud : 100, 20, 100), max: 100, cd: 0, dead: false, hit: 0, com: sk.combate || 0, exp: sk.exploracion || 0, dir: 1, ph: Math.random() * 6, atk: 0 }; });
  // infectados: más con el riesgo, la dificultad y lo agitada que esté la zona. Sigilo hace que empiecen dormidos.
  const thr = (BK.D ? BK.D('threat') : 1), nZ = Math.round((3 + risk * 2.4 + stir * 0.6) * thr), mix = mixOf(m), zs = [];
  for (let i = 0; i < nZ; i++) {
    const v = pick(mix, r), z = BK.LIVE_Z[v] || BK.LIVE_Z.errante;
    zs.push({ v, x: 380 + r() * (len - 420), hp: z.hp, cd: 0, st: a.ap === 0 ? 'sleep' : 'idle', dir: r() < 0.5 ? -1 : 1, ph: r() * 6, k: i, wander: r() * 4, tire: z.tire || 0 });
  }
  // contenedores repartidos por el lugar; sus partes suman algo más que el total (no hace falta registrarlo todo)
  const kinds = BOXES[type] || BOXES.pueblo, nB = 5 + Math.min(3, risk), boxes = [];
  for (let i = 0; i < nB; i++) boxes.push({ kind: kinds[i % kinds.length], x: 260 + (i + 0.3 + r() * 0.4) * ((len - 360) / nB), share: 1.25 / nB, prog: 0, need: 2.4 + r() * 1.6, done: false });
  const ammo = (a.sup && a.sup.ammo) || 0;
  const L = { a: a.id, m: m.id, n: m.n, type, len, night, light: !!g.light, seed, team, zs, boxes, lead: 0, ammo, ammo0: ammo, gun: !!g.gun, dmgMul: g.dmg || 1, armor: g.armor || 0, search: g.search || 1,
    carry: g.carry || 1, noise: 0, t: 0, msg: [], exp: [], kills: 0, shots: 0, found: 0, searching: -1, done: false, res: null, ap: a.ap || 0 };
  L.msg.push({ t: 0, s: a.ap === 0 ? 'Entráis en silencio. Muchos infectados aún no se han movido.' : `Llegáis a ${m.n}.` + (night ? ' Es de noche: se ve poco.' : '') });
  return L;
};

const lead = (L) => L.team[L.lead];
const alive = (L) => L.team.filter((t) => !t.dead);
const say = (L, s) => { L.msg.push({ t: L.t, s }); if (L.msg.length > 6) L.msg.shift(); };
const seeR = (L) => (L.night ? (L.light ? 1 : 0.62) : 1);
/* ¿quién de la escena está «a la vista»? susurrantes y ahogados se esconden hasta tenerte cerca */
BK.liveVisible = (L, z) => { const hz = (BK.LIVE_Z[z.v] || {}).hide; if (!hz) return true; const near = Math.min(...alive(L).map((t) => Math.abs(t.x - z.x))); return z.st === 'chase' || near < hz * (L.light ? 1.3 : 1); };

function hurtMember(L, t, z) {
  const zc = BK.LIVE_Z[z.v] || BK.LIVE_Z.errante;
  const dmg = zc.dmg * (1 - L.armor * 0.5) * (0.8 + Math.random() * 0.4);
  t.hp -= dmg; t.hit = 0.35;
  const vv = V()[z.v] || V().errante, bite = vv.bite * 0.3 * (BK.infRiskF ? BK.infRiskF() : 1) * (1 - L.armor);
  if (!L.exp.some((e) => e[0] === t.id) && Math.random() < bite) { L.exp.push([t.id, z.v, 'mordida']); say(L, `${P(t.id).name} recibe una mordida.`); }
  if (t.hp <= 0) { t.hp = 0; t.dead = true; say(L, `${P(t.id).name} cae.`); if (lead(L) === t) { const i = L.team.findIndex((q) => !q.dead); if (i >= 0) { L.lead = i; say(L, `${P(L.team[i].id).name} toma el mando.`); } } }
}
function killZ(L, z, by) {
  z.hp = 0; z.dead = true; L.kills++;
  const zc = BK.LIVE_Z[z.v] || {};
  if (zc.burst) { // la bilis revienta: contagio por fluidos a quien esté cerca
    say(L, 'Una bilis revienta y suelta una nube.');
    for (const t of alive(L)) if (Math.abs(t.x - z.x) < zc.burst && !L.exp.some((e) => e[0] === t.id) && Math.random() < (V().bilis.fluid * 2.2) * (BK.infRiskF ? BK.infRiskF() : 1) * (1 - L.armor)) { L.exp.push([t.id, 'bilis', 'fluidos']); say(L, `${P(t.id).name} se ha manchado de fluidos.`); }
  }
}
const alert = (L, x, r) => { for (const z of L.zs) if (!z.dead && Math.abs(z.x - x) < r && z.st !== 'chase') z.st = 'chase'; };

/* ---------- acciones del jugador ---------- */
BK.liveAct = (L, act) => {
  if (L.done) return { ok: false };
  const me = lead(L); if (!me || me.dead) return { ok: false };
  if (act === 'hit') {
    if (me.cd > 0) return { ok: false, why: 'cd' };
    me.cd = 0.55; me.atk = 0.3; L.noise += 0.4; L.searching = -1;
    const z = L.zs.filter((q) => !q.dead && Math.sign(q.x - me.x || me.dir) === me.dir && Math.abs(q.x - me.x) < 58).sort((p, q) => Math.abs(p.x - me.x) - Math.abs(q.x - me.x))[0];
    if (!z) return { ok: true, miss: true };
    z.hp -= (1 + me.com / 5) * L.dmgMul; z.x += me.dir * 14; if (z.st === 'sleep' || z.st === 'idle') z.st = 'chase';
    if (z.hp <= 0) killZ(L, z, me);
    return { ok: true, hit: true };
  }
  if (act === 'shoot') {
    if (L.ammo <= 0) { say(L, 'Sin munición.'); return { ok: false, why: 'ammo' }; }
    if (me.cd > 0) return { ok: false, why: 'cd' };
    me.cd = 0.75; me.atk = 0.3; L.ammo--; L.shots++; L.searching = -1;
    L.noise += 4; alert(L, me.x, 520 + (L.gun ? 0 : 120));
    const z = L.zs.filter((q) => !q.dead && BK.liveVisible(L, q) && Math.sign(q.x - me.x || me.dir) === me.dir && Math.abs(q.x - me.x) < (L.gun ? 420 : 300)).sort((p, q) => Math.abs(p.x - me.x) - Math.abs(q.x - me.x))[0];
    if (z && Math.random() < 0.55 + me.com * 0.04 + (L.gun ? 0.15 : 0)) { z.hp -= L.gun ? 3 : 2; if (z.hp <= 0) killZ(L, z, me); return { ok: true, hit: true }; }
    return { ok: true, miss: true };
  }
  if (act === 'search') {
    const i = L.boxes.findIndex((b) => !b.done && Math.abs(b.x - me.x) < 46);
    if (i < 0) return { ok: false, why: 'Acércate a algo que registrar' };
    if (L.zs.some((z) => !z.dead && z.st === 'chase' && Math.abs(z.x - me.x) < 110)) return { ok: false, why: 'Hay infectados encima: no puedes registrar ahora' };
    L.searching = L.searching === i ? -1 : i; return { ok: true };
  }
  if (act === 'lead') { // pasar el mando a la siguiente persona viva
    const n = L.team.length; for (let k = 1; k <= n; k++) { const j = (L.lead + k) % n; if (!L.team[j].dead) { L.lead = j; L.searching = -1; return { ok: true }; } }
    return { ok: false };
  }
  if (act === 'exit') {
    if (me.x > 110) return { ok: false, why: 'Volved a la entrada (a la izquierda) para salir' };
    BK.liveFinish(L, 'exit'); return { ok: true };
  }
  return { ok: false };
};
BK.liveCanSearch = (L) => { const me = lead(L); return me && L.boxes.findIndex((b) => !b.done && Math.abs(b.x - me.x) < 46); };

/* ---------- paso de simulación ---------- dir: -1 / 0 / 1 (lo que pide el jugador) */
BK.liveStep = (L, dt, dir = 0) => {
  if (L.done) return;
  dt = Math.min(dt, 0.1); L.t += dt; L.noise = Math.max(0, L.noise - dt * 0.35);
  const me = lead(L), team = alive(L);
  if (!me || !team.length) return BK.liveFinish(L, 'wiped');
  // líder
  if (dir) { L.searching = -1; me.dir = dir; me.x = clamp(me.x + dir * (118 + me.exp * 4) * dt, 20, L.len - 20); me.ph += dt * 6; me.moving = true; } else me.moving = false;
  // registrar
  if (L.searching >= 0) {
    const b = L.boxes[L.searching];
    if (!b || b.done || Math.abs(b.x - me.x) > 50) L.searching = -1;
    else { b.prog += dt * L.search * (1 + me.exp * 0.05) / b.need; L.noise += dt * 0.12; if (b.prog >= 1) { b.prog = 1; b.done = true; L.found += b.share; L.searching = -1; say(L, `${BK.LIVE_BOX_N[b.kind]}: registrado.`); } }
  }
  // el resto sigue al líder, en fila detrás
  let k = 0;
  for (const t of L.team) {
    t.cd = Math.max(0, t.cd - dt); t.hit = Math.max(0, t.hit - dt); t.atk = Math.max(0, t.atk - dt);
    if (t.dead || t === me) continue; k++;
    const goal = me.x - me.dir * 30 * k, d = goal - t.x;
    if (Math.abs(d) > 6) { t.x += Math.sign(d) * Math.min(Math.abs(d), (128 + t.exp * 4) * dt); t.dir = Math.sign(d); t.ph += dt * 6; t.moving = true; } else { t.moving = false; t.dir = me.dir; }
    // se defienden solos (más débiles que con control directo)
    const z = L.zs.find((q) => !q.dead && Math.abs(q.x - t.x) < 44 && q.st === 'chase');
    if (z && t.cd <= 0) { t.cd = 1.05; t.atk = 0.3; t.dir = Math.sign(z.x - t.x) || 1; z.hp -= (0.7 + t.com / 7) * L.dmgMul; L.noise += 0.3; if (z.hp <= 0) killZ(L, z, t); }
  }
  // infectados
  const sr = seeR(L);
  for (const z of L.zs) {
    if (z.dead) continue;
    const zc = BK.LIVE_Z[z.v] || BK.LIVE_Z.errante;
    z.cd = Math.max(0, z.cd - dt);
    const tgt = team.reduce((b, t) => (!b || Math.abs(t.x - z.x) < Math.abs(b.x - z.x) ? t : b), null), dist = Math.abs(tgt.x - z.x);
    if (z.st === 'sleep') { if (dist < 70 + L.noise * 40) z.st = 'chase'; continue; }
    if (z.st === 'idle') {
      if (dist < (zc.see + L.noise * 60) * (L.night ? 1.15 : 1) * (sr < 1 ? 1.1 : 1)) { z.st = 'chase'; if (z.v === 'susurrante') say(L, 'Una voz llama desde la oscuridad… no es de nadie.'); }
      else { z.wander -= dt; if (z.wander <= 0) { z.dir = -z.dir; z.wander = 2 + Math.random() * 4; } z.x = clamp(z.x + z.dir * zc.spd * 0.4 * dt, 10, L.len - 10); z.ph += dt * 3; }
      continue;
    }
    // persiguiendo
    z.dir = Math.sign(tgt.x - z.x) || z.dir;
    let spd = zc.chase; if (zc.tire) { z.tire -= dt; if (z.tire < 0) spd = zc.spd; if (z.tire < -4) z.tire = zc.tire; }
    if (dist > 22) { z.x += z.dir * Math.min(spd * dt, dist - 20); z.ph += dt * (spd > 80 ? 8 : 4); }
    else if (z.cd <= 0) { z.cd = zc.cd; hurtMember(L, tgt, z); }
    if (dist > 900) z.st = 'idle';
  }
  // el ruido fuerte atrae a más desde los bordes
  if (L.noise > 6 && Math.random() < dt * 0.25) { const v = pick(mixOf(BK.EXPEDITIONS.find((x) => x.id === L.m)), Math.random); L.zs.push({ v, x: me.x + (Math.random() < 0.5 ? -1 : 1) * 520, hp: (BK.LIVE_Z[v] || BK.LIVE_Z.errante).hp, cd: 0, st: 'chase', dir: 1, ph: 0, k: L.zs.length, wander: 2, tire: (BK.LIVE_Z[v] || {}).tire || 0 }); say(L, 'El ruido atrae a más infectados.'); }
  if (!alive(L).length) BK.liveFinish(L, 'wiped');
};

/* ---------- final de la escena ---------- */
BK.liveFinish = (L, how) => {
  if (L.done) return L.res;
  L.done = true;
  const f = clamp(L.found, 0, Math.min(1, L.carry)) * (L.carry > 1 ? 1 : 1);
  const dead = L.team.filter((t) => t.dead).map((t) => t.id), surv = L.team.filter((t) => !t.dead);
  const out = !surv.length ? 'fail' : f >= 0.7 ? 'ok' : f >= 0.25 ? 'partial' : 'fail';
  const hurt = surv.filter((t) => t.hp < 60).map((t) => t.id);
  const hp = {}; for (const t of L.team) hp[t.id] = Math.round(t.hp);
  L.res = { out, f: Math.round(f * 100) / 100, dead, hurt, hp, exp: L.exp.filter((e) => !dead.includes(e[0])), kills: L.kills, shots: L.shots, ammoLeft: L.ammo, how };
  return L.res;
};
BK.liveCommit = (a, L) => { // guarda el resultado en la expedición: resolveExpedition lo usará en lugar de la tirada
  const r = L.res || BK.liveFinish(L, 'exit');
  a.live = r; a.liveAsked = true;
  if (a.sup) a.sup.ammoSpent = L.ammo0 - L.ammo;
};

/* ---------- cuándo se ofrece ---------- */
BK.on('expedition-sent', ({ a }) => { if (a.opt && a.opt.live) a.liveAt = a.t0 + (a.ends - a.t0) * 0.45; });
BK.on('step', () => {
  const s = S(); if (!s || !s.expeditions) return;
  for (const a of s.expeditions.active) if (a.opt && a.opt.live && !a.live && !a.liveAsked && s.time >= (a.liveAt || a.t0)) { a.liveAsked = true; BK.emit('live-ready', a); }
});
/* tras cargar, una escena que se quedó a medias se vuelve a ofrecer */
BK.on('load', () => { const s = S(); if (s && s.expeditions) for (const a of s.expeditions.active) if (a.opt && a.opt.live && !a.live) a.liveAsked = false; });

/* mordidas y contagios de la escena (sim-infection no tira dados para las salidas en directo) */
BK.on('expedition-result', ({ m, a }) => {
  if (!a || !a.live || !BK.expose) return;
  for (const [id, v, kind] of a.live.exp) { const p = BK.person(id); if (p && !p.dead && !p.inf) BK.expose(id, v, `en ${m.n}`, kind); }
  const s = S(), L = a.live;
  if (L.ammoLeft > 0 && L.dead.length < a.team.length) s.res.ammo = (s.res.ammo || 0) + L.ammoLeft; // la munición que no se gastó vuelve
  if (L.shots) { const z = s.zones || (s.zones = {}), zk = m.place || m.zone; if (zk) z[zk] = (z[zk] || 0) + Math.min(1.5, L.shots * 0.06); } // los disparos agitan la zona
});
})();
