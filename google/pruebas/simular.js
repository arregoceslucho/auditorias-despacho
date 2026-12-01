// Simula Google Apps Script para probar la NUBE de Auditorías de Despacho con node (sin internet).
// Uso: node google/pruebas/simular.js   (antes arma google/publicar/Codigo.gs)
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
require('child_process').execFileSync('node', [path.join(__dirname, '..', 'publicar', 'armar.js')], { stdio: 'ignore' });

let fallas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
const seccion = (t) => console.log('\n' + t);

const firmados = (buf) => Array.from(buf, (b) => (b > 127 ? b - 256 : b));
const aBuffer = (d) => Buffer.isBuffer(d) ? d : Array.isArray(d) ? Buffer.from(d.map((b) => (b < 0 ? b + 256 : b))) : Buffer.from(String(d), 'utf8');
class Blob {
  constructor(d, t, n) { this.buf = aBuffer(d === undefined ? '' : d); this.tipo = t || 'application/octet-stream'; this.nombre = n || ''; }
  getBytes() { return firmados(this.buf); } getDataAsString() { return this.buf.toString('utf8'); }
  getName() { return this.nombre; } setName(n) { this.nombre = n; return this; } getContentType() { return this.tipo; }
  getAs(t) { const b = new Blob(this.buf, t, this.nombre); b.html = this.html; return b; }
}
const violaciones = [];
const prohibido = (q) => () => { violaciones.push(q); throw new Error('PROHIBIDO: ' + q); };

// Drive
let sig = 1; const archivos = {}, carpetas = {};
class Iter { constructor(l) { this.l = l; this.i = 0; } hasNext() { return this.i < this.l.length; } next() { return this.l[this.i++]; } }
class Arch { constructor(b, p) { this.id = 'ARCHIVO' + String(sig++).padStart(26, '0'); this.b = b; this.p = p; archivos[this.id] = this; }
  getId() { return this.id; } getName() { return this.b.nombre; } getBlob() { return this.b; } getUrl() { return 'https://drive.google.com/file/d/' + this.id; }
  moveTo(c) { this.p = c; return this; } setSharing() { return this; } setContent(t) { this.b = new Blob(t, this.b.tipo, this.b.nombre); return this; } }
Arch.prototype.setTrashed = prohibido('mandar a la papelera');
class Carp { constructor(n, p) { this.id = 'CARPETA' + sig++; this.n = n; this.p = p; carpetas[this.id] = this; }
  getId() { return this.id; } getName() { return this.n; } getUrl() { return 'https://drive.google.com/drive/folders/' + this.id; }
  createFolder(n) { return new Carp(n, this); } getFoldersByName(n) { return new Iter(Object.values(carpetas).filter((c) => c.p === this && c.n === n)); }
  createFile(b, contenido, tipo) { if (typeof b === 'string') b = new Blob(contenido, tipo, b); return new Arch(b, this); }
  getFilesByName(n) { return new Iter(Object.values(archivos).filter((a) => a.p === this && a.b.nombre === n)); } }
Carp.prototype.setTrashed = prohibido('carpeta a la papelera');
const raiz = new Carp('Mi unidad');
const rutaDe = (c) => (c && c.p ? rutaDe(c.p) + '/' + c.n : '');
const DriveApp = { Access: { ANYONE_WITH_LINK: 1 }, Permission: { VIEW: 1 }, createFolder: (n) => raiz.createFolder(n), getFoldersByName: (n) => raiz.getFoldersByName(n),
  getFolderById: (id) => { if (!carpetas[id]) throw new Error('no existe'); return carpetas[id]; }, getFileById: (id) => { if (!archivos[id]) throw new Error('no existe ' + id); return archivos[id]; } };

