// Prueba en Chrome (Playwright) de: pestaña «Plantillas» (fijos, personalizados, catálogo, filtros), listas
// desplegables que aprenden, campos de artículo SAP / operador y quitar / restaurar auditores.
// Uso: node google/pruebas/servidor.js 8793 &  luego  BASE=http://localhost:8793/ node pruebas/pantalla-plantillas.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8793/';
const NUBE = BASE + 'nube';
let fallas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
const errores = [];
fs.mkdirSync('/tmp/capturas', { recursive: true });
const nube = async (b) => (await fetch(NUBE, { method: 'POST', body: JSON.stringify(b) })).json();

// Catálogo fijo para la prueba (el real lo arma scripts/armar-catalogo.js)
const CATALOGO = [
  { id: 'c-precinto', codigo: 'CAT-50', titulo: 'VERIFICACIÓN DE PRECINTO DE SALIDA', corto: 'Precinto de salida', descripcion: 'Precinto puesto, número anotado y foto.', categoria: 'Cargue y transporte',
    fuente: [{ titulo: 'Guía de prueba de precintos', url: 'https://example.org/precintos' }], encabezado: [{ id: 'placa', etiqueta: 'Placa', tipo: 'texto', requerido: true }, { id: 'tienda', etiqueta: 'Tienda destino', tipo: 'texto' }],
    secciones: [{ tipo: 'checklist', id: 'precinto', titulo: 'Precinto', escala: 'sino', items: [{ titulo: 'Precinto intacto', texto: 'Sin cortes', critico: true }, { titulo: 'Número coincide' }] }, { tipo: 'area', id: 'obs', etiqueta: 'Observaciones' }], firmas: [{ id: 'firma_auditor', etiqueta: 'Firma del auditor', pie: 'Nombre y SAP' }] },
  { id: 'c-5s', codigo: 'CAT-51', titulo: 'ORDEN Y ASEO (5S) EN MUELLES', corto: '5S en muelles', descripcion: 'Orden del muelle.', categoria: 'Calidad', fuente: [{ titulo: 'Norma de prueba', url: 'https://example.org/5s' }],
    encabezado: [], secciones: [{ tipo: 'checklist', titulo: '5S', items: [{ titulo: 'Pasillos libres' }] }], firmas: [] },
];

