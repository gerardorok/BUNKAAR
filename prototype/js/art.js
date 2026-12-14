/* BUNKAAR — arte procedural: sprites, retratos, iconos y mapas. */
(() => {
const BK = window.BK;

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const k = f < 0 ? 0 : 255, t = Math.abs(f);
  r = Math.round(r + (k - r) * t); g = Math.round(g + (k - g) * t); b = Math.round(b + (k - b) * t);
  return `rgb(${r},${g},${b})`;
}
BK.shade = shade;

/* ---------- Sprite de superviviente (≈42 px de alto) ---------- */
BK.drawPerson = function (c, x, y, L, o = {}) {
  const s = o.s || 1, dir = o.dir || 1, ph = o.ph || 0, pose = o.pose || 'stand';
  const acc = L.acc || [];
  c.save();
  c.translate(x, y);
  if (pose === 'lie') { c.rotate(-Math.PI / 2); }
  c.scale(s * dir, s);
  c.lineCap = 'round';
  if (pose !== 'lie') { c.fillStyle = 'rgba(0,0,0,.4)'; ell(c, 0, 0, 10, 2.6); c.fill(); }

  const walk = pose === 'walk', sit = pose === 'sit';
  const sw = walk ? Math.sin(ph) * 0.55 : 0;
  const bob = walk ? Math.abs(Math.cos(ph)) * 1.3 : pose === 'work' ? Math.sin(ph * 0.5) * 0.5 : Math.sin(ph * 0.25) * 0.35;
  const hipY = sit ? -12 : -16;
  const top = hipY - 15 - bob;
  const pants = L.pants || '#333';

  // piernas
  c.strokeStyle = pants; c.lineWidth = 4.4;
  if (sit) {
    for (const i of [-1, 1]) {
      c.strokeStyle = i < 0 ? shade(pants, -0.25) : pants;
      c.beginPath(); c.moveTo(i, hipY); c.lineTo(8 + i, hipY); c.lineTo(8 + i, -1); c.stroke();
      c.fillStyle = '#1a1714'; rr(c, 7 + i, -2, 5.5, 2.4, 1); c.fill();
    }
  } else {
    for (const i of [-1, 1]) {
      const a = sw * i, ex = i * 1.6 + Math.sin(a) * 16, ey = hipY + Math.cos(a) * 16;
      c.strokeStyle = i < 0 ? shade(pants, -0.25) : pants;
      c.beginPath(); c.moveTo(i * 1.6, hipY - bob); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = '#1a1714'; rr(c, ex - 2, ey - 1.5, 5.5, 2.6, 1); c.fill();
    }
  }

  const shirt = L.shirt || '#666';
  const armA = (k) => {
    if (walk) return sw * 1.1 * k * -1;
    if (pose === 'work') return k > 0 ? 1.2 + Math.sin(ph * 1.6) * 0.35 : 0.6 + Math.sin(ph * 1.6 + 1) * 0.25;
    if (pose === 'talk') return k > 0 ? 0.35 + Math.max(0, Math.sin(ph * 0.9)) * 0.75 : -0.1;
    if (sit) return k > 0 ? 1.0 : 0.8;
    return -0.1 * k;
  };
  const arm = (k) => {
    const a = armA(k), sx = 0, sy = top + 3;
    const hx = sx + Math.sin(a) * 13, hy = sy + Math.cos(a) * 13;
    let col = L.coat || shirt;
    if (!L.coat && k > 0 && acc.includes('tattoo')) col = shade(L.skin, -0.25);
    c.strokeStyle = k < 0 ? shade(col, -0.3) : col;
    c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = L.skin; ell(c, hx, hy, 1.8, 1.8); c.fill();
    if (k > 0 && acc.includes('bandage')) { c.strokeStyle = '#e9e4d8'; c.lineWidth = 3.8; c.beginPath(); c.moveTo(sx + (hx - sx) * 0.45, sy + (hy - sy) * 0.45); c.lineTo(sx + (hx - sx) * 0.65, sy + (hy - sy) * 0.65); c.stroke(); }
  };

  if (acc.includes('rifle')) { c.strokeStyle = '#1d1b18'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-6, top + 18); c.lineTo(3, top - 6); c.stroke(); }
  arm(-1);

  // torso
  c.fillStyle = shirt; rr(c, -5, top, 10, 16.5, 3); c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, -5, top, 4, 16.5, 2); c.fill();
  if (acc.includes('pregnant')) { c.fillStyle = shirt; ell(c, 4.2, top + 11.5, 4.2, 4.6); c.fill(); }
  if (L.coat) {
    c.fillStyle = L.coat; rr(c, -5.8, top - 0.5, 11.6, 23, 2.5); c.fill();
    c.fillStyle = shirt; c.fillRect(2.2, top + 1, 2.2, 10);
    c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(-5.8, top + 2, 3, 20);
  }
  if (acc.includes('apron')) { c.fillStyle = '#d8d0bd'; rr(c, -2.5, top + 5, 7.5, 13, 1.5); c.fill(); }
  if (acc.includes('vest')) { c.fillStyle = '#b5a03a'; c.fillRect(-5, top + 1, 10, 11); c.fillStyle = '#e4dfc2'; c.fillRect(-5, top + 7, 10, 1.6); }
  if (acc.includes('holster')) { c.fillStyle = '#211d18'; c.fillRect(-1, top + 14, 4, 5); }
  if (acc.includes('hoodie')) { c.fillStyle = shade(shirt, -0.25); ell(c, -3.5, top + 1, 3.5, 2.4); c.fill(); }

  arm(1);
  // cuello y cabeza
  const hx = 0.6, hy = top - 5.6;
  c.fillStyle = shade(L.skin, -0.15); c.fillRect(-1.2, top - 2, 3, 3);
  drawHairBack(c, L, hx, hy);
  c.fillStyle = L.skin; ell(c, hx, hy, 5, 5.4); c.fill();
  c.fillStyle = 'rgba(0,0,0,.16)'; ell(c, hx - 2.3, hy, 2.6, 5.2); c.fill();
  c.fillStyle = '#16110e';
  if (pose === 'lie' && o.sleep) { c.fillRect(hx + 2, hy - 0.4, 2.2, 0.8); } else { c.fillRect(hx + 2.4, hy - 1.2, 1.2, 1.5); }
  drawHairFront(c, L, hx, hy);
  if (acc.includes('beard')) { c.fillStyle = L.hair; c.beginPath(); c.moveTo(hx - 2, hy + 1); c.quadraticCurveTo(hx + 1, hy + 7.5, hx + 5.2, hy + 1.5); c.lineTo(hx + 4, hy + 3.5); c.fill(); }
  if (acc.includes('moustache')) { c.fillStyle = L.hair === '#e8e4dc' ? '#cfc8bc' : L.hair; c.fillRect(hx + 1.8, hy + 2, 3.6, 1.2); }
  if (acc.includes('glasses')) { c.strokeStyle = '#111'; c.lineWidth = 0.8; c.strokeRect(hx + 1.4, hy - 2.2, 3.4, 2.4); }
  if (acc.includes('headset')) { c.strokeStyle = '#222'; c.lineWidth = 1.4; c.beginPath(); c.arc(hx, hy, 6.4, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.fillStyle = '#2a2a2a'; ell(c, hx - 1, hy + 0.5, 2, 2.4); c.fill(); }
  if (acc.includes('bandage') && L.hs === 'short' && pose === 'lie') { c.fillStyle = '#ece6da'; c.fillRect(hx - 5, hy - 3.6, 10, 2); }
  c.restore();
};