// Hojas
class Rango { constructor(h, r, c, nr, nc) { Object.assign(this, { h, r, c, nr, nc }); }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const f = this.h.d[this.r - 1 + i] || []; const x = []; for (let j = 0; j < this.nc; j++) x.push(f[this.c - 1 + j] ?? ''); o.push(x); } return o; }
  setValues(v) { if (v.length !== this.nr || v.some((f) => f.length !== this.nc)) throw new Error('setValues: tamaño no coincide'); v.forEach((f, i) => { const fila = (this.h.d[this.r - 1 + i] = this.h.d[this.r - 1 + i] || []); f.forEach((x, j) => { if (typeof x === 'string' && x.length > 50000) throw new Error('Celda > 50000'); fila[this.c - 1 + j] = x; }); }); return this; }
  setFontWeight() { return this; } }
class Hoja { constructor(n) { this.n = n; this.d = []; } getLastRow() { let u = 0; this.d.forEach((f, i) => { if (f && f.some((x) => x !== '' && x !== undefined)) u = i + 1; }); return u; }
  getRange(r, c, nr, nc) { return new Rango(this, r, c, nr || 1, nc || 1); } setFrozenRows() {} }
Hoja.prototype.deleteRow = prohibido('borrar fila');
const libros = {};
const SpreadsheetApp = { create: (n) => { const id = 'LIBRO' + sig++; const l = { id, hojas: {}, getId: () => id, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + id,
  getSheetByName: (x) => l.hojas[x] || null, insertSheet: (x) => (l.hojas[x] = new Hoja(x)) }; libros[id] = l; archivos[id] = Object.assign(Object.create(Arch.prototype), { id, b: new Blob('', 'sheet', n), p: raiz }); return l; },
  openById: (id) => { if (!libros[id]) throw new Error('no existe'); return libros[id]; }, flush() {} };

// Servicios
const props = {}, cache = {};
const Utilities = { getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
  computeDigest: (a, v) => firmados(crypto.createHash('sha256').update(String(v)).digest()),
  computeHmacSha256Signature: (v, k) => firmados(crypto.createHmac('sha256', k).update(String(v)).digest()),
  base64Encode: (s) => aBuffer(s).toString('base64'), base64Decode: (s) => firmados(Buffer.from(String(s), 'base64')),
  base64EncodeWebSafe: (s) => aBuffer(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
  newBlob: (d, t, n) => new Blob(d, t, n),
  formatDate: (d, tz, f) => { const x = new Date(d.getTime() - 5 * 3600e3).toISOString(); return f.replace('yyyy', x.slice(0, 4)).replace('yy', x.slice(2, 4)).replace('MM', x.slice(5, 7)).replace('dd', x.slice(8, 10)); } };
const HtmlService = { createHtmlOutput: (h) => ({ html: h, setTitle() { return this; }, getBlob: () => { const b = new Blob(h, 'text/html', 'x.html'); b.html = h; return b; } }) };
const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType() { return { t }; } }) };
const llamadasIA = [];
let iaRompe = false;
const UrlFetchApp = { fetch: (url, op = {}) => {
  const resp = (c, o) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(o) });
  if (url.includes('/models?')) return resp(200, { models: [{ name: 'models/gemini-2.5-flash' }] });
  const cuerpo = JSON.parse(op.payload || '{}');
  llamadasIA.push({ url, cuerpo, headers: op.headers });
  if (iaRompe) return resp(429, {});
  const texto = JSON.stringify(cuerpo);
  const r = /DIAGNÓSTICO del periodo/.test(texto) ? 'Resumen: conformidad baja en muelle. Plan: reforzar ítem 2.' : 'Respuesta de la IA.';
  if (url.includes('generativelanguage')) return resp(200, { candidates: [{ content: { parts: [{ text: r }] } }] });
  return resp(200, { choices: [{ message: { content: r } }] });
} };

const ctx = { console, JSON, Date, Math, Object, String, Number, Array, Error, isNaN, isFinite, parseFloat, parseInt, RegExp, Map, Set,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] ?? null, put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; },
    putAll: (o) => Object.assign(cache, o), getAll: (ks) => Object.fromEntries(ks.filter((k) => k in cache).map((k) => [k, cache[k]])) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp, DriveApp, UrlFetchApp, Utilities, HtmlService, ContentService, Logger: { log() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'publicar', 'Codigo.gs'), 'utf8'), ctx, { filename: 'Codigo.gs' });
