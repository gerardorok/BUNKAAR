// Exploración en directo: 36 escenas jugadas por un bot terminan siempre; y el flujo real con la
// interfaz (aviso, entrar, moverse con el teclado, salir, volver) devuelve el botín al refugio.
const { prueba } = require('./lib');
module.exports = prueba('directo', async ({ p, ev, ok, nota, paso }) => {
  paso('escenas del bot');
  const r = await ev(() => {
    BK.S.speed = 0;
    const bot = (L) => {
      let it = 0;
      while (!L.done && it++ < 20000) {
        const me = L.team[L.lead]; let dir = 0;
        const z = L.zs.find((q) => !q.dead && q.st === 'chase' && Math.abs(q.x - me.x) < 60);
        if (z) { me.dir = Math.sign(z.x - me.x) || 1; BK.liveAct(L, 'hit'); }
        else if (L.searching >= 0) {}
        else {
          const nb = L.boxes.find((bx) => !bx.done && L.found < 0.8), low = L.team.filter((t) => !t.dead).some((t) => t.hp < 35);
          if (nb && !low) { if (Math.abs(nb.x - me.x) < 40) BK.liveAct(L, 'search'); else dir = Math.sign(nb.x - me.x); }
          else { if (me.x > 100) dir = -1; else BK.liveAct(L, 'exit'); }
        }
        BK.liveStep(L, 0.05, dir);
      }
      return { done: L.done, out: L.res && L.res.out };
    };
    const out = { escenas: 0, terminadas: 0, tipos: {} };
    for (const id of ['loc_conservas', 'loc_estacion', 'caspe']) {
      if (!BK.EXPEDITIONS.find((x) => x.id === id)) continue;
      for (let i = 0; i < 12; i++) {
        const a = { id, team: BK.S.people.slice(0, 3).map((q) => q.id), sup: { food: 6, med: 0, ammo: 10 }, ap: i % 3, gear: i % 2 ? ['cuerpo', 'proteccion'] : [] };
        const x = bot(BK.liveCreate(a, 1000 + i)); out.escenas++; if (x.done) out.terminadas++; out.tipos[x.out] = (out.tipos[x.out] || 0) + 1;
      }
    }
    return out;
  });
  ok(r.escenas === 36 && r.terminadas === 36, 'las 36 escenas del bot terminan (' + r.terminadas + '/' + r.escenas + ')');
  paso('escena real');
  const env = await ev(() => {
    BK.revealLoc('conservas'); BK.S.res.ammo = 30;
    const team = BK.S.people.filter((q) => !BK.canGo(q.id)).map((q) => q.id).slice(0, 3);
    const s = BK.sendExpedition('loc_conservas', team, { food: 6, med: 0, ammo: 10 }, 0, { live: true, gear: ['cuerpo', 'linternas'] });
    const a = BK.S.expeditions.active[0]; BK.S.speed = 1; let t = 0; while (!a.liveAsked && t < 20000) { BK.step(0.1); t++; }
    return { s, asked: !!a.liveAsked };
  });
  ok(env.s && env.s.ok !== false && env.asked, 'la expedición en directo avisa al llegar');
  for (let i = 0; i < 20 && !(await p.$('#lvGo')); i++) { await ev(() => BK.UI.closeModal()); await p.waitForTimeout(150); }
  ok(!!(await p.$('#lvGo')), 'aparece el botón para entrar en la escena');
  await p.click('#lvGo'); await p.waitForTimeout(400);
  const x0 = await ev(() => { const L = BK.UI.liveState(); return L.team[L.lead].x; });
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(1500); await p.keyboard.up('ArrowRight');
  const st = await ev(() => { const L = BK.UI.liveState(); return { x: L.team[L.lead].x, speed: BK.S.speed }; });
  ok(st.x > x0, 'el personaje se mueve con el teclado (' + Math.round(x0) + ' → ' + Math.round(st.x) + ')');
  ok(st.speed === 0, 'el refugio se pausa durante la escena');
  await ev(() => { const L = BK.UI.liveState(); for (const b of L.boxes) b.done = true; L.found = 0.9; L.team[0].x = 60; BK.liveAct(L, 'exit'); });
  await p.waitForTimeout(500); await p.click('#lvDone');
  const fin = await ev(() => {
    let res; BK.on('expedition-result', (x) => { res = x; });
    BK.S.speed = 1; let t = 0; while (BK.S.expeditions.active.length && t < 40000) { BK.step(0.1); t++; for (let k = 0; k < 3; k++) BK.UI.closeModal(); }
    return { out: res && res.out, got: res && res.got, overlay: !!document.querySelector('#live') };
  });
  ok(fin.out === 'ok', 'la expedición vuelve con éxito (' + fin.out + ')');
  ok(fin.got && fin.got.length > 0, 'trae botín (' + JSON.stringify(fin.got) + ')');
  ok(!fin.overlay, 'la escena se cierra');
  nota('resultados del bot: ' + JSON.stringify(r.tipos));
});
