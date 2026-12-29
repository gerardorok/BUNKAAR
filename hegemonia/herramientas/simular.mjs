/* Partidas completas solo con IA para medir el balance. Usa todos los núcleos.
   node herramientas/simular.mjs [variantes por dificultad] [dificultad|todas] [--detalle]
   Para probar un cambio de reglas sin tocar el código: AJUSTE='{"hold":2}' node herramientas/simular.mjs */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Host } from '../src/partida/anfitrion.js';
import * as M from '../src/motor/index.js';
import { COUNTRY_IDS, COUNTRIES } from '../src/datos/paises.js';
import { B, DIFFICULTIES, PERSONALITY_ORDER } from '../src/datos/balance.js';

if (process.env.AJUSTE) Object.assign(B, JSON.parse(process.env.AJUSTE));

/* Nueve repartos de personalidades y, a partir de ahí, otros recursos iniciales: todas las partidas son distintas */
function play({ difficulty, v }) {
  const h = Host.create({ humans: [], difficulty, variant: v % 9, start: ['normales', 'abundantes', 'escasos'][Math.floor(v / 9) % 3] });
  const g = { difficulty, v, wars: 0, betray: 0, won: 0, lost: 0, annex: 0, fall: 0, revolt: 0, peace: 0, claims: 0, drops: 0, rejected: {}, treaties: {} };
  while (!h.state.over) {
    const r = h.resolve();
    for (const c in r.rejected) for (const b of r.rejected[c]) { const k = b.order.t + ': ' + b.error; g.rejected[k] = (g.rejected[k] || 0) + 1; }
  }
  const s = h.state;
  for (const e of s.log) {
    if (e.kind === 'guerra') g.wars++; else if (e.kind === 'traicion') { g.wars++; g.betray++; } else if (e.kind === 'batalla') g[e.win ? 'won' : 'lost']++;
    else if (e.kind === 'anexion') g.annex++; else if (e.kind === 'colapso') g.fall++; else if (e.kind === 'sublevacion') g.revolt++; else if (e.kind === 'paz') g.peace++; else if (e.kind === 'aspirante') g.claims++; else if (e.kind === 'aspirante_cae') g.drops++;
    else if (e.kind === 'tratado') g.treaties[e.treaty] = (g.treaties[e.treaty] || 0) + 1;
  }
  g.over = s.over; g.table = M.ranking(s);
  g.parts = Object.fromEntries(M.scoreOf(s, s.over.winner).parts.map(p => [p.k, p.pts]));
  g.all = Object.fromEntries(M.aliveIds(s).map(c => [c, Object.fromEntries(M.scoreOf(s, c).parts.map(p => [p.k, p.pts]))]));
  g.persona = Object.fromEntries(COUNTRY_IDS.map(c => [c, s.countries[c].ai.personality]));
  return g;
}