const post = (b) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).t);
// Para el servidor de pruebas de la pantalla: solo el entorno simulado, sin correr las pruebas
if (process.env.SOLO_ENTORNO) { module.exports = { ctx, props, post, raiz, llamadasIA }; return; }

// ------------------------------------------------------------------ pruebas
seccion('Arranque y administrador');
ok(post({ accion: 'ping' }).ok, 'ping responde');
ok(/no está inicializada/.test(post({ accion: 'entrar_admin', clave: 'x' }).error), 'sin inicializar avisa');
ctx.inicializar();
ok(/^AUD-\w{4}-\w{4}$/.test(props.ADMIN_CLAVE), 'inicializar crea la clave del administrador');
ok(post({ accion: 'entrar_admin', clave: 'mala' }).estado === 401, 'clave mala → 401');
const adm = post({ accion: 'entrar_admin', clave: props.ADMIN_CLAVE }).token;
ok(/^adm\.\d+\./.test(adm), 'clave buena → sesión de administrador');
ok(post({ accion: 'auditores', token: adm.replace(/.$/, 'X') }).estado === 401, 'sesión alterada → 401');
ok(post({ accion: 'config', token: adm, pagina: 'https://arregoceslucho.github.io/auditorias-despacho/' }).pagina.includes('github.io'), 'se guarda la página pública');

