/* BUNKAAR — v0.8 · Infección y mordeduras.
   Reglas (GDD §9, brief §4):
   · Hécate se transmite sobre todo por mordidas y por contacto con fluidos infectados.
   · Una mordida NO transforma al instante: provoca una enfermedad grave con una «carga» (0-100) que sube cada hora.
     La carga sube según la gravedad de la exposición y baja con los cuidados (enfermería, sanitario, medicamentos,
     descanso, laboratorio con Virología). Si llega a 0 tras 12 h, la persona se recupera y sobrevive.
   · Etapas por carga: Incubación (<25) · Síntomas (25) · Grave (60) · Crisis (85). Si llega a 100, muere.
   · Quien muere por la infección se levanta como infectado, salvo que estuviera atado o aislado en la esclusa.
   · Las decisiones (tratar, aislar, cauterizar, vigilar, atar, acompañar o poner fin) son del director.
   · Alguien puede ocultar una mordida; la esclusa la detecta al volver; si no, se descubre con los síntomas.
   Las variantes y zonas están en config.js (BK.VARIANTS, BK.ZONES, BK.NOISE, BK.INFECTION). */
{
const BK = window.BK, P = BK.PERSON, CAT = BK.CATALOG, V = BK.VARIANTS, I = BK.INFECTION;
const S = () => BK.S;
const nm = (id) => (P[id] ? P[id].name : id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const okRoom = (t) => S().rooms.find((r) => r.type === t && r.state === 'ok');
const zones = () => (S().zones = S().zones || {});

/* ======================= zonas y presencia de infectados ======================= */
function weighted(mix) {
  const ks = Object.keys(mix), tot = ks.reduce((a, k) => a + mix[k], 0);
  let r = Math.random() * tot;
  for (const k of ks) { r -= mix[k]; if (r <= 0) return k; }
  return ks[0];
}
BK.zoneOf = (place) => BK.ZONES[place] || BK.ZONES.refugio;
BK.zoneStir = (place) => zones()[place] || 0;
BK.zoneVariants = (place) => { const z = BK.zoneOf(place); return Object.keys(z.mix).sort((a, b) => z.mix[b] - z.mix[a]); };
BK.pickVariant = (place) => weighted(BK.zoneOf(place).mix);
const night = () => { const h = (S().time % 1440) / 60; return h >= 20 || h < 6; };
/* modificador de las expediciones por la zona (densidad, agitación por salidas recientes, noche y ruido del acercamiento) */
BK.zoneOdds = (m, ap) => {
  const z = BK.zoneOf(m.place), stir = BK.zoneStir(m.place), notes = [];
  let mod = (2 - z.dens) * 2;
  const vs = BK.zoneVariants(m.place).map((v) => V[v].pl);
  notes.push(`Zona: densidad ${BK.DENS_TXT[Math.min(5, z.dens)].toLowerCase()} de infectados. Predominan: ${vs.slice(0, 2).join(' y ')}.`);
  if (stir >= 0.5) { const s = Math.round(stir * 4); mod -= s; notes.push(`La zona sigue agitada por salidas recientes (−${s} %).`); }
  if (night()) { const s = z.mix.corredor ? 8 : 4; mod -= s; notes.push(`Salen de noche${z.mix.corredor ? ': los corredores cazan mejor' : ': se ve poco'} (−${s} %).`); }
  if (ap === 1) notes.push('El asalto hace ruido: la zona quedará más agitada.');
  if (ap === 0) notes.push('En sigilo apenas se agita la zona.');
  return { mod, notes };
};
BK.on('expedition-sent', ({ m, ap }) => { const k = m.place || m.zone; if (k) zones()[k] = BK.zoneStir(k) + (ap === 1 ? 1.5 : ap === 0 ? 0.4 : 0.9); });
BK.on('new-day', () => { const z = zones(); for (const k in z) { z[k] = Math.max(0, z[k] * 0.7 - 0.2); if (!z[k]) delete z[k]; } });

/* ruido del refugio: máquinas, talleres y gente atraen a los infectados de la superficie */
BK.noise = () => {
  const s = S(); let n = s.people.filter((p) => !p.away).length * BK.NOISE.perPerson;
  for (const r of s.rooms) if (r.state === 'ok' && BK.NOISE[r.type]) n += BK.NOISE[r.type] * (r._powered === false ? 0.3 : 1);
  n *= 1 - (BK.mod ? BK.mod('noise') : 0);
  return Math.round(n * 10) / 10;
};
BK.noiseFactor = () => clamp(0.6 + BK.noise() / 5, 0.6, 2);
BK.noiseText = () => { const n = BK.noise(); return n < 2 ? 'Bajo' : n < 4 ? 'Moderado' : n < 6 ? 'Alto' : 'Muy alto'; };
/* composición de un asalto nocturno: con más amenaza llegan variantes peores */
BK.attackMix = (threat) => {
  const mix = Object.assign({}, BK.ZONES.refugio.mix);
  if (threat > 2.5) mix.corredor = (mix.corredor || 0) + threat;
  if (threat > 4) mix.bilis = (mix.bilis || 0) + threat - 3;
  return mix;
};
BK.attackVariant = (threat) => weighted(BK.attackMix(threat));

/* ======================= estado de una persona infectada ======================= */
const stageOf = (load) => { let k = 0; I.stages.forEach(([t], i) => { if (load >= t) k = i; }); return k; };
BK.infStage = (p) => (p && p.inf ? stageOf(p.inf.load) : -1);
BK.infStageText = (p) => (p && p.inf ? I.stages[stageOf(p.inf.load)][1] : '');
BK.infCareText = (p) => {
  const inf = p && p.inf; if (!inf) return '';
  if (inf.bound) return 'Atado a la cama';
  return { treat: 'En tratamiento', isolate: 'Aislado en la esclusa', watch: 'Bajo vigilancia', none: 'Sin decidir' }[inf.care] || '';
};
/* qué cuidados recibe ahora mismo y cuánto frenan la carga por hora (lo usa la ficha) */
function careNow(p) {
  const inf = p.inf, s = S(), out = { v: 0, parts: [] };
  if (p.away) { out.parts.push('Fuera del refugio: sin cuidados'); return out; }
  const enf = okRoom('enfermeria'), patient = p.state === 'patient' || (p._act && p._act.k === 'patient');
  if ((inf.care === 'treat' || inf.bound) && enf) {
    // sanitarios asignados a la enfermería (de guardia aunque ahora duerman o coman), sin contar al propio paciente
    const medic = Math.max(0, ...s.people.filter((q) => q !== p && !q.away && q.room === enf.id && !(q.inf && q.inf.load >= 60)).map((q) => P[q.id].skills.medicina));
    const v = 0.5 + medic / 5 + (enf.tier - 1) * 0.25;
    out.v += patient ? v : v * 0.4; out.parts.push(medic ? `Enfermería con sanitario (${medic})` : 'Enfermería sin sanitario de guardia');
    if (s.res.med >= I.medPerHour) { out.v += 1; out.med = true; out.parts.push('Medicamentos'); } else out.parts.push('Sin medicamentos');
    if (okRoom('laboratorio') && s.research.done.includes('virologia')) { out.v += 0.5; out.parts.push('Laboratorio con Virología'); }
  } else if (inf.care === 'isolate' && p.quarantine > s.time) {
    out.v += 0.3; out.parts.push('Aislamiento');
    if (s.res.med >= I.medPerHour) { out.v += 0.8; out.med = true; out.parts.push('Medicamentos'); }
  }
  const tc = (BK.mod ? BK.mod('infCare') : 0); if (tc && (((inf.care === 'treat' || inf.bound) && enf) || (inf.care === 'isolate' && p.quarantine > s.time))) { out.v += tc; out.parts.push('Conocimientos médicos del refugio'); }
  if (p.state === 'sleep' || patient || p.quarantine > s.time) { out.v += 0.25; out.parts.push('Descanso'); }
  else out.parts.push('Sigue trabajando');
  return out;
}
BK.infCare = careNow;
BK.infTrend = (p) => (p && p.inf ? Math.round((I.grow[p.inf.sev] - careNow(p).v) * 10) / 10 : 0);

/* ======================= exposición ======================= */
const LIMB = ['el antebrazo', 'la mano', 'el hombro', 'la pantorrilla'];
function hides(p) {
  if (BK.isChild(p.id)) return false;
  const pe = BK.persOf ? BK.persOf(p.id) : {}, tr = BK.trust ? BK.trust(p.id) : 0;
  return Math.random() < clamp(0.12 + (pe.anx || 0) * 0.06 + (pe.sol || 0) * 0.04 - tr / 250, 0.03, 0.4);
}
/* expone a una persona. kind: 'mordida' | 'fluidos'. seen: lo vio todo el mundo (no se puede ocultar) */
function expose(p, v, src, kind = 'mordida', seen = false) {
  if (!p) return null;
  const s = S();
  if (p.inf) { p.inf.load = clamp(p.inf.load + 12, 0, 99); BK.psychNote(p.id, `Otra exposición (${kind}).`); return p.inf; }
  const sev = clamp(V[v].sev + (kind === 'fluidos' ? -1 : Math.random() < 0.25 ? 1 : 0), 1, 3);
  const detected = seen || !!okRoom('esclusa');
  const hidden = !detected && hides(p);
  p.inf = { v, load: 4, sev, t0: s.time, src, kind, known: !hidden, hidden, care: 'none', limb: kind === 'mordida' ? pick(LIMB) : null, n: (s.infN = (s.infN || 0) + 1) };
  BK.psychNote(p.id, kind === 'mordida' ? `Mordida de ${V[v].n.toLowerCase()} en ${p.inf.limb} (${src}).` : `Contacto con fluidos de un ${V[v].n.toLowerCase()} (${src}).`);
  if (hidden) { BK.psychNote(p.id, 'Decide no contárselo a nadie.'); return p.inf; }
  const how = kind === 'mordida' ? `tiene una mordida en ${p.inf.limb}` : 'estuvo expuesto a fluidos infectados';
  BK.log('conflict', `<b>${nm(p.id)}</b> ${how} (${src})${!seen && okRoom('esclusa') ? '. La revisión en la esclusa lo detectó' : ''}.`);
  BK.chron('ill', `${nm(p.id)} ${how}: ${V[v].n.toLowerCase()}, ${src}.`, { who: p.id });
  askCare(p.id, false);
  BK.changed();
  return p.inf;
}
BK.infRiskF = () => (BK.D ? BK.D('inf') : 1) * (1 - (BK.mod ? BK.mod('infRisk') : 0));
BK.expose = (id, v = 'errante', src = 'prueba', kind = 'mordida', seen = true) => expose(BK.person(id), v, src, kind, seen);

/* expediciones: los heridos pueden haber sido mordidos; los cercanos a un bilis, salpicados */
BK.on('expedition-result', ({ m, out, hurt, team, a }) => {
  if (a && a.live) return; // la exploración en directo ya decidió quién fue mordido
  const src = `en ${m.n}`, gr = BK.expRiskMul ? BK.expRiskMul(a) : 1;
  for (const id of hurt) { const p = BK.person(id); if (!p) continue; const v = BK.pickVariant(m.place || m.zone); if (Math.random() < V[v].bite * BK.infRiskF() * gr) expose(p, v, src, 'mordida'); }
  const f = out === 'fail' ? 1.5 : out === 'partial' ? 1 : 0.5;
  for (const id of team) { const p = BK.person(id); if (!p || p.inf) continue; const v = BK.pickVariant(m.place || m.zone); if (V[v].fluid && Math.random() < V[v].fluid * f * BK.infRiskF() * gr) expose(p, v, src, 'fluidos'); }
});
/* asaltos nocturnos: cada herido puede haber sido mordido */
BK.on('attack', (res) => {
  const thr = BK.S.story && BK.S.story.world ? BK.S.story.world.threat : 1;
  for (const id of res.hurt) { const p = BK.person(id); if (!p || res.dead.includes(id)) continue; const v = BK.attackVariant(thr); if (Math.random() < V[v].bite * BK.infRiskF()) expose(p, v, 'en el asalto nocturno', 'mordida'); }
});

/* ======================= decisiones del director ======================= */
function careChoices(id, reveal) {
  const p = BK.person(id), inf = p.inf, s = S();
  const medic = s.people.filter((q) => !q.away && q.id !== id && P[q.id].skills.medicina >= 5).sort((a, b) => P[b.id].skills.medicina - P[a.id].skills.medicina)[0];
  const ch = [
    { id: 'tratar', t: 'Tratar en la enfermería', d: okRoom('enfermeria') ? 'Reposo, sanitario y medicamentos (0,2 por hora). La mejor opción para salvarle.' : 'Requiere una Enfermería en funcionamiento.', cond: { built: ['enfermeria'] },
      run: () => setCare(id, 'treat') },
    { id: 'aislar', t: 'Aislar en la esclusa', d: okRoom('esclusa') ? 'Protege al resto: si muere, no hará daño a nadie. Sin sanitario, el tratamiento es más débil.' : 'Requiere una Esclusa de descontaminación.', cond: { built: ['esclusa'] },
      run: () => setCare(id, 'isolate') }
  ];
  if (inf.kind === 'mordida' && inf.load < 30) ch.push({ id: 'cauterizar', t: medic ? `Que ${nm(medic.id)} limpie y cauterice la mordida` : 'Limpiar y cauterizar la mordida', d: medic ? 'Muy doloroso y deja secuelas en la salud, pero frena mucho la infección si se hace pronto.' : 'Hace falta alguien con Medicina 5 o más.', cond: { skill: ['medicina', 5] },
    run: () => cauterize(id) });
  ch.push({ id: 'vigilar', t: 'Vigilar y que siga con su vida', d: 'Sin tratamiento: la carga sube cada hora. Puedes cambiar de opinión desde su ficha.', run: () => setCare(id, 'watch') });
  return ch;
}
function setCare(id, care) {
  const p = BK.person(id); if (!p || !p.inf) return ['Ya no hace falta'];
  const s = S(), was = p.inf.care; p.inf.care = care;
  if (care === 'isolate') { p.quarantine = s.time + 60 * 24 * 60; p.room = null; }
  else if (was === 'isolate' && !p.inf.bound) p.quarantine = 0;
  if (care === 'treat') { p._act = null; p._goal = null; }
  const txt = { treat: `${nm(id)} pasa a la enfermería`, isolate: `${nm(id)} queda aislado en la esclusa`, watch: `${nm(id)} sigue con su vida, bajo vigilancia` }[care];
  BK.psychNote(id, { treat: 'Ingresa en la enfermería por la infección.', isolate: 'Aislado en la esclusa por la infección.', watch: 'Le dejan seguir con su vida pese a la infección.' }[care]);
  if (care === 'isolate') for (const o of s.people) if (o.id !== id && BK.rel(o.id, id) >= 40) BK.psychNote(o.id, `Le duele ver a ${nm(id)} encerrado.`);
  BK.changed();
  return [txt];
}
BK.setInfCare = (id, care) => {
  if (care === 'treat' && !okRoom('enfermeria')) return BK.fail('Necesitas una Enfermería en funcionamiento.');
  if (care === 'isolate' && !okRoom('esclusa')) return BK.fail('Necesitas una Esclusa de descontaminación.');
  setCare(id, care); return { ok: true };
};
function cauterize(id) {
  const p = BK.person(id), s = S(); if (!p || !p.inf) return ['Ya no hace falta'];
  const medic = s.people.filter((q) => !q.away && q.id !== id && P[q.id].skills.medicina >= 5).sort((a, b) => P[b.id].skills.medicina - P[a.id].skills.medicina)[0];
  if (!medic) { setCare(id, 'watch'); return ['No hay nadie capaz de hacerlo: queda bajo vigilancia']; }
  const sk = P[medic.id].skills.medicina, early = p.inf.load < 30;
  p.inf.load = Math.max(0, p.inf.load - (early ? 22 + sk * 2 : 8)); p.inf.sev = Math.max(1, p.inf.sev - (early ? 1 : 0)); p.inf.caut = true;
  p.needs.salud = clamp(p.needs.salud - 25, 5, 100); p.needs.estres = clamp(p.needs.estres + 30, 0, 100);
  BK.addRel(id, medic.id, 6);
  BK.psychNote(id, `${nm(medic.id)} le cauterizó la mordida. No olvidará ese dolor.`); BK.psychNote(medic.id, `Cauterizó la mordida de ${nm(id)}.`);
  BK.chron('ill', `${nm(medic.id)} cauteriza la mordida de ${nm(id)}${early ? '' : ', quizá demasiado tarde'}.`, { who: id });
  setCare(id, okRoom('enfermeria') ? 'treat' : 'watch');
  return [`${nm(medic.id)} cauteriza la herida${early ? '' : ' (llegó tarde: efecto pequeño)'}`, `${nm(id)} −25 de salud`];
}
function askCare(id, reveal) {
  const p = BK.person(id); if (!p || !p.inf) return;
  const eid = `infeccion:${id}:${p.inf.n}${reveal ? ':oculta' : ''}`, inf = p.inf;
  const what = inf.kind === 'mordida' ? `una mordida de ${V[inf.v].n.toLowerCase()} en ${inf.limb}` : `contacto con fluidos de un ${V[inf.v].n.toLowerCase()}`;
  BK.STORY_EVENTS[eid] = {
    id: eid, kind: 'system', manual: true, who: [id],
    title: reveal ? `${nm(id)} ocultaba una mordida` : `${nm(id)}: ${inf.kind === 'mordida' ? 'mordida' : 'expuesto a fluidos'}`,
    text: (reveal ? `La fiebre y los temblores ya no se pueden esconder. ${nm(id)} confiesa ${what} ${inf.src}. Lo calló por miedo a lo que harían con ${BK.isChild(id) ? 'ese niño' : 'esa persona'}. ` : `${nm(id)} tiene ${what} ${inf.src}. `) +
      `Una mordida no transforma a nadie al instante: provoca una enfermedad grave que puede superarse con cuidados. Si muere por la infección, se levantará. Gravedad: ${['', 'leve', 'seria', 'muy seria'][inf.sev]}.`,
    choices: careChoices(id, reveal)
  };
  delete BK.S.story.events.done[eid];
  BK.queueEvent(eid);
}
function askCrisis(id) {
  const p = BK.person(id); if (!p || !p.inf) return;
  const eid = `crisis:${id}:${p.inf.n}`;
  const friends = S().people.filter((o) => o.id !== id && BK.rel(o.id, id) >= 40).map((o) => o.id);
  BK.STORY_EVENTS[eid] = {
    id: eid, kind: 'system', manual: true, who: [id], title: `${nm(id)} entra en crisis`,
    text: `La fiebre no baja. ${nm(id)} delira a ratos y a ratos está lúcido, con miedo. Si muere así, se levantará.${friends.length ? ` ${friends.map(nm).join(', ')} no se separa${friends.length > 1 ? 'n' : ''} de la puerta.` : ''}`,
    choices: [
      { id: 'atar', t: 'Atarle a la cama y seguir luchando', d: 'Si muere, no hará daño a nadie. Es duro de ver.', run: () => {
        const q = BK.person(id); if (!q || !q.inf) return ['Ya no hace falta'];
        q.inf.bound = true; if (q.inf.care !== 'isolate') q.inf.care = 'treat'; q._act = null; q._goal = null;
        BK.psychNote(id, 'Le atan a la cama.'); for (const f of friends) BK.psychNote(f, `Vio cómo ataban a ${nm(id)} a la cama.`);
        return [`${nm(id)} queda atado`, 'Si muere, no se levantará suelto'];
      } },
      { id: 'acompanar', t: 'Quedarse a su lado y confiar', d: 'Sin ataduras. Si muere sin que nadie lo vea venir, se levantará entre ustedes.', run: () => {
        for (const f of friends) { BK.addRel(f, id, 6); BK.addTrust(f, 3); }
        BK.psychNote(id, 'No le atan. Lo agradece.'); return [`${friends.length ? friends.map(nm).join(', ') + ' se quedan con ' + nm(id) : 'Alguien se queda con ' + nm(id)}`];
      } },
      { id: 'terminar', t: 'Poner fin a su sufrimiento', d: 'Muere ahora y no se levantará. Nadie lo olvidará.', run: () => {
        const q = BK.person(id); if (!q) return ['Ya no hace falta'];
        q.inf.ended = true;
        BK.die(id, 'por decisión del director, antes de que la infección terminara su trabajo', { kind: 'infeccion', byDecision: true, ended: true });
        for (const o of S().people) { if (friends.includes(o.id)) { BK.addTrust(o.id, -12); o.needs.moral = clamp(o.needs.moral - 15, 0, 100); BK.psychNote(o.id, `No perdona del todo lo que pasó con ${nm(id)}.`); } else BK.psychNote(o.id, `El director puso fin al sufrimiento de ${nm(id)}.`); }
        return [`${nm(id)} murió`, 'No se levantará', friends.length ? 'Sus amigos te lo reprochan' : 'El refugio guarda silencio'];
      } }
    ]
  };
  delete BK.S.story.events.done[eid];
  BK.queueEvent(eid);
}

/* ======================= evolución por horas ======================= */
const DRAIN = [0, 0.5, 1.4, 2.6];
function hour() {
  const s = S();
  for (const p of [...s.people]) {
    const inf = p.inf; if (!inf) continue;
    const st0 = stageOf(inf.load), c = careNow(p);
    if (c.med) s.res.med = Math.max(0, s.res.med - I.medPerHour);
    inf.load = clamp(inf.load + I.grow[inf.sev] - c.v + (Math.random() - 0.5) * 0.6, 0, 100);
    const st = stageOf(inf.load);
    p.needs.salud = clamp(p.needs.salud - DRAIN[st], 0, 100);
    if (st >= 1) p.needs.estres = clamp(p.needs.estres + 0.6, 0, 100);
    if (inf.load <= 0 && s.time - inf.t0 >= 12 * 60) { recover(p); continue; }
    if (inf.load >= 100 || p.needs.salud <= 0) { BK.die(p.id, 'por la infección', { kind: 'infeccion' }); continue; }
    if (st > st0) {
      if (inf.hidden && st >= 1) { inf.hidden = false; inf.known = true; reveal(p); }
      else if (inf.known) BK.log('conflict', `<b>${nm(p.id)}</b>: la infección avanza (${I.stages[st][1].toLowerCase()}).`);
      if (st >= 3 && !inf.crisisAsked && !p.away) { inf.crisisAsked = true; askCrisis(p.id); }
    }
  }
}
function reveal(p) {
  BK.log('conflict', `<b>${nm(p.id)}</b> tiene fiebre y temblores: ocultaba una mordida.`);
  BK.chron('ill', `${nm(p.id)} ocultaba ${p.inf.kind === 'mordida' ? 'una mordida' : 'una exposición'}. Se descubre por los síntomas.`, { who: p.id });
  for (const o of S().people) if (o.id !== p.id && !o.away) { BK.addRel(o.id, p.id, BK.rel(o.id, p.id) >= 40 ? -3 : -6); if (BK.rel(o.id, p.id) < 0) BK.psychNote(o.id, `No se fía de ${nm(p.id)}: escondió una mordida.`); }
  BK.psychNote(p.id, 'Ya no puede esconderlo.');
  askCare(p.id, true);
}
function recover(p) {
  const inf = p.inf, s = S();
  p.inf = null; p.infSurvived = (p.infSurvived || 0) + 1; dropEvents(p.id);
  if (inf.care === 'isolate' || inf.bound) p.quarantine = 0;
  p.needs.moral = clamp(p.needs.moral + 15, 0, 100);
  for (const o of s.people) if (o.id !== p.id && !o.away) o.needs.moral = clamp(o.needs.moral + 4, 0, 100);
  if (inf.care === 'treat' || inf.care === 'isolate') BK.addTrust(p.id, 8);
  BK.log('good', `<b>${nm(p.id)}</b> superó la infección. La fiebre cedió.`);
  BK.psychNote(p.id, `Sobrevivió a ${inf.kind === 'mordida' ? 'una mordida' : 'la infección'}.`);
  BK.chron('ill', `${nm(p.id)} supera la infección${inf.bound ? ' después de días atado a la cama' : ''}.`, { who: p.id });
  BK.emit('inf-recovered', p.id); BK.changed();
}

/* las decisiones pendientes sobre alguien que ya murió o se curó dejan de tener sentido */
function dropEvents(id) {
  const ev = BK.S.story.events;
  ev.queue = ev.queue.filter((x) => !((x.startsWith('infeccion:') || x.startsWith('crisis:')) && x.split(':')[1] === id));
}
BK.on('left', ({ id }) => dropEvents(id));

/* ======================= reanimación e infectados dentro del refugio ======================= */
BK.on('death', ({ p, id, kind, ended }) => {
  dropEvents(id);
  if (kind !== 'infeccion' || ended || !p) return;
  const inf = p.inf || {}, s = S();
  if (p.away) { BK.chron('ill', `${nm(id)} murió fuera del refugio por la infección. Nadie sabe dónde estará ahora.`); return; }
  if (inf.bound) { BK.log('grief', `<b>${nm(id)}</b> se levantó atado a la cama. Lo abatieron sin que nadie saliera herido.`); BK.chron('ill', `${nm(id)} se levanta atado a la cama y es abatido.`, { who: id }); return; }
  if (inf.care === 'isolate' && okRoom('esclusa')) { BK.log('grief', `<b>${nm(id)}</b> se levantó dentro de la esclusa. Lo abatieron a través de la compuerta.`); BK.chron('ill', `${nm(id)} se levanta en la esclusa aislada y es abatido.`, { who: id }); return; }
  s.walkers = s.walkers || [];
  const w = { id: 'w' + Math.floor(s.time) + id, from: id, lvl: p.lvl, x: p.x, hp: 40, v: 'corredor', bt: 6, dir: 1, alone: 0, k: s.walkers.length };
  s.walkers.push(w);
  s._moraleHit = (s._moraleHit || 0) - 10;
  for (const o of s.people) if (!o.away) { o.needs.estres = clamp(o.needs.estres + 20, 0, 100); BK.psychNote(o.id, `Vio a ${nm(id)} levantarse.`); }
  BK.log('conflict', `<b>${nm(id)}</b> se levantó. Hay un infectado dentro del refugio.`);
  BK.chron('ill', `${nm(id)} se levanta como infectado dentro del refugio.`, { who: id });
  BK.emit('walker', w); BK.changed();
});
function walkersStep(dt) {
  const s = S(); if (!s.walkers || !s.walkers.length) return;
  for (const w of [...s.walkers]) {
    const here = s.people.filter((p) => !p.away && p.lvl === w.lvl && !(p.quarantine > s.time));
    const tgt = here.sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0];
    if (tgt) {
      w.alone = 0;
      const dx = tgt.x - w.x; w.dir = Math.sign(dx) || w.dir;
      w.x += Math.sign(dx) * Math.min(Math.abs(dx), 11 * dt);
      w.bt -= dt;
      if (Math.abs(dx) < 16 && w.bt <= 0) {
        w.bt = 18;
        tgt.needs.salud = clamp(tgt.needs.salud - 12 - Math.random() * 10, 0, 100);
        BK.psychNote(tgt.id, 'Le atacó el infectado dentro del refugio.');
        if (Math.random() < V[w.v].bite * 0.8) expose(tgt, w.v, 'dentro del refugio', 'mordida', true);
        else BK.log('conflict', `El infectado alcanzó a <b>${nm(tgt.id)}</b>, pero no llegó a morder.`);
        if (tgt.needs.salud <= 0) BK.die(tgt.id, 'atacado por un infectado dentro del refugio', { kind: 'ataque' });
      }
      // defensa: los adultos cercanos pelean (combate) y quien esté armado dispara
      const fighters = here.filter((p) => !BK.isChild(p.id) && Math.abs(p.x - w.x) < 160);
      let dmg = fighters.reduce((a, p) => a + P[p.id].skills.combate, 0) * 0.06;
      if (fighters.length && s.res.ammo > 0 && okRoom('armeria')) { dmg += 0.6; s.res.ammo = Math.max(0, s.res.ammo - 0.05 * dt); }
      w.hp -= dmg * dt;
    } else {
      // nadie en su nivel: deambula y un grupo armado acaba bajando a buscarlo
      w.alone += dt; w.x += Math.sin(s.time / 40 + w.k) * 4 * dt;
      if (w.alone > 30) w.hp -= 1 * dt;
    }
    w.x = clamp(w.x, BK.CX(0) + 20, BK.CX(BK.G.COLS - 1) + BK.G.CW - 20);
    if (w.hp <= 0) {
      s.walkers = s.walkers.filter((x) => x !== w);
      BK.log('good', `Abatieron al infectado que fue <b>${nm(w.from)}</b>.`);
      BK.chron('ill', `Abaten al infectado que fue ${nm(w.from)}.`);
      for (const o of s.people) if (!o.away && BK.rel(o.id, w.from) >= 40) BK.psychNote(o.id, `Tuvo que ver cómo abatían lo que quedaba de ${nm(w.from)}.`);
      BK.emit('walker-down', w); BK.changed();
    }
  }
}

/* ======================= bucle ======================= */
let acc = 0;
BK.on('step', (dt) => {
  if (!S() || !S().story) return;
  walkersStep(dt);
  acc += dt;
  while (acc >= 60) { acc -= 60; hour(); }
});
BK.on('load', () => {
  acc = 0;
  const s = S(); s.walkers = s.walkers || []; s.zones = s.zones || {};
  // partidas guardadas: los acontecimientos de infección se definen en tiempo de ejecución
  for (const id of [...s.story.events.queue]) {
    if (BK.STORY_EVENTS[id]) continue;
    const [k, pid] = id.split(':'); const p = BK.person(pid);
    s.story.events.queue = s.story.events.queue.filter((x) => x !== id);
    if (p && p.inf) { if (k === 'infeccion') askCare(pid, id.endsWith(':oculta')); else if (k === 'crisis') askCrisis(pid); }
  }
});
}
