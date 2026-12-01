// Prueba de la pantalla completa en Chrome (Playwright) contra la nube simulada.
// Uso: node google/pruebas/servidor.js 8790 &  luego  node pruebas/pantalla.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8790/';
const NUBE = BASE + 'nube';
let fallas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
const errores = [];
fs.mkdirSync('/tmp/capturas', { recursive: true });

const navegador = await chromium.launch();
const nuevo = async (nombre) => {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(`${nombre}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${nombre} consola: ${m.text()}`); });
  p.on('dialog', (d) => d.accept(d.type() === 'prompt' ? (/correo/i.test(d.message()) ? 'jefe@ejemplo.com' : 'Ana Pérez') : undefined));
  // abrirFuera usa window.open: se guarda la dirección en vez de abrir otra pestaña
  await p.addInitScript(() => { window.__abiertos = []; window.open = (u) => { window.__abiertos.push(u); return null; }; });
  return { ctx, p };
};
const aviso = async (p) => (await p.locator('#notificacion').textContent().catch(() => '')) || '';
const esperarAviso = async (p, re, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const a = await aviso(p); if (re.test(a)) return a; await p.waitForTimeout(150); } return await aviso(p); };
const captura = (p, n) => p.screenshot({ path: `/tmp/capturas/${n}.png`, fullPage: false });
const tab = (p, t) => p.locator('#pestanas button', { hasText: t }).click();

// ---------------------------------------------------------------- administrador
console.log('\nAdministrador');
const clave = await (await fetch(BASE + '__clave')).text();
const A = await nuevo('admin');
await A.p.goto(BASE);
await A.p.evaluate(() => document.querySelector('details')?.setAttribute('open', ''));
await A.p.locator('#nubeUrl').fill(NUBE);
await A.p.locator('#claveAdm').fill('mala');
await A.p.locator('#fAdm button').click();
ok(/clave|incorrecta|no/i.test(await esperarAviso(A.p, /./)), 'clave mala avisa');
await A.p.locator('#claveAdm').fill(clave);
await A.p.locator('#fAdm button').click();
await A.p.locator('#tCuerpo .cifras').waitFor({ timeout: 10000 });
ok(await A.p.locator('#pestanas button').count() === 7, 'entra al tablero con 7 pestañas');
await captura(A.p, '01-tablero-vacio');

await tab(A.p, 'Auditores');
await A.p.locator('#nuevo').click();
const llenarAud = async (d) => { for (const [k, v] of Object.entries(d)) { const el = A.p.locator(`#fAuditor [name=${k}]`); if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v); else await el.fill(v); } await A.p.locator('#fAuditor button').click(); };
await llenarAud({ nombre: 'Ana Pérez', sap: '50012345', cedula: '1065000111', nave: 'Fríos', turno: 'Mañana', telefono: '300 123 4567', correo: 'ana@ejemplo.com' });
ok(/Guardado: Ana/.test(await esperarAviso(A.p, /Guardado/)), 'crea a Ana Pérez con su carpeta');
await A.p.locator('#nuevo').waitFor();
await A.p.locator('#nuevo').click();
await llenarAud({ nombre: 'Beto Ruiz', sap: '50099999', nave: 'Secos', telefono: '3157778888' });
await esperarAviso(A.p, /Guardado: Beto/);
await A.p.locator('#nuevo').click();
await llenarAud({ nombre: 'Otra Ana', sap: '50012345' });
ok(/SAP|existe|ya/i.test(await esperarAviso(A.p, /SAP|existe/)), 'no deja repetir el SAP');
await tab(A.p, 'Auditores');
await A.p.locator('[data-wa]').first().waitFor();
ok(await A.p.locator('.lista li').filter({ hasText: 'SAP' }).count() === 2, 'lista 2 auditores');
await A.p.locator('[data-wa]').first().click();
const waAna = (await A.p.evaluate(() => window.__abiertos.at(-1))) || '';
ok(/^https:\/\/wa\.me\/573001234567\?text=/.test(waAna) && /%23a%3D/.test(waAna), 'WhatsApp al celular de Ana con su enlace');
await captura(A.p, '02-auditores');