seccion('Auditores y carpetas');
const r1 = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Ana Pérez', sap: '50012345', nave: 'Secos', turno: 'Mañana', telefono: '300 123 4567' } });
const ana = r1.auditor;
ok(ana && ana.id && ana.token.length >= 20, 'crea el perfil con su enlace');
ok(r1.enlace === 'https://arregoceslucho.github.io/auditorias-despacho/#a=' + ana.token, 'enlace para WhatsApp con la página');
ok(rutaDe(carpetas[ana.carpeta_id]) === '/Auditorías de despacho (no borrar)/Auditores/50012345 - Ana Pérez', 'carpeta del auditor con SAP y nombre');
ok(post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Otro', sap: '50012345' } }).estado === 409, 'no deja repetir el SAP');
const beto = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Beto Ruiz', sap: '50099999', nave: 'Fríos' } }).auditor;
ok(post({ accion: 'auditores', token: adm }).auditores.length === 2, 'lista de auditores');

seccion('Tareas y enlaces');
const tc = post({ accion: 'tarea_crear', token: adm, auditores: [ana.id, beto.id], formatos: ['f2', 'f4', 'zz'], titulo: 'Semana 49', vence: '2026-12-05' });
ok(tc.creadas.length === 2 && tc.creadas[0].tarea.formatos.join() === 'f2,f4', 'crea una tarea por auditor (ignora formatos que no existen)');
ok(tc.creadas[0].telefono === '3001234567', 'trae el teléfono para WhatsApp');
const yo = post({ accion: 'yo', token: ana.token });
ok(yo.auditor.nombre === 'Ana Pérez' && yo.tareas.length === 1 && !yo.auditor.token, 'el auditor entra con su enlace y ve solo su tarea');
ok(post({ accion: 'auditores', token: ana.token }).estado === 403, 'el auditor no puede ver la lista de auditores');
ok(post({ accion: 'yo', token: 'x'.repeat(24) }).estado === 401, 'enlace falso → 401');

seccion('Llenar formatos: foto, PDF en la carpeta, tarea');
const foto = post({ accion: 'foto_subir', token: ana.token, base64: Buffer.alloc(3000, 7).toString('base64'), nombre: 'p2-item2.jpg' });
ok(foto.id && archivos[foto.id], 'sube la foto comprimida a la carpeta del auditor');
ok(post({ accion: 'foto_subir', token: ana.token, base64: Buffer.alloc(1600000, 1).toString('base64') }).estado === 413, 'rechaza fotos sin comprimir (> 1,5 MB)');
const f = ctx.__formatos;
const d2 = f.datosIniciales('f2', ana);
d2.ruta = 'R12'; d2.supervisor = 'Carlos Gómez';
d2.pallets.forEach((p) => p.items.forEach((it) => { it.valor = 'si'; }));
d2.pallets[1].items[1] = { n: 2, valor: 'no', obs: 'Atún trocado', foto: foto.id };
d2.auditor = 'Otro nombre'; // se corrige solo
const g = post({ accion: 'registro_guardar', token: ana.token, formato: 'f2', datos: d2, tarea_id: tc.creadas[0].tarea.id, cliente_id: 'c-1' });
ok(g.registro && /2 de 3 pallets/.test(g.registro.resumen), 'guarda el chequeo en muelle con su resumen');
const pdf = archivos[g.registro.pdf_url.match(/d\/(\w+)/)[1]];
ok(pdf && /^FORMATO 2 - Chequeo en muelle .* - Ana Perez - SAP 50012345\.pdf$/.test(pdf.getName()), 'PDF con nombre y SAP del auditor');
ok(pdf.b.tipo === 'application/pdf' && /Ana Pérez/.test(pdf.b.html) && /data:image\/jpeg;base64/.test(pdf.b.html), 'el PDF lleva el nombre y la foto');
ok(rutaDe(pdf.p).startsWith('/Auditorías de despacho (no borrar)/Auditores/50012345 - Ana Pérez/20'), 'el PDF queda en la carpeta del auditor, por mes');
ok(post({ accion: 'registro_guardar', token: ana.token, formato: 'f2', datos: d2, cliente_id: 'c-1' }).repetido, 'reintento sin señal no duplica');
ok(post({ accion: 'yo', token: ana.token }).tareas[0].estado === 'en curso', 'la tarea queda «en curso»');
const d4 = f.datosIniciales('f4', ana); d4.pallet = 'LPN9'; d4.tienda = 'Ara 1'; d4.liberado = 'Sí'; d4.lineas = [{ sku: '1', contado: 5, sistema: 5 }, { sku: '2', contado: 3, sistema: 4 }];
post({ accion: 'registro_guardar', token: ana.token, formato: 'f4', datos: d4, tarea_id: tc.creadas[0].tarea.id });
ok(post({ accion: 'yo', token: ana.token }).tareas[0].estado === 'completa', 'con los 2 formatos la tarea queda completa');
ok(/Falta/.test(post({ accion: 'registro_guardar', token: ana.token, formato: 'f1', datos: f.datosIniciales('f1', ana) }).error), 'no guarda un formato incompleto');
// El administrador llena para un auditor
const d1 = f.datosIniciales('f1', beto); d1.supervisor = 'Carlos'; d1.kpis.forEach((k, i) => { k.resultado = [98.5, 85, 2, 92, 1][i]; });
const g1 = post({ accion: 'registro_guardar', token: adm, auditor_id: beto.id, formato: 'f1', datos: d1 });
ok(g1.registro && g1.metricas.nota < 2.5, 'el administrador llena la evaluación de un auditor (nota baja)');
ok(post({ accion: 'registro', token: ana.token, id: g1.registro.id }).estado === 403, 'un auditor no ve registros de otro');
ok(post({ accion: 'registro', token: adm, id: g.registro.id }).datos.ruta === 'R12', 'el administrador ve los datos completos');
const d5 = f.datosIniciales('f5', beto); d5.tienda = 'Ara 77'; d5.tipo = 'Vencido / próximo a vencer'; d5.accion = 'Revisar FEFO'; d5.pallets_ruta = 40;
post({ accion: 'registro_guardar', token: beto.token, formato: 'f5', datos: d5 });

seccion('Tablero, exportar y PDF del tablero');
const t = post({ accion: 'tablero', token: adm }).tablero;
ok(t.resumen.registros === 4 && t.resumen.conformidad === 66.7 && t.resumen.criticos === 1, 'tablero con conformidad y reclamos');
ok(t.auditores.find((a) => a.nombre === 'Beto Ruiz').semaforo === 'rojo', 'semáforo rojo al auditor con nota baja y reclamo crítico');
ok(t.diagnostico.some((x) => x.nivel === 'alto'), 'diagnóstico con alertas');
const ex = post({ accion: 'exportar', token: adm });
ok(Object.keys(ex.hojas).join() === 'Tablero,Auditores,Pareto,Registros,Hallazgos' && ex.hojas.Registros.length === 5, 'exporta 5 hojas con la tabla de datos');
const tp = post({ accion: 'tablero_pdf', token: adm, analisis: 'Análisis <b>x</b>' });
const tpdf = archivos[tp.pdf_url.match(/d\/(\w+)/)[1]];
ok(tpdf && rutaDe(tpdf.p).endsWith('/Tableros') && !/<b>x/.test(tpdf.b.html), 'PDF del tablero en la carpeta Tableros (texto escapado)');
ok(post({ accion: 'tablero', token: ana.token }).estado === 403, 'el auditor no ve el tablero del equipo');

seccion('Agente Arrego');
const bib = post({ accion: 'biblioteca_importar', token: adm, documentos: [{ nombre: 'auditoria-despacho.md', contenido: '# Biblioteca: Auditoría de despacho\n\n## Muestreo de pallets\nRevisar de 3 a 5 pallets liberados al azar antes del cargue y anotar cada hallazgo con evidencia.' }] });
ok(bib.guardados === 1, 'importa la biblioteca a Drive');
ok(post({ accion: 'biblioteca_importar', token: adm, documentos: [{ nombre: 'x.md', contenido: 'clave gsk_' + 'a'.repeat(30) }] }).estado === 400, 'no guarda documentos con claves');
let ag = post({ accion: 'agente', token: adm, mensaje: 'Haz el diagnóstico del equipo' });
ok(ag.tarea === 'diagnostico' && /reglas/.test(ag.modelo) && /Diagnóstico del equipo/.test(ag.texto), 'sin llaves: diagnóstico por reglas');
props.GEMINI_KEY = 'AQ.prueba'; props.GROQ_KEY = 'gsk_prueba';
ag = post({ accion: 'agente', token: adm, mensaje: 'Haz el diagnóstico del equipo' });
ok(ag.modelo === 'Gemini' && /conformidad baja/.test(ag.texto), 'con Gemini redacta el diagnóstico');
const ult = llamadasIA[llamadasIA.length - 1];
ok(ult.headers['x-goog-api-key'] === 'AQ.prueba' && /Beto Ruiz/.test(JSON.stringify(ult.cuerpo)) && /Muestreo|Auditoría/.test(JSON.stringify(ult.cuerpo)), 'Gemini recibe los datos reales y la biblioteca');
iaRompe = true;
ag = post({ accion: 'agente', token: adm, mensaje: '¿Cuántos pallets reviso?' });
ok(/reglas/.test(ag.modelo) && /3 a 5 pallets/.test(ag.texto), 'si la IA falla, responde con la biblioteca');
iaRompe = false;
ag = post({ accion: 'agente', token: ana.token, mensaje: 'Haz el diagnóstico del equipo' });
ok(ag.tarea === 'pregunta' && !/Beto Ruiz/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)), 'el auditor usa a Arrego sin ver datos de otros');
ag = post({ accion: 'agente', token: adm, mensaje: 'Informe del auditor Beto' });
ok(ag.tarea === 'informe_auditor' && /enfocado/.test(ag.pasos[0]), 'informe de un auditor: encuentra al auditor por el nombre');

seccion('Seguridad: nada se borra');
ok(violaciones.length === 0, 'ninguna llamada borró, mandó a la papelera ni quitó filas');
ok(!JSON.stringify(post({ accion: 'yo', token: ana.token })).includes(ana.token), 'el enlace no viaja en las respuestas del auditor');

console.log(`\n${total - fallas} de ${total} pruebas bien${fallas ? ` · ${fallas} FALLARON` : ''}`);
process.exit(fallas ? 1 : 0);
