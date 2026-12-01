// Prueba en Chrome (Playwright) de la sección «Evidencia»: fotos de cámara y galería, videos comprimidos en el
// navegador, límites, guardado sin señal, subida por partes reanudable, PDF con QR (leído con OpenCV si está).
// Uso: node google/pruebas/servidor.js 8794 &  luego  BASE=http://localhost:8794/ node pruebas/pantalla-evidencia.mjs
// Necesita ffmpeg para fabricar los videos de prueba.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const BASE = process.env.BASE || 'http://localhost:8794/';
const NUBE = BASE + 'nube';
let fallas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
const errores = [];
fs.mkdirSync('/tmp/capturas', { recursive: true });
const DIR = '/tmp/evidencia-pruebas';
fs.mkdirSync(DIR, { recursive: true });

// ---------------------------------------------------------------- videos de prueba (ffmpeg)
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const V = { grande: `${DIR}/grande-8s.webm`, largo: `${DIR}/largo-35s.webm`, liviano: `${DIR}/liviano-4s.webm` };
if (!fs.existsSync(V.grande)) ff(['-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '8', '-c:v', 'libvpx', '-b:v', '5M', '-c:a', 'libopus', '-shortest', V.grande]);
if (!fs.existsSync(V.largo)) ff(['-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=15', '-t', '35', '-c:v', 'libvpx', '-b:v', '100k', V.largo]);
if (!fs.existsSync(V.liviano)) ff(['-f', 'lavfi', '-i', 'testsrc2=size=320x240:rate=15', '-t', '4', '-c:v', 'libvpx', '-b:v', '200k', V.liviano]);
const archivoVideo = (ruta) => ({ name: ruta.split('/').pop(), mimeType: 'video/webm', buffer: fs.readFileSync(ruta) });

// ---------------------------------------------------------------- nube: administrador y auditor por la API
const api = async (b) => (await fetch(NUBE, { method: 'POST', body: JSON.stringify(b) })).json();
const clave = await (await fetch(BASE + '__clave')).text();
const adm = (await api({ accion: 'entrar_admin', clave })).token;
const sap = String(50000000 + Math.floor(Math.random() * 9999999));
const ana = (await api({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Ana Evidencia', sap, nave: 'Secos' } })).auditor;
ok(!!ana?.token, 'auditor de prueba creado');

const navegador = await chromium.launch();
const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on('pageerror', (e) => errores.push(e.message));
// (se ignoran dos avisos del propio arnés: el script de prueba no corre en el iframe sin scripts de la vista previa,
// y el corte de red que la prueba provoca a propósito)
p.on('console', (m) => { if (m.type() === 'error' && !/Blocked script execution in 'about:(blank|srcdoc)'|net::ERR_FAILED/.test(m.text())) errores.push('consola: ' + m.text()); });
p.on('dialog', (d) => d.accept());
await p.addInitScript((n) => {
  window.__abiertos = []; window.open = (u) => { window.__abiertos.push(u); return null; };
  if (!localStorage.getItem('aud:nube')) localStorage.setItem('aud:nube', JSON.stringify(n));
  // registra lo que muestra la barra de avance de la subida
  window.__barra = [];
  new MutationObserver(() => { const b = document.getElementById('avanceEvidencia'); if (b && !b.hidden) { const t = b.textContent.trim(); if (t && window.__barra.at(-1) !== t) window.__barra.push(t); } }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
}, NUBE);
// cuenta las peticiones a la nube por acción
const pedidas = [];
p.on('request', (r) => { if (r.url().endsWith('/nube') && r.method() === 'POST') { try { const b = JSON.parse(r.postData()); pedidas.push(b.accion + (b.n !== undefined ? ':' + b.n : '')); } catch { /* nada */ } } });
const aviso = async () => (await p.locator('#notificacion').textContent().catch(() => '')) || '';
const esperarAviso = async (re, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const a = await aviso(); if (re.test(a)) return a; await p.waitForTimeout(150); } return await aviso(); };
const tab = (t) => p.locator('#pestanas button', { hasText: t }).click();
const numero = (t) => Number(String(t).replace(/\./g, '').replace(',', '.'));

console.log('\nFormulario con la sección «Evidencia»');
await p.goto(BASE + '#a=' + ana.token);
await p.locator('text=Hola, Ana Evidencia').waitFor({ timeout: 10000 });
for (const fid of ['f1', 'f2', 'f3', 'f5', 'f4']) {
  await tab('Llenar formato');
  await p.locator(`[data-f=${fid}]`).click();
  await p.locator('#evidencia h3', { hasText: 'Evidencia' }).waitFor({ timeout: 5000 });
  if (fid !== 'f4') await p.locator('#volver').click();
}
ok(true, 'los 5 formatos fijos muestran la sección «Evidencia» al final');
ok(await p.locator('#evidencia input[data-evi=foto][capture=environment][accept="image/*"]').count() === 1, 'botón de foto directa con la cámara (capture)');
ok(await p.locator('#evidencia input[data-evi=galeria][multiple]').count() === 1, 'botón de galería con varias fotos a la vez');
ok(await p.locator('#evidencia input[data-evi=video][accept="video/*"][capture]').count() === 1 && await p.locator('#evidencia input[data-evi=video-galeria][accept="video/*"]').count() === 1, 'botones de grabar video y de video de la galería');
await p.locator('[data-ruta=pallet]').fill('lpn777');
await p.locator('[data-ruta=tienda]').fill('Ara 55');
await p.locator('[data-ruta="lineas.0.sku"]').fill('123');
await p.locator('[data-ruta="lineas.0.contado"]').fill('5');
await p.locator('[data-ruta="lineas.0.sistema"]').fill('5');
await p.locator('[data-ruta=liberado]').selectOption('Sí');

console.log('\nFotos');
// foto parecida a la de un celular (4000×3000, colores + ruido del sensor)
const fotoGrande = async (semilla) => Buffer.from(await p.evaluate(async (s) => { const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const g = c.getContext('2d'); for (let k = 0; k < 3000; k++) { g.fillStyle = `hsl(${(k * s) % 360},60%,${30 + (k % 50)}%)`; g.fillRect((k * 37 * s) % 4000, (k * 53) % 3000, 90, 70); } const id = g.getImageData(0, 0, 4000, 3000), d = id.data; let x = s * 9301 + 49297; for (let i = 0; i < d.length; i += 4) { x = (x * 1103515245 + 12345) & 0x7fffffff; const r = (x % 41) - 20; d[i] += r; d[i + 1] += r; d[i + 2] += r; } g.putImageData(id, 0, 0); return c.toDataURL('image/jpeg', 0.95).split(',')[1]; }, semilla), 'base64');
const fotos = [];
for (let i = 1; i <= 4; i++) fotos.push({ name: `foto${i}.jpg`, mimeType: 'image/jpeg', buffer: await fotoGrande(i) });
const pesoPng = fotos[0].buffer.length;
await p.locator('[data-evi=foto]').setInputFiles(fotos[0]);
const av1 = await esperarAviso(/comprimida/);
await p.locator('[data-evi-item]').first().waitFor();
await p.locator('[data-evi=galeria]').setInputFiles(fotos.slice(1));
const av3 = await esperarAviso(/3 foto\(s\) comprimida/);
const kbF = numero((av3.match(/→ ([\d.,]+) KB/) || [])[1]);
ok(await p.locator('[data-evi-item]').count() === 4, 'foto de la cámara + 3 de la galería = 4 en la lista');
const pesosFotos = await p.evaluate(() => [...document.querySelectorAll('[data-evi-item] .evi-dato')].map((e) => e.textContent));
const kbs = pesosFotos.map((t) => numero((t.match(/· ([\d.,]+) KB/) || [])[1]));
ok(kbs.length === 4 && kbs.every((k) => k > 0 && k <= 342), `fotos comprimidas a ≤ 350 KB (${av1} | ${av3}; original JPEG 4000×3000 de ${Math.round(pesoPng / 1024)} KB)`);
await p.locator('[data-evi-nota="0"]').fill('Estiba con plástico roto');
// tope de 12 fotos
const nueve = Array.from({ length: 10 }, (_, i) => { const r = `${DIR}/extra${i}.jpg`; fs.writeFileSync(r, fotos[i % 4].buffer); return r; }); // por ruta: Playwright no pasa más de 50 MB en memoria
await p.locator('[data-evi=galeria]').setInputFiles(nueve);
await esperarAviso(/8 foto\(s\) comprimida/, 20000);
ok(await p.locator('[data-evi-item]').count() === 12, 'tope de 12 fotos: de 10 más solo entran 8');
ok(await p.locator('[data-evi=galeria][disabled]').count() === 1, 'con 12 fotos se apagan los botones de foto');
// quitar una (pide confirmar; la copia del celular no se borra)
await p.locator('[data-evi-quitar="11"]').click();
await p.waitForFunction(() => document.querySelectorAll('[data-evi-item]').length === 11);
ok(true, 'quitar una foto de la evidencia (con confirmación)');

console.log('\nVideos');
const tVideo = Date.now();
await p.locator('[data-evi=video-galeria]').setInputFiles(archivoVideo(V.grande));
await p.locator('[data-evi-avance] progress').waitFor({ timeout: 8000 });
ok(true, 'muestra el avance de la compresión del video');
const avV = await esperarAviso(/Video comprimido|No se pudo|guarda/, 45000);
const segV = Math.round((Date.now() - tVideo) / 1000);
const mV = avV.match(/([\d.,]+) MB → ([\d.,]+) MB \((\d+)×(\d+), (\d+) s\)/);
ok(!!mV && numero(mV[2]) < numero(mV[1]) && Math.max(Number(mV[3]), Number(mV[4])) <= 480, `video comprimido en el navegador: ${avV} (tardó ${segV} s)`);
const vid = await p.evaluate(async () => { const { bdTodos } = await import('/js/base.js'); const l = (await bdTodos('fotos')).filter((x) => String(x.clave).startsWith('local:v')); return l.map((x) => ({ clave: x.clave, mime: x.valor.mime, bytes: x.valor.datos.byteLength })); });
ok(vid.length === 1 && /^video\/(webm|mp4)/.test(vid[0].mime) && vid[0].bytes > 10000, `el video queda guardado en el celular (IndexedDB ${vid[0]?.clave}, ${vid[0]?.mime}, ${vid[0]?.bytes} bytes)`);
ok(await p.locator('[data-evi-item] .evi-play').count() === 1 && await p.locator('[data-evi-item] img').count() === 12, 'el video tiene miniatura (primer cuadro) y su duración');
// más de 30 s: se rechaza con mensaje claro
await p.locator('[data-evi=video-galeria]').setInputFiles(archivoVideo(V.largo));
ok(/dura 35 s y el máximo es 30 s/.test(await esperarAviso(/máximo|dura/, 15000)), 'video de 35 s rechazado con mensaje claro');
ok(await p.locator('[data-evi-item] .evi-play').count() === 1, 'el video largo no se agregó');
// video ya liviano: se guarda tal cual
await p.locator('[data-evi=video]').setInputFiles(archivoVideo(V.liviano));
ok(/liviano/.test(await esperarAviso(/liviano|comprimido/, 20000)), 'un video que ya viene liviano se guarda sin re-codificar');

// sin compresor en el navegador: original si pesa ≤ 20 MB, si no se rechaza (funciones directas)
const sinCompresor = await p.evaluate(async (b64) => {
  const { comprimirVideo } = await import('/js/evidencia.js');
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const f = new File([u], 'v.webm', { type: 'video/webm' });
  const MR = window.MediaRecorder; window.MediaRecorder = undefined;
  try {
    const a = await comprimirVideo(f);
    let b = ''; try { await comprimirVideo(f, { maxBytes: 1000000 }); } catch (e) { b = e.message; }
    return { a: { comprimido: a.comprimido, bytes: a.bytes, aviso: a.aviso }, b };
  } finally { window.MediaRecorder = MR; }
}, fs.readFileSync(V.grande).toString('base64'));
ok(!sinCompresor.a.comprimido && sinCompresor.a.bytes === fs.statSync(V.grande).size && /no puede comprimir/.test(sinCompresor.a.aviso), `sin compresor sube el original y avisa («${sinCompresor.a.aviso}»)`);
ok(/máximo para subir sin comprimir es 1 MB/.test(sinCompresor.b), `sin compresor y muy pesado: rechazado («${sinCompresor.b}»)`);

console.log('\nBorrador, vista previa y QR');
await p.waitForTimeout(300);
await p.reload();
await p.locator('text=Borradores').waitFor({ timeout: 8000 });
await p.locator('[data-borrador]').first().click();
await p.locator('text=Borrador recuperado').waitFor();
ok(await p.locator('[data-evi-item]').count() === 13 && (await p.locator('[data-evi-nota="0"]').inputValue()) === 'Estiba con plástico roto', 'el borrador recupera las 11 fotos, los 2 videos y la nota');
await p.locator('#vista').click();
const srcdoc = await p.locator('#vistaPrevia iframe').getAttribute('srcdoc');
ok(/Evidencia \(11 foto\(s\) · 2 video\(s\)\)/.test(srcdoc) && /el video se sube al enviar/.test(srcdoc), 'la vista previa del PDF trae la sección Evidencia');
await p.screenshot({ path: '/tmp/capturas/ev-01-formulario.png', fullPage: false });
await p.locator('#evidencia').screenshot({ path: '/tmp/capturas/ev-02-seccion.png' });
// QR sin librerías: se verifica leyéndolo con OpenCV (si está instalado)
const textosQR = ['https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/view', 'HOLA', 'https://drive.google.com/file/d/' + 'x'.repeat(100) + '/view?usp=sharing&evidencia=1'];
const pngs = await p.evaluate(async (l) => { const { qrImagen } = await import('/js/evidencia.js'); return l.map((t) => qrImagen(t, 6)); }, textosQR);
let leidos = null;
try {
  pngs.forEach((u, i) => fs.writeFileSync(`${DIR}/qr${i}.png`, Buffer.from(u.split(',')[1], 'base64')));
  const py = `import cv2,sys\nd=cv2.QRCodeDetector()\nfor i in range(${pngs.length}):\n  t,_,_=d.detectAndDecode(cv2.imread('${DIR}/qr%d.png'%i))\n  print(t)`;
  leidos = execFileSync('python3', ['-I', '-c', py], { encoding: 'utf8' }).trim().split('\n');
} catch { leidos = null; }
if (leidos) ok(textosQR.every((t, i) => leidos[i] === t), `los QR se leen bien con OpenCV (versiones 1, 5 y 8: ${leidos.map((x) => x.length).join(', ')} caracteres)`);
else console.log('  · OpenCV no está: no se pudo leer el QR (se omite)');

console.log('\nSin señal → cola → subida por partes con avance y reanudación');
await ctx.setOffline(true);
await p.locator('#enviar').click();
ok(/Sin señal/.test(await esperarAviso(/Sin señal|No se pudo/)), 'sin señal el formato con evidencia queda en cola');
const enCola = await p.evaluate(async () => { const { bdTodos } = await import('/js/base.js'); const c = await bdTodos('cola'); const f = await bdTodos('fotos'); return { cola: c.length, locales: c[0]?.valor.datos.evidencias.filter((e) => e.clave.startsWith('local:')).length, fotos: f.length }; });
ok(enCola.cola === 1 && enCola.locales === 13 && enCola.fotos >= 13, `la cola guarda las 13 evidencias locales (IndexedDB: ${enCola.fotos} archivos)`);
await ctx.setOffline(false);
// la primera vez se corta justo al unir el video: debe quedar en cola y retomarse sin volver a subir las partes
let cortes = 0;
await p.route('**/nube', async (r) => { const b = JSON.parse(r.request().postData() || '{}'); if (b.accion === 'evidencia_fin' && cortes === 0) { cortes++; return r.abort(); } return r.continue(); });
pedidas.length = 0;
await p.evaluate(() => window.dispatchEvent(new Event('online')));
await p.waitForFunction(() => window.__barra.length > 0, null, { timeout: 15000 });
for (let t = 0; t < 100 && !cortes; t++) await p.waitForTimeout(150);
await p.waitForTimeout(800);
const cola1 = await p.evaluate(async () => { const { bdTodos } = await import('/js/base.js'); return (await bdTodos('cola')).length; });
ok(cortes === 1 && cola1 === 1, 'se cortó al unir el video: el formato sigue en cola');
await p.evaluate(() => window.dispatchEvent(new Event('online')));
ok(/enviado/.test(await esperarAviso(/enviado/, 30000)), 'al volver la señal se termina de enviar');
await p.unroute('**/nube');
const partes = pedidas.filter((x) => x.startsWith('evidencia_parte')).length, inicios = pedidas.filter((x) => x === 'evidencia_inicio').length;
const nFotos = pedidas.filter((x) => x === 'foto_subir').length;
ok(nFotos === 11, `11 fotos subidas con foto_subir, una sola vez cada una (${nFotos}; pedidas: ${[...new Set(pedidas)].map((a) => a + '×' + pedidas.filter((x) => x === a).length).join(' ')})`);
ok(inicios === 3 && partes === 2, `videos por partes: ${inicios} inicios, ${partes} partes para 2 videos — al reanudar no se repitió la parte ya recibida`);
const barra = await p.evaluate(() => window.__barra);
ok(barra.some((t) => /Subiendo evidencia \d+ de 13 \(video\)/.test(t)) && barra.some((t) => /\d+ %/.test(t)), `barra de avance de la subida (${barra.length} estados, p. ej. «${barra.find((t) => /video/.test(t))}»)`);
const quedan = await p.evaluate(async () => { const { bdTodos } = await import('/js/base.js'); return (await bdTodos('fotos')).filter((x) => String(x.clave).startsWith('local:')).length; });
ok(quedan === 1, `las copias del celular ya subidas se liberan (queda solo la foto que se quitó de la lista: ${quedan})`);

// video grande sin comprimir (7 MB → 3 partes de 3 MB) subido directamente con subirEvidencias
pedidas.length = 0;
const grande = await p.evaluate(async ({ aud }) => {
  const { bdPoner } = await import('/js/base.js');
  const { subirEvidencias } = await import('/js/evidencia.js');
  const u = new Uint8Array(7 * 1024 * 1024); for (let i = 0; i < u.length; i++) u[i] = (i * 31 + (i >> 9)) & 255;
  await bdPoner('fotos', 'local:vgrande7mb', { tipo: 'video', mime: 'video/mp4', datos: u.buffer, bytes: u.length });
  const envio = { id: 'c-prueba-grande', fid: 'f4', auditor: aud, datos: { fecha: '2026-11-30', evidencias: [{ tipo: 'video', clave: 'local:vgrande7mb', bytes: u.length, duracion: 20 }] } };
  let guardados = 0;
  await subirEvidencias(envio, { guardar: async () => { guardados++; } });
  return { clave: envio.datos.evidencias[0].clave, qr: !!envio.datos.evidencias[0].qr, guardados };
}, { aud: { id: ana.id, sap, nombre: 'Ana Evidencia' } });
ok(/^[\w-]{20,}$/.test(grande.clave) && grande.qr && ['evidencia_parte:0', 'evidencia_parte:1', 'evidencia_parte:2'].every((x) => pedidas.includes(x)), `video de 7 MB subido en 3 partes desde el celular (id de Drive, QR, ${grande.guardados} guardados de avance)`);

console.log('\nEn la nube: registro, Drive y PDF');
const regs = (await api({ accion: 'registros', token: adm, auditor_id: ana.id })).registros;
const reg = await api({ accion: 'registro', token: adm, id: regs[0].id });
const ev = reg.datos.evidencias;
ok(ev.length === 13 && ev.every((e) => /^[\w-]{20,}$/.test(e.clave)), 'las 13 evidencias quedaron con su id de Drive');
ok(ev.filter((e) => e.tipo === 'video').every((e) => /^data:image\/png;base64,/.test(e.qr) && e.duracion > 0), 'cada video quedó con su QR y su duración');
ok(ev[0].nota === 'Estiba con plástico roto', 'la nota de la foto llegó a la nube');
await tab('Mis formatos');
await p.locator('[data-pdf]').first().waitFor({ timeout: 8000 });
await p.screenshot({ path: '/tmp/capturas/ev-03-enviado.png' });

const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
ok(ancho <= 392, `sin desborde horizontal (${ancho}px)`);
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.slice(0, 5).join(' | ') : ''));
await navegador.close();
console.log(`\nCompresión de prueba: foto JPEG 4000×3000 de ${Math.round(pesoPng / 1024)} KB → ${pesosFotos[0]} · video ${avV}`);
console.log(`\n${total - fallas} de ${total} pruebas bien`);
process.exit(fallas ? 1 : 0);