function drawHairBack(c, L, x, y) {
  const h = L.hair;
  c.fillStyle = h;
  switch (L.hs) {
    case 'long': rr(c, x - 5.6, y - 3, 6, 13, 2); c.fill(); break;
    case 'bob': rr(c, x - 5.8, y - 4, 7, 9.5, 3); c.fill(); break;
    case 'afro': ell(c, x - 0.8, y - 1.5, 8, 7.6); c.fill(); break;
    case 'bun': ell(c, x - 4.5, y - 5.5, 2.8, 2.8); c.fill(); break;
    case 'ponytail': c.strokeStyle = h; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 4, y - 3); c.quadraticCurveTo(x - 9, y + 1, x - 7.5, y + 7); c.stroke(); break;
    case 'scarf': c.fillStyle = '#4e3f5a'; ell(c, x - 0.4, y + 0.5, 6.6, 7.4); c.fill(); rr(c, x - 6, y + 2, 10, 7, 3); c.fill(); break;
    case 'hood': c.fillStyle = '#26302a'; ell(c, x - 0.6, y, 6.6, 7); c.fill(); break;
  }
}
function drawHairFront(c, L, x, y) {
  const h = L.hair;
  c.fillStyle = h;
  const cap = () => { c.beginPath(); c.arc(x, y - 0.6, 5.5, Math.PI, 0); c.lineTo(x + 5.5, y - 1.5); c.lineTo(x - 5.5, y + 1.5); c.fill(); };
  switch (L.hs) {
    case 'short': case 'long': case 'bun': case 'ponytail': case 'bob':
      c.beginPath(); c.arc(x, y - 0.8, 5.5, Math.PI * 0.95, Math.PI * 2.02); c.lineTo(x + 2, y - 3); c.lineTo(x - 5.2, y + 2.2); c.fill(); break;
    case 'messy':
      c.beginPath(); c.moveTo(x - 5.8, y + 1); c.lineTo(x - 5.5, y - 4); c.lineTo(x - 3, y - 7.2); c.lineTo(x - 1, y - 5.6); c.lineTo(x + 1.5, y - 7.4); c.lineTo(x + 3.5, y - 5.6); c.lineTo(x + 6.2, y - 3.2); c.lineTo(x + 4.6, y - 1.2); c.lineTo(x + 2.8, y - 2.8); c.lineTo(x - 3, y - 1); c.fill(); break;
    case 'buzz': c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y - 0.4, 5.3, Math.PI * 1.02, Math.PI * 1.98); c.fill(); c.globalAlpha = 1; break;
    case 'bald': c.beginPath(); c.arc(x, y, 5.3, Math.PI * 0.7, Math.PI * 1.05); c.lineTo(x - 3, y); c.fill(); break;
    case 'afro': break;
    case 'cap': c.fillStyle = '#3a3430'; cap(); c.fillRect(x + 2, y - 3.2, 5.5, 1.6); break;
    case 'beanie': c.fillStyle = '#3d4a3a'; c.beginPath(); c.arc(x, y - 0.8, 5.8, Math.PI, 0); c.fill(); c.fillRect(x - 5.8, y - 1.6, 11.6, 2.2); c.fillStyle = h; c.fillRect(x - 5.4, y + 0.4, 2, 3); break;
    case 'helmet': c.fillStyle = '#c9a43a'; c.beginPath(); c.arc(x, y - 0.8, 6, Math.PI, 0); c.fill(); c.fillRect(x - 6.5, y - 1.4, 13, 1.6); c.fillStyle = '#fff4c2'; ell(c, x + 4.5, y - 3.5, 1.6, 1.4); c.fill(); break;
    case 'scarf': c.fillStyle = '#4e3f5a'; c.beginPath(); c.arc(x, y - 0.5, 6, Math.PI * 0.98, Math.PI * 1.9); c.lineTo(x + 3, y - 3.3); c.quadraticCurveTo(x - 1, y - 1, x - 0.5, y + 5.5); c.lineTo(x - 5.8, y + 3); c.fill(); break;
    case 'hood': c.fillStyle = '#26302a'; c.beginPath(); c.arc(x, y - 0.5, 6.4, Math.PI * 0.95, Math.PI * 1.95); c.lineTo(x + 3.2, y - 3); c.quadraticCurveTo(x - 1, y - 2, x - 1, y + 6); c.lineTo(x - 6, y + 4); c.fill(); break;
  }
}

