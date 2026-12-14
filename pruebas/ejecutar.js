#!/usr/bin/env node
// BUNKAAR: ejecuta la batería de pruebas.
//   node pruebas/ejecutar.js            todas
//   node pruebas/ejecutar.js vida render solo las que contengan esos textos en el nombre de archivo
// Variable opcional BK_DIR para probar otra copia del juego (por defecto la carpeta ../prototype).
// Sale con código 1 si alguna prueba falla.
const fs = require('fs'), path = require('path');
const { chromium, servir, DIR } = require('./lib');
(async () => {
  const filtro = process.argv.slice(2);
  const archivos = fs.readdirSync(__dirname).filter((f) => /^\d\d-.*\.prueba\.js$/.test(f)).sort()
    .filter((f) => !filtro.length || filtro.some((x) => f.includes(x)));
  const srv = await servir();
  console.log('Juego: ' + DIR + '\n');
  const browser = await chromium.launch();
  let mal = 0;
  for (const f of archivos) {
    const t0 = Date.now();
    const r = await require(path.join(__dirname, f))(browser);
    const s = ((Date.now() - t0) / 1000).toFixed(0) + ' s';
    const estado = r.fallos.length ? 'FALLA' : 'BIEN ';
    if (r.fallos.length) mal++;
    console.log(`${estado} ${f.padEnd(28)} ${String(r.comprobaciones).padStart(3)} comprobaciones  ${s}`);
    for (const x of r.fallos) console.log('        ✗ ' + x);
    for (const x of r.notas) console.log('        · ' + x);
  }
  await browser.close(); srv.close();
  console.log(`\n${archivos.length - mal} de ${archivos.length} pruebas correctas.`);
  process.exit(mal ? 1 : 0);
})();