const navegador = await chromium.launch();
const nuevo = async (nombre) => {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(`${nombre}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push(`${nombre} consola: ${m.text()}`); });
  p.on('dialog', (d) => d.accept());
  await p.addInitScript(() => { window.__abiertos = []; window.open = (u) => { window.__abiertos.push(u); return null; }; });
  await p.route('**/catalogo/plantillas.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CATALOGO) }));
  return { ctx, p };
};
const aviso = async (p) => (await p.locator('#notificacion').textContent().catch(() => '')) || '';
const esperarAviso = async (p, re, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const a = await aviso(p); if (re.test(a)) return a; await p.waitForTimeout(150); } return await aviso(p); };
const tab = (p, t) => p.locator('#pestanas button', { hasText: t }).click();
const captura = (p, n) => p.screenshot({ path: `/tmp/capturas/pl-${n}.png` });

// ---------------------------------------------------------------- datos de partida (directo a la nube simulada)
const clave = await (await fetch(BASE + '__clave')).text();
const adm = (await nube({ accion: 'entrar_admin', clave })).token;
const ana = (await nube({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Ana Pérez', sap: '50012345', nave: 'Secos' } })).auditor;
const beto = (await nube({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Beto Ruiz', sap: '50099999', nave: 'Fríos' } })).auditor;
const r4 = await nube({ accion: 'registro_guardar', token: ana.token, formato: 'f4', datos: { fecha: '2026-11-30', pallet: 'LPN1', tienda: 'Ara 12', picker: 'Juan Gómez', liberado: 'Sí', lineas: [{ sku: '1001', descripcion: 'Atún 170 g', contado: 5, sistema: 5, operador: 'Juan Gómez' }] } });
ok(!!r4.registro, 'hay un conteo ciego con SKU, tienda y operador (para que las listas aprendan)');

// ---------------------------------------------------------------- administrador: pestaña Plantillas
console.log('\nPestaña Plantillas');
const A = await nuevo('admin');
await A.p.goto(BASE);
await A.p.evaluate(() => document.querySelector('details')?.setAttribute('open', ''));
await A.p.locator('#nubeUrl').fill(NUBE);
await A.p.locator('#claveAdm').fill(clave);
await A.p.locator('#fAdm button').click();
await A.p.locator('#tCuerpo .cifras').waitFor({ timeout: 10000 });
const pestanas = await A.p.locator('#pestanas button').allTextContents();
ok(pestanas.includes('Plantillas') && pestanas.indexOf('Plantillas') === pestanas.indexOf('Tareas') + 1, 'la pestaña «Plantillas» está después de «Tareas»');
await tab(A.p, 'Plantillas');
await A.p.waitForFunction(() => /2 del catálogo/.test(document.querySelector('#plCuenta')?.textContent || ''), null, { timeout: 8000 });
ok(/5 fijas, 0 mías, 2 del catálogo/.test(await A.p.locator('#plCuenta').textContent()), 'lista los 5 fijos y las 2 del catálogo');
ok(await A.p.locator('[data-pl-copiar]').count() === 5 && await A.p.locator('[data-pl-agregar]').count() === 2, 'los fijos tienen «Copiar y editar» y el catálogo «Agregar a mis formatos»');
ok(await A.p.locator('li[data-pl="c-precinto"] a[data-abrir="https://example.org/precintos"]').count() === 1, 'la plantilla del catálogo muestra su fuente con enlace');
await A.p.locator('li[data-pl="c-precinto"] a[data-abrir]').click();
ok((await A.p.evaluate(() => window.__abiertos.at(-1))) === 'https://example.org/precintos', 'el enlace de la fuente se abre fuera de la app');
await A.p.locator('#plOrigen').selectOption('fijo');
ok(await A.p.locator('#plLista li[data-pl]').count() === 5, 'filtro de origen: solo los fijos');
await A.p.locator('#plOrigen').selectOption('');
await A.p.locator('#plCat').selectOption('Calidad');
ok(await A.p.locator('#plLista li[data-pl]').count() === 1 && await A.p.locator('li[data-pl="c-5s"]').count() === 1, 'filtro por categoría');
await A.p.locator('#plCat').selectOption('');
await A.p.locator('#plBuscar').fill('precinto');
ok(await A.p.locator('li[data-pl="c-precinto"]').count() === 1 && await A.p.locator('li[data-pl="f3"]').count() === 1 && await A.p.locator('li[data-pl="f1"]').count() === 0, 'el buscador encuentra por título e ítems');
await A.p.locator('#plBuscar').fill('');
await A.p.locator('[data-pl-ver="f2"]').click();
const blanco2 = await A.p.locator('li[data-pl="f2"] iframe').evaluate((e) => e.srcdoc);
ok(/Código SAP del artículo: ____/.test(blanco2) && /Operador que armó/.test(blanco2), 'ver en blanco el F2 (con SAP del artículo y operador por pallet)');
await A.p.locator('[data-pl-ver="c-precinto"]').click();
ok(/Precinto intacto/.test(await A.p.locator('li[data-pl="c-precinto"] iframe').evaluate((e) => e.srcdoc)), 'ver en blanco una plantilla del catálogo');
await captura(A.p, '01-plantillas');

// Copiar y editar un fijo
await A.p.locator('[data-pl-copiar="f4"]').click();
await A.p.locator('text=Copia del FORMATO 4').waitFor();
ok((await A.p.locator('[data-p=codigo]').inputValue()) === 'FORMATO 4-P', 'copia del fijo con código propio (el fijo no cambia)');
ok(await A.p.locator('[data-p^="secciones.0.columnas."][data-p$=".etiqueta"]').count() === 7, 'el conteo ciego pasa a una tabla con SAP, artículo, operador…');
await A.p.locator('#pGuardar').click();
ok(/Guardado: FORMATO 4-P · versión 1/.test(await esperarAviso(A.p, /Guardado|No|Falta/, 10000)), 'se guarda como formato personalizado');
await A.p.locator('#plLista li', { hasText: 'FORMATO 4-P' }).waitFor({ timeout: 8000 });
const pid = await A.p.locator('#plLista li', { hasText: 'FORMATO 4-P' }).getAttribute('data-pl');
ok(/^p-/.test(pid) && /activo/.test(await A.p.locator(`li[data-pl="${pid}"]`).textContent()), 'vuelve a Plantillas y aparece activo');
await A.p.locator(`[data-pl-estado="${pid}"]`).click();
await esperarAviso(A.p, /desactivado/);
await A.p.waitForFunction((id) => /inactivo/.test(document.querySelector(`li[data-pl="${id}"]`)?.textContent || ''), pid, { timeout: 8000 });
ok(true, 'se desactiva (no se borra) y queda «inactivo»');
await A.p.locator('#plOrigen').selectOption('inactivo');
ok(await A.p.locator('#plLista li[data-pl]').count() === 1, 'filtro «Mis formatos inactivos»');
await A.p.locator(`[data-pl-estado="${pid}"]`).click();
await esperarAviso(A.p, /activado/);
await A.p.locator('#plOrigen').selectOption('');
await A.p.locator(`[data-pl-editar="${pid}"]`).click();
await A.p.locator('text=Editar formato personalizado').waitFor();
await A.p.locator('[data-p=corto]').fill('Conteo ciego propio');
await A.p.locator('[data-p=categoria]').fill('Picking e inventario');
await A.p.locator('#pGuardar').click();
ok(/versión 2/.test(await esperarAviso(A.p, /Guardado|No/, 10000)), 'al editarlo sube a la versión 2');

// Agregar del catálogo
await A.p.locator('#plLista li[data-pl="c-precinto"]').waitFor();
await A.p.locator('[data-pl-agregar="c-precinto"]').click();
await A.p.locator('text=Plantilla del catálogo').waitFor();
ok(await A.p.locator('#contenido a[data-abrir="https://example.org/precintos"]').count() === 1, 'el editor muestra la fuente de la plantilla');
ok(await A.p.locator('[data-p$=".etiqueta"][value="Código SAP del artículo"]').count() === 1 && await A.p.locator('[data-p$=".etiqueta"][value="Operador(es) (quien armó / cargó)"]').count() === 1, 'al crearlo se agregan los campos de código SAP del artículo, artículo y operador');
await A.p.locator('[data-pc="secciones.0.items.1.critico"]').check();
await A.p.locator('#pGuardar').click();
ok(/Guardado: CAT-50/.test(await esperarAviso(A.p, /CAT-50|No se|Falta|existe/, 10000)), 'se agrega a mis formatos después de revisarla');
await A.p.locator('#plLista [data-pl-agregar="c-precinto"]', { hasText: 'Ya está' }).waitFor({ timeout: 8000 });
ok(true, 'la del catálogo queda marcada «Ya está en mis formatos»');
await captura(A.p, '02-plantillas-mias');

// Listas que aprenden
console.log('\nListas que aprenden');
await A.p.locator('[data-sub=listas]').click();
await A.p.locator('#lsLista li[data-ls]').first().waitFor({ timeout: 8000 });
ok(/1001/.test(await A.p.locator('#lsLista').innerHTML()) && /Atún 170 g/.test(await A.p.locator('#lsLista').innerHTML()), 'la lista de artículos aprendió el SAP 1001 con su descripción');
await A.p.locator('#lsTipo').selectOption('operador');
ok(/Juan Gómez/.test(await A.p.locator('#lsLista').innerHTML()), 'la de operadores aprendió a Juan Gómez');
await A.p.locator('#lsNuevo [name=valor]').fill('Pedro Díaz');
await A.p.locator('#lsNuevo button').click();
ok(/agregado/.test(await esperarAviso(A.p, /agregado|No/)), 'el administrador agrega un operador');
await A.p.locator('#lsLista li', { hasText: 'uso' }).filter({ has: A.p.locator('[value="Pedro Díaz"]') }).waitFor();
const liJuan = A.p.locator('#lsLista li').filter({ has: A.p.locator('[value="Juan Gómez"]') });
await liJuan.locator('[data-ls-valor]').fill('Juan David Gómez');
await liJuan.locator('[data-ls-guardar]').click();
ok(/Corrección guardada/.test(await esperarAviso(A.p, /Corrección|No/)), 'corrige un valor');
const liPedro = A.p.locator('#lsLista li').filter({ has: A.p.locator('[value="Pedro Díaz"]') });
await liPedro.locator('[data-ls-ocultar]').click();
ok(/Oculto/.test(await esperarAviso(A.p, /Oculto|No/)), 'oculta un valor (no se borra)');
await A.p.waitForFunction(() => !/Pedro Díaz/.test(document.querySelector('#lsLista')?.innerHTML || ''), null, { timeout: 5000 }).catch(() => {});
ok(!/Pedro Díaz/.test(await A.p.locator('#lsLista').innerHTML()), 'el oculto no se ve…');
await A.p.locator('#lsOcultos').check();
ok(/Pedro Díaz/.test(await A.p.locator('#lsLista').innerHTML()) && /oculto/.test(await A.p.locator('#lsLista').textContent()), '…y sigue con «Ver ocultos»');
await captura(A.p, '03-listas');
await tab(A.p, 'Ajustes');
await A.p.locator('#aIrPlantillas').click();
await A.p.locator('#plCuerpo').waitFor();
ok(await A.p.locator('#pestanas button.activa', { hasText: 'Plantillas' }).count() === 1, 'Ajustes tiene el enlace a la pestaña Plantillas');

// ---------------------------------------------------------------- auditor: listas desplegables (también sin señal)
console.log('\nAuditor: listas desplegables');
const U = await nuevo('auditor');
await U.p.addInitScript((n) => { if (!localStorage.getItem('aud:nube')) localStorage.setItem('aud:nube', JSON.stringify(n)); }, NUBE);
await U.p.goto(BASE + '#a=' + ana.token);
await U.p.locator('text=Hola, Ana Pérez').waitFor({ timeout: 10000 });
await U.p.waitForFunction(() => /Juan David Gómez/.test(localStorage.getItem('aud:catalogos') || ''), null, { timeout: 8000 }).catch(() => {});
const cache = await U.p.evaluate(() => JSON.parse(localStorage.getItem('aud:catalogos') || '{}'));
ok(cache.articulo?.some((x) => x.valor === '1001') && cache.operador?.some((x) => x.valor === 'Juan David Gómez') && !cache.operador?.some((x) => x.valor === 'Pedro Díaz'), 'el celular guarda las listas (con la corrección y sin el oculto)');
await U.ctx.setOffline(true);
await tab(U.p, 'Llenar formato');
await U.p.locator('[data-f=f4]').click();
await U.p.locator('[data-ruta="lineas.0.sku"]').waitFor();
ok(await U.p.locator('#dl-articulo option[value="1001"]').count() === 1 && await U.p.locator('#dl-operador option[value="Juan David Gómez"]').count() === 1 && await U.p.locator('#dl-tienda option[value="Ara 12"]').count() === 1, 'sin señal, el F4 ofrece artículos, operadores y tiendas');
ok((await U.p.locator('[data-ruta="lineas.0.sku"]').getAttribute('list')) === 'dl-articulo' && (await U.p.locator('[data-ruta="lineas.0.operador"]').getAttribute('list')) === 'dl-operador' && (await U.p.locator('[data-ruta=picker]').getAttribute('list')) === 'dl-operador', 'SKU, operador de la línea y operador de picking usan sus listas');
await U.p.locator('[data-ruta="lineas.0.sku"]').fill('1001');
ok((await U.p.locator('[data-ruta="lineas.0.descripcion"]').inputValue()) === 'Atún 170 g', 'al escribir un SAP conocido, el artículo se llena solo');
await U.p.locator('[data-ruta=pallet]').fill('LPN7'); await U.p.locator('[data-ruta=tienda]').fill('Ara 40');
await U.p.locator('[data-ruta="lineas.0.operador"]').fill('Marta Ríos');
await U.p.locator('[data-ruta="lineas.0.contado"]').fill('4'); await U.p.locator('[data-ruta="lineas.0.sistema"]').fill('4');
await U.p.locator('[data-ruta=liberado]').selectOption('Sí');
await captura(U.p, '04-f4-listas');
await U.p.locator('#enviar').click();
await U.p.waitForTimeout(800);
const cache2 = await U.p.evaluate(() => JSON.parse(localStorage.getItem('aud:catalogos') || '{}'));
ok(cache2.operador?.some((x) => x.valor === 'Marta Ríos') && cache2.tienda?.some((x) => x.valor === 'Ara 40'), 'sin señal, lo escrito queda de una vez en las listas del celular');
await U.ctx.setOffline(false);
await U.p.evaluate(() => window.dispatchEvent(new Event('online')));
await U.p.waitForFunction(() => !/por enviar/.test(document.querySelector('#estadoRed')?.textContent || 'por enviar'), null, { timeout: 15000 }).catch(() => {});
const c3 = (await nube({ accion: 'catalogos', token: adm })).catalogos;
ok(c3.operador.some((x) => x.valor === 'Marta Ríos'), 'al volver la señal se envía y la nube también lo aprende');
await tab(U.p, 'Llenar formato');
await U.p.locator('[data-f=f2]').click();
await U.p.locator('[data-ruta="pallets.0.id"]').waitFor({ timeout: 8000 });
ok(await U.p.locator('[data-ruta="pallets.0.sap"]').count() === 1 && await U.p.locator('[data-ruta="pallets.0.operador"][list=dl-operador]').count() === 1 && await U.p.locator('[data-ruta=ruta][list=dl-ruta]').count() === 1, 'F2: cada pallet pide SAP del artículo, artículo y operador');

// ---------------------------------------------------------------- quitar y restaurar auditores
console.log('\nQuitar y restaurar auditores');
await tab(A.p, 'Auditores');
await A.p.locator('[data-quitar-aud]').first().waitFor();
await A.p.locator('li', { hasText: 'Beto Ruiz' }).locator('[data-quitar-aud]').click();
ok(/quitado/.test(await esperarAviso(A.p, /quitado|No/)), 'se quita con confirmación');
await A.p.locator('#verQuitados').waitFor();
ok(await A.p.locator('.lista li', { hasText: 'Beto Ruiz' }).count() === 0 && /Ver quitados \(1\)/.test(await A.p.locator('#verQuitados').textContent()), 'desaparece de la lista y aparece el filtro «Ver quitados (1)»');
ok((await nube({ accion: 'yo', token: beto.token })).estado === 401, 'su enlace deja de funcionar');
await tab(A.p, 'Tareas');
await A.p.locator('#fTarea').waitFor();
ok(await A.p.locator('#fTarea label', { hasText: 'Beto Ruiz' }).count() === 0, 'no sale para asignar tareas');
await tab(A.p, 'Auditores');
await A.p.locator('#verQuitados').click();
await A.p.locator('[data-restaurar]').waitFor();
ok(/quitado 20\d\d-/.test(await A.p.locator('.lista li', { hasText: 'Beto Ruiz' }).textContent()) && await A.p.locator('.lista li', { hasText: 'Beto Ruiz' }).locator('[data-carpeta]').count() === 1, 'en «Ver quitados» se ve con su fecha y su carpeta (historial y PDF)');
await captura(A.p, '05-quitados');
await A.p.locator('[data-restaurar]').click();
ok(/restaurado/.test(await esperarAviso(A.p, /restaurado|No/)), 'se restaura');
await A.p.locator('.lista li', { hasText: 'Beto Ruiz' }).waitFor();
ok((await nube({ accion: 'yo', token: beto.token })).auditor?.nombre === 'Beto Ruiz', 'restaurado, su enlace vuelve a funcionar');

for (const [n, p] of [['admin', A.p], ['auditor', U.p]]) {
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(ancho <= 392, `${n}: sin desborde horizontal (${ancho}px)`);
}
ok(errores.length === 0, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.slice(0, 5).join(' | ') : ''));
await navegador.close();
console.log(`\n${total - fallas} de ${total} pruebas bien`);
process.exit(fallas ? 1 : 0);