/* ---------- Perro ---------- */
BK.drawDog = function (c, x, y, dir, ph, lying) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = 'rgba(0,0,0,.35)'; ell(c, 0, 0, 11, 2.2); c.fill();
  const col = '#2b2520', col2 = '#4a3a2c';
  if (lying) {
    c.fillStyle = col; ell(c, 0, -4, 10, 4); c.fill();
    ell(c, 8, -6, 4, 3.4); c.fill(); c.fillStyle = col2; ell(c, 10.5, -5, 2.2, 1.6); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(6.5, -8); c.lineTo(5, -11.5); c.lineTo(8.5, -9); c.fill();
  } else {
    c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round';
    for (const lx of [-6, -3, 4, 7]) { c.beginPath(); c.moveTo(lx, -6); c.lineTo(lx + Math.sin(ph + lx) * 1.5, 0); c.stroke(); }
    c.fillStyle = col; ell(c, 0, -8, 9, 4.2); c.fill();
    ell(c, 9, -12, 4, 3.6); c.fill(); c.fillStyle = col2; ell(c, 12, -11, 2.4, 1.8); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(7, -14.5); c.lineTo(6.5, -19); c.lineTo(9.5, -15); c.fill();
    c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -9); c.quadraticCurveTo(-12, -12 + Math.sin(ph * 4) * 3, -13, -15 + Math.sin(ph * 4) * 2); c.stroke();
  }
  c.restore();
};