if (!isMainThread) {
  parentPort.postMessage(workerData.map(play));
} else {
  const n = +(process.argv[2] || 8), which = process.argv[3]?.startsWith('--') || !process.argv[3] ? 'todas' : process.argv[3], detail = process.argv.includes('--detalle');
  const jobs = (which === 'todas' ? Object.keys(DIFFICULTIES) : [which]).flatMap(difficulty => Array.from({ length: n }, (_, v) => ({ difficulty, v })));
  const cores = Math.min(os.availableParallelism(), jobs.length), t0 = performance.now();
  const G = (await Promise.all(Array.from({ length: cores }, (_, i) => new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: jobs.filter((_, k) => k % cores === i) });
    w.on('message', ok); w.on('error', no);
  })))).flat().sort((a, b) => (a.difficulty + a.v < b.difficulty + b.v ? -1 : 1));

  const avg = f => (G.reduce((a, g) => a + f(g), 0) / G.length).toFixed(1), count = f => G.reduce((o, g) => { const k = f(g); o[k] = (o[k] || 0) + 1; return o; }, {});
  if (detail) for (const g of G) console.log(g.difficulty.padEnd(12), 'v' + g.v, 'T' + g.over.turn, g.over.how.padEnd(10), g.table.slice(0, 5).map(r => `${r.c}:${r.ph}(${r.provs})`).join(' '), `· guerras ${g.wars} conquistas ${g.won} anexiones ${g.annex} colapsos ${g.fall}`, JSON.stringify(g.parts));
  console.log(`${G.length} partidas en ${((performance.now() - t0) / 1000).toFixed(1)} s · duración ${avg(g => g.over.turn)} turnos (${Math.min(...G.map(g => g.over.turn))}–${Math.max(...G.map(g => g.over.turn))}) · menos de 12 turnos: ${G.filter(g => g.over.turn < 12).length} · PH del ganador ${avg(g => g.table[0].ph)} · segundo ${avg(g => g.table[1].ph)}`);
  console.log(`por partida: guerras ${avg(g => g.wars)} (traiciones ${avg(g => g.betray)}) · asaltos ganados ${avg(g => g.won)} y rechazados ${avg(g => g.lost)} · anexiones ${avg(g => g.annex)} · sublevaciones ${avg(g => g.revolt)} · paces ${avg(g => g.peace)} · colapsos ${avg(g => g.fall)} · alianzas ${avg(g => g.treaties.alianza || 0)}, pactos ${avg(g => g.treaties.pacto || 0)}, comercio ${avg(g => g.treaties.comercio || 0)}`);
  console.log('finales', count(g => g.over.how), `· alertas de hegemonía por partida ${avg(g => g.claims)}, frenadas ${avg(g => g.drops)}`);
  const wins = count(g => g.persona[g.over.winner]), seats = {};
  for (const g of G) for (const c of COUNTRY_IDS) seats[g.persona[c]] = (seats[g.persona[c]] || 0) + 1;
  console.log('índice de victoria por personalidad (1 = lo esperable):', PERSONALITY_ORDER.map(p => `${p} ${((wins[p] || 0) / G.length / (seats[p] / G.length / COUNTRY_IDS.length)).toFixed(1)}`).join(' · '));
  const keys = [...new Set(G.flatMap(g => Object.keys(g.parts)))];
  console.log('de dónde salen los PH del ganador:', keys.map(k => `${k} ${avg(g => g.parts[k] || 0)}`).join(' · '));
  const bad = {}; for (const g of G) for (const k in g.rejected) bad[k] = (bad[k] || 0) + g.rejected[k];
  if (Object.keys(bad).length) console.log('órdenes de IA rechazadas al resolver', bad);
  const T = COUNTRY_IDS.map(c => {
    const rows = G.map(g => ({ i: g.table.findIndex(r => r.c === c), g })), live = rows.filter(r => r.i >= 0);
    return { c, win: G.filter(g => g.over.winner === c).length / G.length, live: live.length / G.length, ph: live.reduce((a, r) => a + r.g.table[r.i].ph, 0) / (live.length || 1), pos: rows.reduce((a, r) => a + (r.i < 0 ? COUNTRY_IDS.length : r.i + 1), 0) / G.length, prov: live.reduce((a, r) => a + r.g.table[r.i].provs, 0) / (live.length || 1) };
  }).sort((a, b) => b.win - a.win || a.pos - b.pos);
  const mean = {}; for (const g of G) for (const c in g.all) for (const k in g.all[c]) for (const [who, n] of [[c, G.length], [g.persona[c], seats[g.persona[c]]]]) { (mean[who] ??= {})[k] = (mean[who][k] || 0) + g.all[c][k] / n; }
  if (process.argv.includes('--partes')) console.table(Object.fromEntries(Object.entries(mean).sort().map(([c, m]) => [c, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, +v.toFixed(1)]))])));
  console.table(Object.fromEntries(T.map(t => [COUNTRIES[t.c].name, { gana: (100 * t.win).toFixed(0) + '%', sobrevive: (100 * t.live).toFixed(0) + '%', PH: t.ph.toFixed(0), puesto: t.pos.toFixed(1), provincias: `${t.prov.toFixed(1)} / ${M.HOME[t.c].length}` }])));
}