await tab(A.p, 'Tareas');
await A.p.locator('#fTarea').waitFor();
await A.p.locator('#fTarea label', { hasText: 'Ana Pérez' }).locator('input').check();
await A.p.locator('[name=fmt][value=f2]').check();
await A.p.locator('[name=fmt][value=f3]').check();
await A.p.locator('[name=titulo]').fill('Semana 49 – turno mañana');
await A.p.locator('[name=vence]').fill('2026-12-05');
await A.p.locator('[name=nota]').fill('Revisar muelle 4');
await A.p.locator('#fTarea button').click();
await A.p.locator('[data-envio]').first().waitFor();
await A.p.locator('[data-envio]').first().click();
const waTarea = decodeURIComponent((await A.p.evaluate(() => window.__abiertos.at(-1))) || '');
ok(/Chequeo en muelle, Cargue de vehículo/.test(waTarea) && /Plazo: 2026-12-05/.test(waTarea), 'mensaje de WhatsApp con formatos y plazo');
ok(/Google Calendar/.test(await A.p.locator('#creadas').textContent()), 'el plazo queda en Google Calendar');
const token = (waTarea.match(/#a=([\w-]{20,})/) || [])[1];
ok(!!token, 'el mensaje trae el enlace del auditor');
await captura(A.p, '03-tarea-creada');

// ---------------------------------------------------------------- auditor (enlace de WhatsApp)
console.log('\nAuditor con su enlace');
const U = await nuevo('auditor');
await U.p.addInitScript((n) => { if (!localStorage.getItem('aud:nube')) localStorage.setItem('aud:nube', JSON.stringify(n)); }, NUBE);
await U.p.goto(BASE + '#a=' + token);
await U.p.locator('text=Hola, Ana Pérez').waitFor({ timeout: 10000 });
ok(!(await U.p.evaluate(() => location.hash)), 'el enlace se quita de la barra de direcciones');
ok(await U.p.locator('#pestanas button').count() === 5, 'auditor ve 5 pestañas (sin tablero ni auditores)');
ok(await U.p.locator('[data-llenar=f2]').count() === 1 && await U.p.locator('[data-llenar=f3]').count() === 1, 've los 2 formatos asignados');
await captura(U.p, '04-auditor-inicio');

await U.p.locator('[data-llenar=f2]').click();
await U.p.locator('[data-ruta=ruta]').waitFor();
ok((await U.p.locator('input[readonly]').nth(0).inputValue()) === 'Ana Pérez', 'nombre del auditor automático');
await U.p.locator('#enviar').click();
ok(/Falta/.test(await esperarAviso(U.p, /Falta/)), 'no deja enviar incompleto');
await U.p.locator('[data-ruta=ruta]').fill('Tienda ARA 1234 Valledupar');
await U.p.locator('[data-ruta=supervisor]').fill('Luis Mendoza');
// 3 pallets: todo cumple salvo el pallet 2, ítem 2 (con hallazgo y foto)
for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) {
  const v = i === 1 && j === 1 ? 'no' : 'si';
  await U.p.locator(`[data-sino="pallets.${i}.items.${j}.valor"][data-v=${v}]`).click();
}
await U.p.locator('[data-ruta="pallets.1.items.1.obs"]').fill('Faltan 2 cajas de leche en polvo');
// foto grande (2400×1800) para ver la compresión
const foto = await U.p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1800; const g = c.getContext('2d'); for (let k = 0; k < 4000; k++) { g.fillStyle = `hsl(${k % 360},70%,${30 + (k % 50)}%)`; g.fillRect(Math.random() * 2400, Math.random() * 1800, 40, 40); } return c.toDataURL('image/png').split(',')[1]; });
await U.p.locator('[data-foto="pallets.1.items.1.foto"]').setInputFiles({ name: 'evidencia.png', mimeType: 'image/png', buffer: Buffer.from(foto, 'base64') });
const avisoFoto = await esperarAviso(U.p, /comprimida/);
const kb = (avisoFoto.match(/→ ([\d.,]+) KB/) || [])[1];
ok(!!kb && Number(kb.replace(/\./g, '').replace(',', '.')) <= 360, `foto comprimida (${avisoFoto})`);
await U.p.locator('img.miniatura').first().waitFor();
// firmas
for (const id of ['firma_supervisor', 'firma_auditor']) {
  const cv = U.p.locator(`[data-firma=${id}] canvas`);
  await cv.scrollIntoViewIfNeeded();
  const b = await cv.boundingBox();
  await U.p.mouse.move(b.x + 20, b.y + 30); await U.p.mouse.down();
  for (let k = 0; k < 12; k++) await U.p.mouse.move(b.x + 30 + k * 20, b.y + 30 + (k % 2) * 25);
  await U.p.mouse.up();
  await U.p.locator(`[data-ok-firma=${id}]`).click();
}
ok(await U.p.locator('.firma-bloque img').count() === 2, 'las dos firmas quedan guardadas');
const res = await U.p.locator('#resF').textContent();
ok(/conformidad|Conformidad/.test(res) && /1 hallazgo/.test(res), `resultado en vivo: ${res}`);
await captura(U.p, '05-formato-lleno');