/* ---------- Infectado ---------- */
BK.drawZombie = function (c, x, y, dir, ph, k) {
  const L = { skin: k % 2 ? '#8a9a7a' : '#7d8a6c', hair: '#1e1c18', hs: k % 3 ? 'short' : 'bald', shirt: ['#3c3530', '#40463e', '#4b3a34', '#2f3438'][k % 4], pants: '#26231f', acc: [] };
  c.save(); c.translate(x, y); c.rotate(0.12 * dir); c.translate(-x, -y);
  BK.drawPerson(c, x, y, L, { dir, ph, pose: 'walk', s: 0.82 });
  c.fillStyle = 'rgba(120,20,15,.7)'; c.fillRect(x - 2, y - 26, 3, 5);
  c.restore();
};

/* ---------- Retrato (archivo) ---------- */
BK.portrait = function (cv, L, opt = {}) {
  const r = window.devicePixelRatio > 1 ? 2 : 1.5;
  const W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height;
  cv.width = W * r; cv.height = H * r;
  const c = cv.getContext('2d');
  c.scale(r, r);
  const k = Math.min(W / 100, H / 118);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, opt.bg || '#2b2a25'); g.addColorStop(1, '#121210');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (opt.dog) { c.save(); c.translate(W / 2 - 10 * k, H * 0.78); c.scale(k * 3, k * 3); BK.drawDog(c, 0, 0, 1, 0, false); c.restore(); grain(c, W, H); return; }
  c.save(); c.translate(W / 2, H); c.scale(k, k);
  const sk = L.skin, hair = L.hair || '#222', shirt = L.shirt || '#555', acc = L.acc || [];
  // hombros
  c.fillStyle = L.coat || shirt;
  c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(-44, -34, -20, -38); c.lineTo(20, -38); c.quadraticCurveTo(44, -34, 46, 0); c.fill();
  if (L.coat) { c.fillStyle = shirt; c.beginPath(); c.moveTo(-9, -38); c.lineTo(9, -38); c.lineTo(3, 0); c.lineTo(-3, 0); c.fill(); }
  if (acc.includes('apron')) { c.fillStyle = '#d5ccb8'; c.fillRect(-16, -26, 32, 30); }
  if (acc.includes('vest')) { c.fillStyle = '#ad9a3a'; c.fillRect(-30, -30, 18, 30); c.fillRect(12, -30, 18, 30); c.fillStyle = '#e2dcc0'; c.fillRect(-30, -14, 18, 4); c.fillRect(12, -14, 18, 4); }
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(-44, -34, -20, -38); c.lineTo(-14, -38); c.quadraticCurveTo(-30, -20, -28, 0); c.fill();
  // cuello
  c.fillStyle = shade(sk, -0.2); c.fillRect(-8, -50, 16, 16);
  // pelo trasero
  c.fillStyle = hair;
  if (L.hs === 'long') { rr(c, -24, -84, 48, 52, 14); c.fill(); }
  if (L.hs === 'bob') { rr(c, -23, -86, 46, 40, 14); c.fill(); }
  if (L.hs === 'afro') { ell(c, 0, -74, 32, 28); c.fill(); }
  if (L.hs === 'bun') { ell(c, 0, -100, 9, 8); c.fill(); }
  if (L.hs === 'ponytail') { ell(c, 16, -80, 6, 14, 0.3); c.fill(); }
  if (L.hs === 'scarf') { c.fillStyle = '#4e3f5a'; ell(c, 0, -66, 26, 32); c.fill(); rr(c, -26, -56, 52, 22, 8); c.fill(); }
  if (L.hs === 'hood') { c.fillStyle = '#26302a'; ell(c, 0, -68, 27, 30); c.fill(); }
  // orejas y cara
  c.fillStyle = shade(sk, -0.08); ell(c, -18, -66, 3.5, 6); c.fill(); ell(c, 18, -66, 3.5, 6); c.fill();
  const fg = c.createLinearGradient(-18, -90, 18, -45);
  fg.addColorStop(0, shade(sk, 0.12)); fg.addColorStop(1, shade(sk, -0.22));
  c.fillStyle = fg; ell(c, 0, -68, 17, 22); c.fill();
  // rasgos
  c.fillStyle = 'rgba(0,0,0,.18)'; ell(c, -9, -59, 6, 3); c.fill(); ell(c, 9, -59, 6, 3); c.fill();
  c.fillStyle = '#efe7dc'; ell(c, -7, -69, 3.6, 2); c.fill(); ell(c, 7, -69, 3.6, 2); c.fill();
  c.fillStyle = '#231a14'; ell(c, -6.6, -69, 1.8, 1.9); c.fill(); ell(c, 7.4, -69, 1.8, 1.9); c.fill();
  c.strokeStyle = shade(hair === '#e8e4dc' ? '#9a948a' : hair, 0); c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-11, -75); c.lineTo(-3.5, -75.8); c.moveTo(3.5, -75.8); c.lineTo(11, -75); c.stroke();
  c.strokeStyle = shade(sk, -0.35); c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(0, -69); c.lineTo(-1.6, -60); c.lineTo(1.5, -59.5); c.stroke();
  c.strokeStyle = shade(sk, -0.45); c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-5, -53.5); c.quadraticCurveTo(0, opt.sad ? -55 : -52.5, 5, -53.5); c.stroke();
  if (opt.tired || acc.includes('scar')) { c.strokeStyle = 'rgba(60,30,40,.35)'; c.lineWidth = 1.4; c.beginPath(); c.arc(-7, -66, 4, 0.2, Math.PI - 0.2); c.arc(7, -66, 4, 0.2, Math.PI - 0.2); c.stroke(); }
  if (opt.kid) { /* rasgos más suaves */ }
  // pelo delantero
  c.fillStyle = hair;
  switch (L.hs) {
    case 'short': case 'long': case 'bun': case 'bob': case 'ponytail':
      c.beginPath(); c.moveTo(-18, -66); c.quadraticCurveTo(-20, -94, 0, -93); c.quadraticCurveTo(20, -94, 18, -66); c.quadraticCurveTo(14, -82, 4, -84); c.quadraticCurveTo(-8, -80, -18, -66); c.fill(); break;
    case 'messy':
      c.beginPath(); c.moveTo(-19, -64); c.lineTo(-20, -86); c.lineTo(-10, -97); c.lineTo(-4, -91); c.lineTo(3, -99); c.lineTo(9, -91); c.lineTo(19, -90); c.lineTo(18, -66); c.lineTo(12, -80); c.lineTo(4, -74); c.lineTo(-3, -80); c.lineTo(-10, -73); c.fill(); break;
    case 'buzz': c.globalAlpha = 0.85; c.beginPath(); c.moveTo(-17, -72); c.quadraticCurveTo(-18, -92, 0, -91); c.quadraticCurveTo(18, -92, 17, -72); c.quadraticCurveTo(0, -86, -17, -72); c.fill(); c.globalAlpha = 1; break;
    case 'bald': c.beginPath(); c.moveTo(-18, -60); c.quadraticCurveTo(-21, -72, -16, -80); c.lineTo(-14, -70); c.fill(); c.beginPath(); c.moveTo(18, -60); c.quadraticCurveTo(21, -72, 16, -80); c.lineTo(14, -70); c.fill(); break;
    case 'afro': c.beginPath(); c.moveTo(-18, -70); c.quadraticCurveTo(0, -92, 18, -70); c.quadraticCurveTo(10, -102, -18, -70); c.fill(); break;
    case 'cap': c.fillStyle = '#3a3430'; c.beginPath(); c.moveTo(-19, -74); c.quadraticCurveTo(0, -102, 19, -74); c.fill(); rr(c, -21, -77, 42, 6, 3); c.fill(); break;
    case 'beanie': c.fillStyle = '#3d4a3a'; c.beginPath(); c.moveTo(-19, -72); c.quadraticCurveTo(0, -108, 19, -72); c.fill(); c.fillStyle = '#34402f'; rr(c, -20, -78, 40, 9, 3); c.fill(); break;
    case 'helmet': c.fillStyle = '#c9a43a'; c.beginPath(); c.moveTo(-21, -74); c.quadraticCurveTo(0, -108, 21, -74); c.fill(); c.fillStyle = '#fff1b0'; ell(c, 0, -90, 5, 4); c.fill(); break;
    case 'scarf': c.fillStyle = '#4e3f5a'; c.beginPath(); c.moveTo(-20, -60); c.quadraticCurveTo(-22, -98, 0, -96); c.quadraticCurveTo(22, -98, 20, -60); c.quadraticCurveTo(16, -84, 0, -86); c.quadraticCurveTo(-16, -84, -20, -60); c.fill(); break;
    case 'hood': c.fillStyle = '#26302a'; c.beginPath(); c.moveTo(-22, -54); c.quadraticCurveTo(-24, -100, 0, -98); c.quadraticCurveTo(24, -100, 22, -54); c.quadraticCurveTo(18, -88, 0, -88); c.quadraticCurveTo(-18, -88, -22, -54); c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; ell(c, 0, -80, 16, 8); c.fill(); break;
  }
  if (acc.includes('beard')) { c.fillStyle = hair; c.beginPath(); c.moveTo(-17, -66); c.quadraticCurveTo(-16, -40, 0, -42); c.quadraticCurveTo(16, -40, 17, -66); c.quadraticCurveTo(12, -54, 6, -55); c.lineTo(-6, -55); c.quadraticCurveTo(-12, -54, -17, -66); c.fill(); }
  if (acc.includes('moustache')) { c.fillStyle = hair === '#e8e4dc' ? '#cfc8bc' : hair; rr(c, -8, -58, 16, 3.6, 2); c.fill(); }
  if (acc.includes('glasses')) { c.strokeStyle = '#111'; c.lineWidth = 1.6; rr(c, -13, -73, 11, 8, 2); c.stroke(); rr(c, 2, -73, 11, 8, 2); c.stroke(); c.beginPath(); c.moveTo(-2, -70); c.lineTo(2, -70); c.stroke(); }
  if (acc.includes('headset')) { c.strokeStyle = '#1c1c1c'; c.lineWidth = 3; c.beginPath(); c.arc(0, -70, 22, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.fillStyle = '#2a2a2a'; rr(c, -24, -72, 7, 12, 3); c.fill(); rr(c, 17, -72, 7, 12, 3); c.fill(); }
  if (acc.includes('bandage')) { c.fillStyle = 'rgba(236,230,218,.95)'; c.fillRect(-18, -84, 36, 5); c.fillStyle = 'rgba(150,30,25,.7)'; c.fillRect(6, -84, 5, 5); }
  if (acc.includes('hoodie')) { c.fillStyle = shade(shirt, -0.25); c.beginPath(); c.moveTo(-20, -38); c.quadraticCurveTo(0, -30, 20, -38); c.lineTo(14, -44); c.quadraticCurveTo(0, -38, -14, -44); c.fill(); }
  c.restore();
  // luz lateral y viñeta
  const lg = c.createRadialGradient(W * 0.25, H * 0.15, 4, W * 0.5, H * 0.55, W * 0.95);
  lg.addColorStop(0, 'rgba(255,200,140,.10)'); lg.addColorStop(1, 'rgba(0,0,0,.55)');
  c.fillStyle = lg; c.fillRect(0, 0, W, H);
  if (opt.hurt) { c.fillStyle = 'rgba(160,20,20,.16)'; c.fillRect(0, 0, W, H); }
  if (opt.dead) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, W, H); }
  grain(c, W, H);
};
function grain(c, W, H) {
  c.fillStyle = 'rgba(255,255,255,.035)';
  for (let i = 0; i < W * H / 40; i++) c.fillRect(Math.random() * W, Math.random() * H, 1, 1);
}

