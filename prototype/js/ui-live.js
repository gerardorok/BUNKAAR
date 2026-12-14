/* BUNKAAR · Exploración en directo: escena, controles y aviso de llegada (v0.11). La simulación está en sim-live.js.
   Controles · táctil: botones en pantalla (mantén ◀ ▶ para caminar) · teclado: ← → o A D caminar, Espacio o J golpear,
   F o K disparar, E registrar, Tab cambiar de líder, S salir (en la entrada). */
(function () {
'use strict';
const { $, esc, toast, openModal, closeModal, queueModal } = BK.UI;
const P = (id) => BK.PEOPLE.find((x) => x.id === id);
let L = null, A = null, cv = null, c = null, raf = 0, last = 0, held = { l: 0, r: 0 }, keys = { l: 0, r: 0 }, prevSpeed = 0, scene = null, ended = false;

/* ---------- escenario (formas generadas una vez por escena, con semilla) ---------- */
function rng(seed) { let s = seed >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function buildScene(L) {
  const r = rng(L.seed + 11), far = [], mid = [], ty = L.type, W = L.len + 800;
  const add = (arr, o) => arr.push(o);
  for (let x = -400; x < W; ) {
    if (ty === 'ciudad') { const w = 60 + r() * 90; add(far, { k: 'tower', x, w, h: 120 + r() * 140, win: r() }); x += w + 6 + r() * 20; }
    else if (ty === 'fabrica' || ty === 'base') { const w = 110 + r() * 120; add(far, { k: 'shed', x, w, h: 60 + r() * 40, chim: r() < 0.5 }); x += w + 20 + r() * 60; }
    else if (ty === 'hospital' || ty === 'laboratorio') { const w = 160 + r() * 120; add(far, { k: 'tower', x, w, h: 90 + r() * 50, win: 0.9, cross: ty === 'hospital' && r() < 0.5 }); x += w + 40 + r() * 80; }
    else if (ty === 'supermercado') { const w = 220 + r() * 140; add(far, { k: 'shed', x, w, h: 50 + r() * 14, sign: true }); x += w + 60 + r() * 80; }
    else if (ty === 'bosque') { const w = 26 + r() * 40; add(far, { k: 'tree', x, w, h: 70 + r() * 90 }); x += w * 0.6 + r() * 14; }
    else if (ty === 'embalse') { const w = 200 + r() * 200; add(far, { k: 'hill', x, w, h: 40 + r() * 60 }); x += w * 0.7; }
    else if (ty === 'carretera' || ty === 'abandonada') { const w = 160 + r() * 200; add(far, { k: 'hill', x, w, h: 30 + r() * 50 }); if (r() < 0.6) add(far, { k: 'pole', x: x + w * 0.5, w: 4, h: 90 }); x += w * 0.8; }
    else if (ty === 'estacion') { const w = 140 + r() * 90; add(far, { k: 'shed', x, w, h: 50 + r() * 30, canopy: true }); x += w + 40 + r() * 70; }
    else { const w = 60 + r() * 50; add(far, { k: 'house', x, w, h: 46 + r() * 34 }); x += w + 10 + r() * 50; }
  }
  for (let x = -300; x < W; x += 120 + r() * 260) add(mid, { k: r() < 0.5 ? 'rubble' : (ty === 'bosque' ? 'bush' : 'fence'), x, w: 30 + r() * 60, h: 8 + r() * 18 });
  return { far, mid };
}
const PAL = {
  day: { sky: ['#5b646d', '#a99a82'], far: '#3a3d40', far2: '#45494c', mid: '#2b2b29', ground: '#4a4438', road: '#38383a', win: 'rgba(30,32,34,.8)' },
  night: { sky: ['#0a0e15', '#1b2430'], far: '#151a20', far2: '#1b2129', mid: '#121417', ground: '#24221e', road: '#1f2022', win: 'rgba(255,200,110,.10)' }
};

/* ---------- dibujo ---------- */
function draw() {
  const W = cv.width, H = cv.height, dpr = cv._dpr, pal = L.night ? PAL.night : PAL.day;
  const sc = (H / dpr) / 300, gy = 245, vw = (W / dpr) / sc, me = L.team[L.lead];
  const cam = Math.max(-20, Math.min(L.len - vw + 20, (me ? me.x : 0) - vw * 0.38));
  c.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, pal.sky[0]); g.addColorStop(1, pal.sky[1]); c.fillStyle = g; c.fillRect(0, 0, vw, gy);
  // capa lejana (paralaje 0,35)
  c.save(); c.translate(-cam * 0.35, 0);
  for (const o of scene.far) {
    if (o.x - cam * 0.35 > vw + 40 || o.x + o.w - cam * 0.35 < -40) continue;
    c.fillStyle = pal.far;
    if (o.k === 'tower') { c.fillRect(o.x, gy - o.h, o.w, o.h); c.fillStyle = pal.win; for (let yy = gy - o.h + 10; yy < gy - 14; yy += 16) for (let xx = o.x + 7; xx < o.x + o.w - 8; xx += 13) if (((xx * 7 + yy * 3) % 11) / 11 < o.win) c.fillRect(xx, yy, 6, 8); if (o.cross) { c.fillStyle = '#7a3a34'; c.fillRect(o.x + o.w / 2 - 3, gy - o.h - 16, 6, 16); c.fillRect(o.x + o.w / 2 - 8, gy - o.h - 11, 16, 6); } }
    else if (o.k === 'shed') { c.fillRect(o.x, gy - o.h, o.w, o.h); c.beginPath(); c.moveTo(o.x - 4, gy - o.h); c.lineTo(o.x + o.w / 2, gy - o.h - 16); c.lineTo(o.x + o.w + 4, gy - o.h); c.fill(); if (o.chim) c.fillRect(o.x + o.w * 0.7, gy - o.h - 60, 10, 60); if (o.sign) { c.fillStyle = pal.far2; c.fillRect(o.x + o.w * 0.3, gy - o.h - 14, o.w * 0.4, 12); } if (o.canopy) { c.fillStyle = pal.far2; c.fillRect(o.x - 30, gy - 40, o.w + 60, 5); } }
    else if (o.k === 'house') { c.fillRect(o.x, gy - o.h, o.w, o.h); c.beginPath(); c.moveTo(o.x - 5, gy - o.h); c.lineTo(o.x + o.w / 2, gy - o.h - o.w * 0.35); c.lineTo(o.x + o.w + 5, gy - o.h); c.fill(); c.fillStyle = pal.win; c.fillRect(o.x + o.w * 0.3, gy - o.h * 0.65, 8, 10); }
    else if (o.k === 'tree') { c.beginPath(); c.moveTo(o.x, gy); c.lineTo(o.x + o.w / 2, gy - o.h); c.lineTo(o.x + o.w, gy); c.fill(); }
    else if (o.k === 'hill') { c.beginPath(); c.moveTo(o.x - o.w * 0.2, gy); c.quadraticCurveTo(o.x + o.w / 2, gy - o.h * 2, o.x + o.w * 1.2, gy); c.fill(); }
    else if (o.k === 'pole') { c.fillRect(o.x, gy - o.h, 3, o.h); c.fillRect(o.x - 12, gy - o.h + 6, 27, 3); }
  }
  c.restore();
  // velo atmosférico: separa los planos y evita que el fondo parezca una silueta plana.
  const haze = c.createLinearGradient(0, gy - 115, 0, gy + 18);
  haze.addColorStop(0, 'rgba(190,174,145,0)');
  haze.addColorStop(0.72, L.night ? 'rgba(75,91,105,.08)' : 'rgba(205,184,151,.16)');
  haze.addColorStop(1, 'rgba(20,18,16,0)');
  c.fillStyle = haze; c.fillRect(0, gy - 115, vw, 135);
  // suelo
  c.fillStyle = pal.ground; c.fillRect(0, gy, vw, 300 - gy);
  // textura de pavimento/tierra, determinista respecto al desplazamiento de cámara.
  c.save(); c.globalAlpha = L.night ? 0.18 : 0.22;
  const grainStart = -(((cam * 0.72) % 29) + 29) % 29;
  for (let x = grainStart; x < vw + 24; x += 29) {
    const seed = Math.abs(Math.floor((x + cam * 0.72) * 17)) % 13;
    const yy = gy + 42 + seed * 1.45;
    c.fillStyle = seed % 3 ? '#171715' : '#b8a58a';
    c.fillRect(x + (seed % 5) * 1.7, yy, 2 + seed % 4, 0.8);
    if (seed % 4 === 0) { c.strokeStyle = '#171715'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, yy + 5); c.lineTo(x + 5 + seed, yy + 4); c.stroke(); }
  }
  c.restore();
  if (L.type === 'ciudad' || L.type === 'carretera' || L.type === 'abandonada' || L.type === 'supermercado') { c.fillStyle = pal.road; c.fillRect(0, gy + 6, vw, 30); c.fillStyle = 'rgba(230,220,160,.25)'; for (let x = -((cam) % 80); x < vw; x += 80) c.fillRect(x, gy + 20, 34, 2); }
  if (L.type === 'estacion') { c.fillStyle = '#2a2622'; c.fillRect(0, gy + 14, vw, 4); c.fillRect(0, gy + 26, vw, 4); c.fillStyle = '#3a3128'; for (let x = -((cam) % 26); x < vw; x += 26) c.fillRect(x, gy + 12, 6, 20); }
  if (L.type === 'embalse') { c.fillStyle = L.night ? '#0f1a22' : '#3a5560'; c.fillRect(0, gy - 8, vw, 8); }
  c.save(); c.translate(-cam, 0);
  // entrada (salida)
  c.fillStyle = 'rgba(79,209,181,.18)'; c.fillRect(0, gy - 90, 110, 90); c.fillStyle = '#4fd1b5'; c.font = '700 11px Barlow, sans-serif'; c.fillText('◀ SALIDA', 14, gy - 96);
  // capa cercana: siluetas con volumen, no simples manchas planas.
  c.fillStyle = pal.mid;
  for (const o of scene.mid) {
    if (o.x - cam > vw + 40 || o.x + o.w - cam < -40) continue;
    if (o.k === 'fence') {
      c.fillStyle = '#242522'; for (let x = o.x; x < o.x + o.w; x += 7) { c.fillRect(x, gy - o.h - 14, 2, o.h + 14); c.fillRect(x-1,gy-o.h-14,4,1); }
      c.fillRect(o.x, gy - o.h - 8, o.w, 2); c.fillStyle = pal.mid;
    } else if (o.k === 'bush') {
      c.fillStyle = '#28352b'; for(let j=0;j<5;j++){ c.beginPath(); c.ellipse(o.x+o.w*(.12+j*.18),gy-o.h*.45-(j%2)*3,o.w*.17,o.h*(.65+(j%3)*.12),0,0,Math.PI*2); c.fill(); }
      c.fillStyle = '#18231d'; c.fillRect(o.x+o.w*.45,gy-o.h*.5,o.w*.08,o.h*.5); c.fillStyle=pal.mid;
    } else {
      c.fillStyle = '#242321'; c.beginPath(); c.moveTo(o.x,gy); c.lineTo(o.x+o.w*.12,gy-o.h*.55); c.lineTo(o.x+o.w*.28,gy-o.h*.4); c.lineTo(o.x+o.w*.43,gy-o.h); c.lineTo(o.x+o.w*.66,gy-o.h*.35); c.lineTo(o.x+o.w*.84,gy-o.h*.62); c.lineTo(o.x+o.w,gy); c.closePath(); c.fill();
      c.fillStyle='rgba(190,166,126,.12)'; c.fillRect(o.x+o.w*.2,gy-o.h*.35,o.w*.18,1.2); c.fillStyle=pal.mid;
    }
  }
  // vegetación o cascotes en primer plano, desplazamiento distinto para reforzar la escala.
  if (L.type === 'bosque') {
    c.save(); c.globalAlpha = L.night ? .24 : .32; c.fillStyle = '#17251d';
    for(let x=-((cam*.92)%94);x<vw+30;x+=94){ c.beginPath(); c.moveTo(x,gy+18); c.lineTo(x+9,gy-12); c.lineTo(x+17,gy+18); c.fill(); c.fillRect(x+11,gy+5,3,22); }
    c.restore();
  } else if (['ciudad','fabrica','abandonada'].includes(L.type)) {
    c.save(); c.globalAlpha=.28; c.fillStyle='#171817';
    for(let x=-((cam*.88)%118);x<vw+30;x+=118){ c.beginPath(); c.moveTo(x,gy+22); c.lineTo(x+18,gy-5); c.lineTo(x+34,gy+22); c.fill(); c.fillRect(x+15,gy+2,5,20); }
    c.restore();
  }
  // contenedores
  L.boxes.forEach((b, i) => {
    if (b.x - cam > vw + 60 || b.x - cam < -60) return;
    drawBox(c, b, gy, L.night);
    if (!b.done && b.prog > 0) { c.fillStyle = '#000a'; c.fillRect(b.x - 20, gy - 70, 40, 5); c.fillStyle = '#ffc857'; c.fillRect(b.x - 20, gy - 70, 40 * b.prog, 5); }
    const me2 = L.team[L.lead]; if (!b.done && me2 && Math.abs(b.x - me2.x) < 46) { c.fillStyle = '#ffc857'; c.font = '700 10px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText(L.searching === i ? 'Registrando…' : 'Registrar (E)', b.x, gy - 122); c.textAlign = 'left'; }
  });
  // infectados
  for (const z of L.zs) {
    if (z.x - cam > vw + 60 || z.x - cam < -60) continue;
    if (z.dead) { c.save(); c.globalAlpha = 0.6; c.fillStyle = '#1d1a16'; c.fillRect(z.x - 16, gy - 4, 32, 4); c.restore(); continue; }
    const vis = BK.liveVisible(L, z); c.save(); c.globalAlpha = vis ? 1 : 0.12;
    BK.drawZombie(c, z.x, gy, z.dir, z.ph, z.k, z.v, 1.25);
    c.restore();
    if (vis && z.st === 'chase') { c.fillStyle = '#ff6b57'; c.font = '700 12px Barlow, sans-serif'; c.fillText('!', z.x - 2, gy - 124); }
  }
  // equipo
  L.team.forEach((t, i) => {
    const d = BK.PERSON[t.id]; if (!d) return;
    if (t.dead) { BK.drawPerson(c, t.x, gy, d.look, { id: t.id, dir: t.dir, ph: 0, pose: 'lie', s: 1.3, live: 1 }); return; }
    c.save(); if (t.hit > 0) c.globalAlpha = 0.65 + Math.sin(L.t * 60) * 0.3;
    BK.drawPerson(c, t.x, gy, d.look, { id: t.id, dir: t.dir, ph: t.ph, pose: t.atk > 0 ? 'work' : t.moving ? 'walk' : 'stand', work: t.atk > 0 ? 'train' : undefined, emo: t.hp < 40 ? 'fear' : null, s: 1.3, live: 1 });
    c.restore();
    if (i === L.lead) { c.fillStyle = '#ffc857'; c.beginPath(); c.moveTo(t.x - 5, gy - 112); c.lineTo(t.x + 5, gy - 112); c.lineTo(t.x, gy - 105); c.fill(); }
  });
  c.restore();
  // polvo suspendido y pequeñas motas de luz: movimiento sutil, en coordenadas de pantalla.
  c.save();
  for (let i = 0; i < 16; i++) {
    const px = ((i * 67 + L.t * (5 + (i % 4) * 2)) % (vw + 12)) - 6;
    const py = 58 + ((i * 37 + Math.sin(L.t * 0.7 + i) * 8) % 145);
    c.globalAlpha = (L.night ? 0.12 : 0.075) + (i % 3) * 0.025;
    c.fillStyle = L.night ? '#d6d0b7' : '#f0dfbd';
    c.beginPath(); c.arc(px, py, i % 5 === 0 ? 1.15 : 0.65, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  // noche: solo se ve alrededor del grupo (más con linternas)
  if (L.night && me) {
    const lx = me.x - cam, rad = L.light ? 260 : 150, gr = c.createRadialGradient(lx, gy - 40, 20, lx, gy - 40, rad);
    gr.addColorStop(0, 'rgba(5,7,10,0)'); gr.addColorStop(1, 'rgba(5,7,10,.88)'); c.fillStyle = gr; c.fillRect(0, 0, vw, 300);
  }
}
function drawBox(c, b, gy, night) {
  const x = b.x, k = b.kind, dim = b.done ? 0.45 : 1; c.save(); c.globalAlpha = dim;
  const col = { coche: '#5a4a3a', armario: '#4c4034', caja: '#7a6040', puerta: '#463a30', nevera: '#8c8c84', taquilla: '#4a5660', botiquin: '#9a3a34', camilla: '#7a7a74', estante: '#5a5048', maletero: '#4a3e36', vagon: '#5a3a2a' }[k] || '#6a5a48';
  c.fillStyle = col;
  if (k === 'coche' || k === 'maletero') { c.fillRect(x - 40, gy - 22, 80, 16); c.fillRect(x - 24, gy - 36, 44, 15); c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(x - 24, gy - 5, 6, 0, 7); c.arc(x + 24, gy - 5, 6, 0, 7); c.fill(); c.fillStyle = '#2a3a44'; c.fillRect(x - 20, gy - 33, 16, 10); }
  else if (k === 'vagon') { c.fillRect(x - 50, gy - 54, 100, 44); c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(x - 30, gy - 6, 7, 0, 7); c.arc(x + 30, gy - 6, 7, 0, 7); c.fill(); }
  else if (k === 'puerta') { c.fillRect(x - 16, gy - 50, 32, 50); c.fillStyle = '#c8a46a'; c.fillRect(x + 8, gy - 26, 3, 3); }
  else if (k === 'caja') { c.fillRect(x - 22, gy - 18, 22, 18); c.fillRect(x + 2, gy - 18, 18, 18); c.fillRect(x - 12, gy - 34, 22, 16); c.strokeStyle = '#3a2a1a'; c.strokeRect(x - 22, gy - 18, 22, 18); c.strokeRect(x - 12, gy - 34, 22, 16); }
  else if (k === 'botiquin') { c.fillStyle = '#d8d4c8'; c.fillRect(x - 13, gy - 58, 26, 20); c.fillStyle = col; c.fillRect(x - 2, gy - 55, 4, 14); c.fillRect(x - 7, gy - 50, 14, 4); }
  else { c.fillRect(x - 15, gy - 46, 30, 46); c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(x, gy - 46); c.lineTo(x, gy); c.stroke(); }
  c.restore();
}

/* ---------- interfaz ---------- */
let hudT = 0;
function hud() {
  const me = L.team[L.lead], f = Math.round(Math.min(L.found, 1) * 100), nb = BK.liveCanSearch(L), tw = $('#lvTeam');
  if (!tw.children.length) {
    tw.innerHTML = L.team.map((t, i) => `<button class="lvp" data-lv="${i}"><b>${esc(P(t.id).name)}</b><i><u></u></i></button>`).join('');
    for (const b of tw.querySelectorAll('[data-lv]')) b.onclick = () => { const i = +b.dataset.lv; if (L && !L.team[i].dead) { L.lead = i; L.searching = -1; } };
  }
  L.team.forEach((t, i) => { const b = tw.children[i], u = b.querySelector('u'); b.classList.toggle('on', i === L.lead); b.classList.toggle('dead', t.dead); u.style.width = t.hp + '%'; u.style.background = t.hp < 40 ? 'var(--red)' : t.hp < 60 ? 'var(--amber)' : 'var(--teal)'; });
  $('#lvLoot').style.width = f + '%'; $('#lvLootN').textContent = `${f} %`;
  $('#lvNoise').style.width = Math.min(100, L.noise * 12) + '%';
  $('#lvShoot').querySelector('small').textContent = L.ammo; $('#lvShoot').classList.toggle('off', L.ammo <= 0);
  $('#lvSearch').classList.toggle('off', nb < 0); $('#lvSearch').classList.toggle('on', L.searching >= 0); $('#lvExit').classList.toggle('off', !me || me.x > 110);
  const mh = L.msg.slice(-3).map((m) => `<p>${esc(m.s)}</p>`).join(''); if ($('#lvMsg')._h !== mh) { $('#lvMsg').innerHTML = mh; $('#lvMsg')._h = mh; }
}
function act(k) { if (!L || L.done) return; const r = BK.liveAct(L, k); if (r && r.why && r.why.length > 3) toast(esc(r.why), 'bad'); }
function loop(ts) {
  if (!L) return;
  const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
  const dir = (held.r || keys.r) - (held.l || keys.l);
  BK.liveStep(L, dt, dir);
  draw();
  if (ts - hudT > 120 || L.done) { hudT = ts; hud(); }
  if (L.done && !ended) { ended = true; summary(); }
  raf = requestAnimationFrame(loop);
}
function resize() { if (!cv) return; const dpr = Math.min(2, devicePixelRatio || 1); cv._dpr = dpr; cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); }
function onKey(e) {
  if (!L) return;
  const k = e.key.toLowerCase(), down = e.type === 'keydown';
  const map = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' };
  if (map[k]) keys[map[k]] = down ? 1 : 0;
  else if (down && !e.repeat) { if (k === ' ' || k === 'j') act('hit'); else if (k === 'f' || k === 'k') act('shoot'); else if (k === 'e') act('search'); else if (k === 'tab') act('lead'); else if (k === 's') act('exit'); }
  e.preventDefault(); e.stopPropagation();
}
function hold(el, k) {
  const on = (e) => { e.preventDefault(); held[k] = 1; }, off = () => { held[k] = 0; };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
}
function summary() {
  const r = L.res, cls = r.out === 'ok' ? 'good' : r.out === 'partial' ? 'amber' : 'bad';
  const nm = (id) => esc(P(id).name);
  $('#lvEnd').innerHTML = `<div class="lvbox"><h2 class="${cls}">${{ ok: 'Buen saqueo', partial: 'Saqueo a medias', fail: 'Sin botín' }[r.out]}</h2>
    <p>${r.how === 'wiped' ? 'Nadie del equipo ha salido con vida.' : `Registrado: ${Math.round(r.f * 100)} % de lo que había. Infectados abatidos: ${r.kills}. Disparos: ${r.shots}.`}</p>
    ${r.hurt.length ? `<p>Heridos: ${r.hurt.map(nm).join(', ')}.</p>` : ''}${r.dead.length ? `<p class="bad">Caídos: ${r.dead.map(nm).join(', ')}.</p>` : ''}
    ${r.exp.length ? `<p class="bad">${r.exp.map((e) => `${nm(e[0])}: ${e[2] === 'mordida' ? 'mordida' : 'contacto con fluidos'}`).join(' · ')}.</p>` : ''}
    <p class="mute">El equipo emprende el regreso. El botín llega con ellos al refugio.</p>
    <button class="btn pri" id="lvDone">Volver al refugio</button></div>`;
  $('#lvEnd').hidden = false;
  $('#lvDone').onclick = close;
}
function close() {
  if (!L) return;
  if (!L.done) BK.liveFinish(L, 'exit');
  BK.liveCommit(A, L);
  cancelAnimationFrame(raf); removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true); removeEventListener('resize', resize);
  const ov = $('#live'); if (ov) ov.remove();
  L = null; A = null; BK.setSpeed(prevSpeed || 1); BK.changed && BK.changed();
}
BK.UI.openLive = (a, seed) => {
  if (L) return;
  A = a; L = BK.liveCreate(a, seed); scene = buildScene(L); ended = false; last = 0; hudT = 0; held = { l: 0, r: 0 }; keys = { l: 0, r: 0 };
  prevSpeed = BK.S.speed; BK.setSpeed(0);
  const ov = document.createElement('div'); ov.id = 'live';
  ov.innerHTML = `<canvas id="lvCv"></canvas>
    <div class="lvtop"><div class="lvname"><b>${esc(L.n)}</b><small>${L.night ? 'Noche' : 'Día'}${L.light ? ' · linternas' : ''}${L.gun ? ' · armas de fuego' : ''}</small></div>
      <div class="lvbars"><span>Botín <b id="lvLootN"></b></span><i><u id="lvLoot"></u></i><span>Ruido</span><i class="nz"><u id="lvNoise"></u></i></div>
      <div id="lvTeam" class="lvteam"></div></div>
    <div id="lvMsg" class="lvmsg"></div>
    <div class="lvctl"><div class="lvmove"><button id="lvL" aria-label="Izquierda">◀</button><button id="lvR" aria-label="Derecha">▶</button></div>
      <div class="lvacts"><button id="lvExit">Salir</button><button id="lvSearch">Registrar</button><button id="lvShoot">Disparar <small></small></button><button id="lvHit" class="pri">Golpear</button></div></div>
    <div id="lvEnd" class="lvend" hidden></div>`;
  document.body.appendChild(ov);
  cv = $('#lvCv'); c = cv.getContext('2d'); resize();
  hold($('#lvL'), 'l'); hold($('#lvR'), 'r');
  $('#lvHit').onclick = () => act('hit'); $('#lvShoot').onclick = () => act('shoot'); $('#lvSearch').onclick = () => act('search'); $('#lvExit').onclick = () => act('exit');
  addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true); addEventListener('resize', resize);
  hud(); raf = requestAnimationFrame(loop);
};
BK.UI.liveState = () => L;

/* ---------- aviso al llegar ---------- */
BK.on('live-ready', (a) => { a._pending = true; queueModal(() => {
  a._pending = false; a._shownT = performance.now();
  const m = BK.EXPEDITIONS.find((x) => x.id === a.id); if (!m || !BK.S.expeditions.active.includes(a)) return;
  const sp = BK.S.speed; BK.setSpeed(0);
  openModal(`<div class="wh">${BK.icon('flag', 'currentColor')}<h2>Llegada: ${esc(m.n)}</h2><button class="x" aria-label="Cerrar">×</button></div>
  <div class="wb pad"><p>${esc(a.team.map((id) => P(id).name).join(', '))} ${a.team.length > 1 ? 'han llegado' : 'ha llegado'}. Puedes tomar el control y registrar el lugar tú, o dejar que lo resuelvan solos (tirada con la probabilidad estimada, ${a.odds} %).</p>
  <p class="mute">En directo: camina con ◀ ▶, registra contenedores, golpea o dispara (gasta munición y hace ruido) y vuelve a la entrada para salir. Lo que pase en la escena es lo que pasa: heridas, mordidas y muertes son reales.</p>
  <div class="row"><button class="btn" id="lvAuto">Que lo resuelvan solos</button><button class="btn pri" id="lvGo">Tomar el control</button></div></div>`, 'small');
  $('#lvAuto').onclick = () => { a.opt.live = false; closeModal(); BK.setSpeed(sp || 1); };
  $('#lvGo').onclick = () => { closeModal(); BK.setSpeed(sp || 1); BK.UI.openLive(a); };
  const x = document.querySelector('#win .x'); if (x) x.onclick = () => { a.liveAsked = false; a.liveAt = BK.S.time + 30; closeModal(); BK.setSpeed(sp || 1); };
}); });

/* si otra ventana tapó el aviso antes de elegir, se vuelve a ofrecer */
BK.on('tick', () => {
  if (L || !BK.S || !BK.S.expeditions || document.querySelector('#lvGo')) return;
  for (const a of BK.S.expeditions.active) if (a.opt && a.opt.live && a.liveAsked && !a.live && !a._pending && performance.now() - (a._shownT || 0) > 4000) { BK.emit('live-ready', a); return; }
});

/* la estimación deja claro que en directo manda la escena */
const baseOdds = BK.expOdds;
BK.expOdds = (m, team, sup, ap, opt = {}) => { const o = baseOdds(m, team, sup, ap, opt); if (opt && opt.live) o.notes.unshift('En directo: al llegar tomas el control. La probabilidad solo se usa si decides no jugar la escena.'); return o; };
})();