// borrador: recargar y seguir
await U.p.reload();
await U.p.locator('text=Borradores').waitFor({ timeout: 8000 });
ok(true, 'el borrador sobrevive a cerrar la app');
await U.p.locator('[data-borrador]').first().click();
await U.p.locator('text=Borrador recuperado').waitFor();
ok((await U.p.locator('[data-ruta=ruta]').inputValue()).includes('1234'), 'el borrador trae lo escrito');

// sin señal → cola; con señal → se envía solo
await U.ctx.setOffline(true);
await U.p.locator('#enviar').click();
ok(/Sin señal/.test(await esperarAviso(U.p, /Sin señal|No se pudo/)), 'sin señal queda en cola');
await U.p.locator('text=por enviar').first().waitFor({ timeout: 5000 });
await captura(U.p, '06-en-cola');
await U.ctx.setOffline(false);
await U.p.evaluate(() => window.dispatchEvent(new Event('online')));
ok(/enviado/.test(await esperarAviso(U.p, /enviado/, 15000)), 'al volver la señal se envía y queda en PDF');
await tab(U.p, 'Mis formatos');
await U.p.locator('[data-pdf]').first().waitFor({ timeout: 8000 });
ok(await U.p.locator('[data-pdf]').count() === 1, 'aparece en «Mis formatos» con su PDF');
await U.p.locator('[data-pdf]').first().click();
ok(/drive\.google\.com\/file\/d\//.test(await U.p.evaluate(() => window.__abiertos.at(-1))), 'el PDF abre en Drive');
await tab(U.p, 'Mis tareas');
await U.p.locator('[data-llenar=f2]', { hasText: '✔' }).waitFor({ timeout: 8000 });
ok(true, 'la tarea marca el formato 2 como hecho');

// formato 3 con fríos: temperatura alta
await U.p.locator('[data-llenar=f3]').click();
await U.p.locator('[data-ruta=placa]').waitFor().catch(() => {});
const camposF3 = await U.p.locator('#formulario [data-ruta]').evaluateAll((l) => l.map((e) => e.dataset.ruta));
for (const r of camposF3) {
  const el = U.p.locator(`#formulario [data-ruta="${r}"]`);
  const tag = await el.evaluate((e) => e.tagName + ':' + (e.type || ''));
  if (r === 'nave') await el.selectOption('Fríos');
  else if (tag.startsWith('SELECT')) { const ops = await el.locator('option').allTextContents(); if (ops[1]) await el.selectOption({ index: 1 }); }
  else if (/temp_vehiculo/.test(r)) await el.fill('2');
  else if (/temp_producto/.test(r)) await el.fill('7.5');
  else if (/estibas/.test(r)) await el.fill('6');
  else if (tag === 'INPUT:number') await el.fill('1');
  else if (tag === 'INPUT:date') await el.fill('2026-11-30');
  else if (tag === 'INPUT:time') await el.fill('08:30');
  else if (tag === 'INPUT:month') await el.fill('2026-11');
  else if (tag.startsWith('INPUT') || tag.startsWith('TEXTAREA')) { if (!(await el.inputValue())) await el.fill(/precinto/.test(r) ? 'JM123456' : 'X1'); }
}
for (const b of await U.p.locator('[data-sino][data-v=si]').all()) await b.click();
await U.p.locator('#enviar').click();
const r3 = await esperarAviso(U.p, /Guardado|Falta|No se pudo/, 15000);
const guardado3 = await U.p.locator('text=✔ Guardado').count();
ok(guardado3 === 1, 'formato 3 guardado' + (guardado3 ? '' : ` (${r3})`));
ok(/temperatura|Temperatura|°C/.test(await U.p.locator('#contenido').textContent()), 'avisa la temperatura de producto fuera de rango en fríos');
await captura(U.p, '07-f3-resultado');

// el auditor no puede pedir cosas del administrador
const prohibido = await U.p.evaluate(async (n) => { const t = JSON.parse(localStorage.getItem('aud:token')); const r = await fetch(n, { method: 'POST', body: JSON.stringify({ accion: 'auditores', token: t }) }); return (await r.json()).estado; }, NUBE);
ok(prohibido === 403, 'el auditor no puede ver la lista de auditores (403)');

// Arrego sin internet en el celular del auditor
await tab(U.p, 'Arrego');
await U.ctx.setOffline(true);
await U.p.locator('[data-q]').first().click();
await U.p.locator('.msg.agente', { hasText: 'biblioteca' }).first().waitFor({ timeout: 10000 }).catch(() => {});
const sinRed = await U.p.locator('.msg.agente').last().textContent();
ok(sinRed.length > 80 && !/No pude responder/.test(sinRed), 'Arrego responde sin internet con la biblioteca');
await U.ctx.setOffline(false);
await captura(U.p, '08-arrego-auditor');

// ---------------------------------------------------------------- administrador: tablero, Excel, PDF, Arrego, ajustes
console.log('\nTablero y exportar');
await tab(A.p, 'Tablero');
await A.p.locator('#tCuerpo .cifras').waitFor();
await A.p.waitForTimeout(800);
const cifras = await A.p.locator('#tCuerpo').textContent();
ok(/Formatos registrados/.test(cifras) && /Pareto/.test(cifras), 'tablero con indicadores y Pareto');
ok(await A.p.locator('#tCuerpo table tbody tr').count() >= 2, 'tabla de auditores con semáforo');
ok(/Diagnóstico/.test(cifras) && await A.p.locator('#tCuerpo ol li').count() >= 1, 'diagnóstico con acciones');
await captura(A.p, '09-tablero');
const [descarga] = await Promise.all([A.p.waitForEvent('download', { timeout: 15000 }), A.p.locator('#tExcel').click()]);
const ruta = '/tmp/capturas/tablero.xlsx'; await descarga.saveAs(ruta);
ok(fs.statSync(ruta).size > 5000 && /tablero-auditorias-\d{4}-\d\d-\d\d\.xlsx/.test(descarga.suggestedFilename()), `Excel descargado (${descarga.suggestedFilename()})`);
await A.p.locator('#tArrego').click();
await A.p.locator('#tAnalisis h2').waitFor({ timeout: 15000 });
ok((await A.p.locator('#tAnalisis').textContent()).length > 60, 'Arrego analiza el tablero');
await A.p.locator('#tPdf').click();
ok(/PDF guardado/.test(await esperarAviso(A.p, /PDF guardado|No/, 15000)), 'PDF del tablero en Drive');

await tab(A.p, 'Registros');
await A.p.locator('#listaReg li').first().waitFor();
ok(await A.p.locator('#listaReg [data-pdf]').count() === 2, 'el administrador ve los 2 registros');

await tab(A.p, 'Llenar formato');
await A.p.locator('#selAud').selectOption({ label: 'Beto Ruiz · SAP 50099999' });
await A.p.locator('[data-f=f1]').click();
await A.p.locator('[data-ruta="kpis.0.resultado"]').waitFor();
const vals = ['99.6', '104', '1', '100', '0'];
for (let i = 0; i < 5; i++) await A.p.locator(`[data-ruta="kpis.${i}.resultado"]`).fill(vals[i]);
const sug = await A.p.locator('[data-sug="0"]').textContent();
ok(/sugerido: 4/.test(sug), 'la app sugiere el puntaje (99,6 % → 4)');
await A.p.locator('[data-punto="0"][data-n="5"]').click();
ok(await A.p.locator('[data-punto="0"][data-n="5"].activo').count() === 1, 'el supervisor puede cambiar el puntaje');
for (const c of await A.p.locator('#formulario [data-ruta]').all()) { const r = await c.getAttribute('data-ruta'); if (/kpis/.test(r)) continue; const t = await c.evaluate((e) => e.tagName + ':' + (e.type || '')); if (t === 'INPUT:month' && !(await c.inputValue())) await c.fill('2026-11'); else if (/^INPUT:text|^TEXTAREA/.test(t) && !(await c.inputValue())) await c.fill('Luis Mendoza'); else if (t.startsWith('SELECT')) { await c.selectOption({ index: 1 }).catch(() => {}); } }
await A.p.locator('#enviar').click();
const r1 = await esperarAviso(A.p, /Guardado|Falta|No se pudo/, 12000);
ok(await A.p.locator('text=✔ Guardado').count() === 1, 'el administrador llena la evaluación mensual de Beto' + (/Falta/.test(r1) ? ` (${r1})` : ''));
await captura(A.p, '10-f1-guardado');

await tab(A.p, 'Arrego');
await A.p.locator('#pregunta').fill('Haz el diagnóstico del equipo');
await A.p.locator('#fChat button.boton').first().click();
await A.p.locator('.msg.agente').last().waitFor();
await A.p.waitForFunction(() => !/trabajando/.test(document.querySelector('.msg.agente:last-child')?.textContent || ''), null, { timeout: 15000 });
ok((await A.p.locator('.msg.agente').last().textContent()).length > 40, 'Arrego responde al administrador');
await captura(A.p, '11-arrego-admin');

await tab(A.p, 'Ajustes');
await A.p.waitForFunction(() => !/Revisando/.test(document.querySelector('#bibEstado')?.textContent || 'Revisando'), null, { timeout: 10000 });
ok(/desactualizado|faltan/.test(await A.p.locator('#bibEstado').textContent()), 'avisa que la biblioteca no está en Drive');
await A.p.locator('#bibSubir').click();
await A.p.waitForFunction(() => /al día/.test(document.querySelector('#bibEstado')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
ok(/Drive al día: 50 de 50/.test(await A.p.locator('#bibEstado').textContent()), 'después de subir: «Drive al día: 50 de 50»');
await captura(A.p, '12-ajustes');

// escáner: el administrador escanea un papel y la IA reconoce el formato
console.log('\nEscáner y Google');
await fetch(BASE + '__ia?on=1');
await tab(A.p, 'Llenar formato');
await A.p.locator('#selAud').selectOption({ label: 'Beto Ruiz · SAP 50099999' });
const papel = await A.p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1800; c.height = 2400; const g = c.getContext('2d'); g.fillStyle = '#5a4a3a'; g.fillRect(0, 0, 1800, 2400); g.fillStyle = '#f4f1e8'; g.fillRect(200, 250, 1400, 1900); g.fillStyle = '#222'; g.font = '48px serif'; for (let y = 400; y < 2000; y += 90) g.fillText('FORMATO 2 · Pallet ____ Cumple [X]', 260, y); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; });
await A.p.locator('#papelDetectar').setInputFiles({ name: 'papel.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(papel, 'base64') });
const avisoV = await esperarAviso(A.p, /virtualizada/);
ok(/recortada/.test(avisoV), `la hoja se virtualiza y se recorta (${avisoV.slice(0, 60)}…)`);
await A.p.locator('#escaneoInfo .aviso').waitFor({ timeout: 20000 });
ok((await A.p.locator('[data-ruta=ruta]').inputValue()) === 'ARA 1234 Valledupar' && (await A.p.locator('[data-ruta=supervisor]').inputValue()) === 'Luis Mendoza', 'la IA reconoce el formato 2 y llena el encabezado');
ok((await A.p.locator('input[readonly]').nth(0).inputValue()) === 'Beto Ruiz', 'el nombre sigue siendo el del auditor elegido');
ok(await A.p.locator('[data-sino="pallets.0.items.2.valor"][data-v=no].activo').count() === 1, 'marca el «No cumple» que estaba en el papel');
ok(/La IA \(Gemini\) llenó/.test(await A.p.locator('#escaneoInfo').textContent()) && /El muelle no se lee/.test(await A.p.locator('#escaneoInfo').textContent()), 'muestra qué llenó y qué revisar');
await captura(A.p, '13-escaneo');
await A.p.locator('[data-ruta="pallets.0.items.2.obs"]').fill('Faltan 2 cajas');
for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { const b = A.p.locator(`[data-sino="pallets.${i}.items.${j}.valor"].activo`); if (!(await b.count())) await A.p.locator(`[data-sino="pallets.${i}.items.${j}.valor"][data-v=si]`).click(); }
await A.p.locator('#enviar').click();
await A.p.locator('text=✔ Guardado').waitFor({ timeout: 15000 });
ok(true, 'el formato escaneado se guarda con el papel como anexo');
await fetch(BASE + '__ia?on=0');

await tab(A.p, 'Tablero');
await A.p.locator('#tCuerpo .cifras').waitFor();
await A.p.locator('#tHoja').click();
await A.p.waitForFunction(() => window.__abiertos.some((u) => /#gid=/.test(u)), null, { timeout: 15000 });
ok(true, 'el panel con gráficos abre en Google Sheets');
await A.p.locator('#tCorreo').click();
ok(/enviado a jefe@ejemplo.com/.test(await esperarAviso(A.p, /enviado|No/, 15000)), 'el tablero se envía por Gmail');
await tab(A.p, 'Arrego');
await A.p.locator('[data-doc-msg]').last().click();
await A.p.waitForFunction(() => window.__abiertos.some((u) => /docs\.google\.com\/document/.test(u)), null, { timeout: 15000 });
ok(true, 'la respuesta de Arrego se guarda en Google Docs');
await tab(A.p, 'Ajustes');
await A.p.locator('#gCorreo').waitFor({ timeout: 10000 });
ok((await A.p.locator('#gCorreo').inputValue()) === 'arregoceslucho@gmail.com', 'ajustes de Google con el correo de la cuenta');
await A.p.locator('[data-g=automaticos]').check();
await A.p.locator('#gGuardar').click();
ok(/guardadas/.test(await esperarAviso(A.p, /guardadas|No/, 10000)), 'activa los automáticos');
await A.p.locator('#gPlantillas').click();
await A.p.locator('#gPl li').first().waitFor({ timeout: 15000 });
ok(await A.p.locator('#gPl li').count() === 5, 'las 5 plantillas para imprimir en Drive');
await captura(A.p, '14-google');

// desactivar (no borrar) a un auditor: su enlace deja de servir
await tab(A.p, 'Auditores');
await A.p.locator('li', { hasText: 'Ana Pérez' }).locator('[data-editar]').click();
await A.p.locator('#fAuditor [name=activo]').uncheck();
await A.p.locator('#fAuditor button').click();
await esperarAviso(A.p, /Guardado/);
await U.p.reload();
await U.p.locator('text=desactivado').waitFor({ timeout: 8000 }).catch(() => {});
ok(/desactivado/.test(await U.p.locator('#contenido').textContent()), 'auditor desactivado no puede entrar (no se borra nada)');

// ancho: nada se sale de la pantalla de 390 px
for (const [n, p] of [['admin', A.p], ['auditor', U.p]]) {
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(ancho <= 392, `${n}: sin desborde horizontal (${ancho}px)`);
}

ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.slice(0, 5).join(' | ') : ''));
await navegador.close();
console.log(`\n${total - fallas} de ${total} pruebas bien`);
process.exit(fallas ? 1 : 0);