/* ---------- Iconos (SVG en línea) ---------- */
const I = {
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.3c3 .2 5.5 2.4 5.5 5.7"/>',
  food: '<rect x="5" y="6" width="14" height="14" rx="1.5"/><path d="M5 10h14M5 16h14M8 6V4h8v2"/>',
  water: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  power: '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
  mat: '<path d="M3 17l9-5 9 5-9 5z"/><path d="M3 12l9-5 9 5"/><path d="M12 2v5"/>',
  med: '<rect x="4" y="6" width="16" height="13" rx="1.5"/><path d="M12 9.5v6M9 12.5h6M9 6V4h6v2"/>',
  ammo: '<path d="M7 21V10c0-3 1.5-6 2.5-7 1 1 2.5 4 2.5 7v11zM12 21V12c0-2 1.2-4.5 2.5-5.5C15.8 7.5 17 10 17 12v9z"/>',
  bunker: '<path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M9 21v-6h6v6"/>',
  file: '<path d="M4 5h6l2 2h8v12H4z"/><circle cx="12" cy="12.5" r="2"/><path d="M8.5 17.5c.6-1.6 1.9-2.4 3.5-2.4s2.9.8 3.5 2.4"/>',
  hammer: '<path d="M14 4l6 6-3 3-6-6z"/><path d="M11 7 3 15l3 3 8-8"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-3 4 3 4H5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 10a1.5 1.5 0 0 0 1.4 2h11.2a1.5 1.5 0 0 0 1.4-2L14 9V3"/><path d="M7 15h10"/>',
  box: '<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/>',
  link: '<circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'
};
BK.icon = (k, col = 'currentColor', sw = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

/* ---------- Mapas ---------- */
/* Valdoria (país ficticio). Coordenadas abstractas: x = «longitud», y = «latitud».
   Altomira es la meseta interior donde está el refugio; al norte, la Cordillera de Arnés;
   al sudeste, el Litoral de Levantina y el mar. Formas inventadas, no corresponden a ningún país real. */
const LAND = [[-3.2,44],[3.4,44],[3.4,41.3],[2.4,41.05],[1.9,41.12],[1.45,40.95],[1.38,40.7],[1.05,40.62],[.92,40.38],[.55,40.3],[.42,40.05],[.1,39.9],[.18,39.55],[-.3,39.3],[-.85,39.1],[-1.4,38.9],[-3.2,38.9]];
const ISLE = [[1.7,40.35],[1.95,40.42],[2.1,40.3],[1.92,40.18],[1.72,40.22]];
const ALTOMIRA = [[-1.45,41.9],[-.9,41.98],[-.3,41.86],[.2,41.78],[.42,41.52],[.36,41.2],[.18,40.92],[.05,40.6],[-.35,40.22],[-.82,40.08],[-1.3,40.16],[-1.52,40.5],[-1.42,40.9],[-1.6,41.35]];
const ARNES = [[-3.2,44],[3.4,44],[3.4,42.1],[2.2,42.05],[1.2,41.95],[.62,41.86],[.2,41.78],[-.3,41.86],[-.9,41.98],[-1.45,41.9],[-2.2,42.05],[-3.2,42.2]];
const TALAMI = [[-1.7,41.86],[-1.3,41.72],[-.88,41.63],[-.55,41.58],[-.2,41.36],[.08,41.42],[.3,41.37],[.52,41.18],[.68,40.98],[.86,40.78],[1.05,40.64]];
const PEAKS = [[-1.2,42.15],[-.6,42.2],[0,42.1],[.55,42.02],[1.1,42.15],[1.7,42.2],[-.3,42.4],[.85,42.42]];
const REGION_LABELS = [['ALTOMIRA', [-1.05, 40.62]], ['CORDILLERA DE ARNÉS', [.05, 41.93]], ['LITORAL DE LEVANTINA', [.22, 40.42]], ['Río Talamí', [-1.38, 41.64]]];
BK.PLACES = [
  { n: 'Refugio', p: [-.2, 41.0], k: 'home', o: [-44, 14] },
  { n: 'San Lorenzo · San Lázaro', p: [-.88, 41.65], k: 'target', o: [-118, -6] },
  { n: 'Puente Caspio', p: [-.04, 41.23], k: 'team' },
  { n: 'Las Tejas', p: [.3, 41.37], k: 'done', o: [0, 0], quiet: 1 },
  { n: 'Peñalba', p: [-1.1, 40.34], k: 'lock' },
  { n: 'Montserrat del Norte', p: [.62, 41.62], k: 'seen', o: [6, -6] },
  { n: 'Puerto Levante', p: [2.17, 41.2], k: 'faction', f: 'Brigada de Saneamiento' },
  { n: 'Huertas de Levantina', p: [-.2, 39.6], k: 'lock' },
  { n: 'Puerto Albar', p: [-2.8, 39.2], k: 'lock' }
];

BK.MAP_WIDE = [-1.85, 2.45, 39.95, 42.35];
BK.drawMap = function (cv, view, detail, opts) {
  opts = opts || {};
  const r = 2;
  const W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * r; cv.height = H * r;
  const c = cv.getContext('2d'); c.scale(r, r);
  const [l0, l1, b0, b1] = view; // lon min, lon max, lat min, lat max
  const P = ([lo, la]) => [(lo - l0) / (l1 - l0) * W, (1 - (la - b0) / (b1 - b0)) * H];
  c.fillStyle = '#10161a'; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(120,150,160,.06)'; c.lineWidth = 1;
  for (let i = 0; i < W; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); }
  for (let j = 0; j < H; j += 14) { c.beginPath(); c.moveTo(0, j); c.lineTo(W, j); c.stroke(); }
  const poly = (pts, fill, stroke, dash) => { c.beginPath(); pts.forEach((q, i) => { const [x, y] = P(q); i ? c.lineTo(x, y) : c.moveTo(x, y); }); if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); } if (stroke) { c.setLineDash(dash || []); c.strokeStyle = stroke; c.stroke(); c.setLineDash([]); } };
  poly(LAND, '#2b2a22', '#4a473a');
  poly(ISLE, '#2b2a22', '#4a473a');
  poly(ARNES, 'rgba(110,80,60,.18)', 'rgba(200,160,120,.25)', [3, 3]);
  poly(ALTOMIRA, 'rgba(111,179,166,.13)', 'rgba(111,179,166,.6)', [4, 3]);
  // cumbres de la Cordillera de Arnés
  c.strokeStyle = 'rgba(200,170,130,.35)'; c.lineWidth = 1;
  for (const q of PEAKS) { const [x, y] = P(q); c.beginPath(); c.moveTo(x - 6, y + 4); c.lineTo(x, y - 4); c.lineTo(x + 6, y + 4); c.stroke(); }
  // río Talamí
  c.lineWidth = 1.6; poly(TALAMI, null, 'rgba(90,140,170,.55)');
  c.font = `italic 600 ${detail ? 11 : 9}px "Barlow Condensed", sans-serif`; c.fillStyle = 'rgba(200,195,170,.32)';
  for (const [txt, q] of REGION_LABELS) { const [x, y] = P(q); c.fillText(txt, x, y); }
  // Zonas de amenaza
  const hz = (p, rad, col) => { const [x, y] = P(p); const g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill(); };
  const sc = W / 360;
  hz([-.88, 41.65], 34 * sc, 'rgba(200,60,45,.45)');
  hz([-2.8, 39.2], 60 * sc, 'rgba(200,60,45,.3)');
  hz([2.17, 41.2], 30 * sc, 'rgba(200,120,60,.3)');
  // Niebla de guerra
  if (detail && !opts.noFog) {
    const fog = c.createRadialGradient(...P([-.2, 41.0]), 40 * sc, ...P([-.2, 41.0]), 170 * sc);
    fog.addColorStop(0, 'rgba(8,10,10,0)'); fog.addColorStop(1, 'rgba(8,10,10,.72)');
    c.fillStyle = fog; c.fillRect(0, 0, W, H);
  }
  // Ruta
  const routes = opts.routes || (opts.places ? [] : [[[-.2, 41.0], [-.45, 41.22], [-.62, 41.45], [-.88, 41.65]]]);
  c.strokeStyle = '#e2a654'; c.lineWidth = 2; c.setLineDash([5, 4]);
  for (const rt of routes) { c.beginPath(); rt.map(P).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
  c.setLineDash([]);
  // Lugares
  c.font = `600 ${detail ? 12 : 10.5}px "Barlow Condensed", sans-serif`;
  for (const pl of opts.places || BK.PLACES) {
    const [x, y] = P(pl.p);
    if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
    if (!detail && !['home', 'target', 'team'].includes(pl.k)) continue;
    const col = pl.col || { home: '#6fb3a6', target: '#d0503f', team: '#e2a654', done: '#8f8a7a', seen: '#8f8a7a', faction: '#c98a5a', lock: '#55524a' }[pl.k];
    c.fillStyle = col; c.strokeStyle = '#0c0c0b'; c.lineWidth = 2;
    if (pl.k === 'home') { c.beginPath(); c.rect(x - 4, y - 4, 8, 8); c.fill(); c.stroke(); }
    else if (pl.k === 'target') { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke(); c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); }
    else { c.beginPath(); c.arc(x, y, pl.k === 'lock' ? 2.5 : 3.5, 0, 7); c.fill(); }
    c.fillStyle = pl.k === 'lock' ? '#6d685d' : '#ddd6c6';
    if (detail && pl.quiet) continue;
    const [ox, oy] = detail && pl.o ? pl.o : [0, 0];
    c.fillText(pl.n + (pl.k === 'team' ? ' · equipo' : ''), x + 7 + ox, y + 4 + oy);
  }
  if (opts.overlay) opts.overlay(c, P, W, H);
};
})();
