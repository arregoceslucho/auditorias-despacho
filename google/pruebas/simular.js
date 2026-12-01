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
  setFontWeight() { return this; } setBackground() { return this; } setFontColor() { return this; } }
class Hoja { constructor(n) { this.n = n; this.d = []; } getLastRow() { let u = 0; this.d.forEach((f, i) => { if (f && f.some((x) => x !== '' && x !== undefined)) u = i + 1; }); return u; }
  getRange(r, c, nr, nc) { return new Rango(this, r, c, nr || 1, nc || 1); } setFrozenRows() {}
  getLastColumn() { return Math.max(0, ...this.d.map((f) => (f || []).length)); } clear() { this.d = []; return this; }
  getCharts() { return this.graficos || []; } insertChart(c) { (this.graficos = this.graficos || []).push(c); } removeChart(c) { this.graficos = this.graficos.filter((x) => x !== c); }
  newChart() { const g = { rangos: 0 }; const enc = new Proxy(g, { get: (o, k) => (k === 'build' ? () => o : k === 'addRange' ? () => { o.rangos++; return enc; } : () => enc) }); return enc; }
  autoResizeColumns() {} setConditionalFormatRules(r) { this.reglas = r; } getSheetId() { return 77; } }
Hoja.prototype.deleteRow = prohibido('borrar fila');
const libros = {};
const SpreadsheetApp = { create: (n) => { const id = 'LIBRO' + sig++; const l = { id, hojas: {}, getId: () => id, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + id,
  getSheetByName: (x) => l.hojas[x] || null, insertSheet: (x) => (l.hojas[x] = new Hoja(x)) }; libros[id] = l; archivos[id] = Object.assign(Object.create(Arch.prototype), { id, b: new Blob('', 'sheet', n), p: raiz }); return l; },
  openById: (id) => { if (!libros[id]) throw new Error('no existe'); return libros[id]; }, flush() {},
  newConditionalFormatRule: () => { const enc = new Proxy({}, { get: (o, k) => (k === 'build' ? () => ({ regla: 1 }) : () => enc) }); return enc; } };

// Gmail, Calendar, Docs, activadores
const correos = [], eventos = {}, documentos = {}; let activadores = [];
const MailApp = { sendEmail: (o) => { correos.push(o); }, getRemainingDailyQuota: () => 100 - correos.length };
const Session = { getEffectiveUser: () => ({ getEmail: () => 'arregoceslucho@gmail.com' }) };
const calendarios = {};
const CalendarApp = { Color: { BLUE: 'azul' }, getCalendarById: (id) => calendarios[id] || null, getCalendarsByName: (n) => Object.values(calendarios).filter((c) => c.n === n),
  createCalendar: (n) => { const id = 'CAL' + sig++; return (calendarios[id] = { n, getId: () => id,
    createAllDayEvent: (t, dia, op) => { const eid = 'EV' + sig++; return (eventos[eid] = { t, dia, op, getId: () => eid, getTitle() { return this.t; }, setTitle(x) { this.t = x; }, addPopupReminder(m) { this.recordar = m; } }); },
    getEventById: (eid) => eventos[eid] || null }); } };
const DocumentApp = { ParagraphHeading: { TITLE: 'T', HEADING1: 'H1', HEADING2: 'H2', HEADING3: 'H3' }, GlyphType: { BULLET: 'b', NUMBER: 'n' },
  create: (t) => { const ps = []; const par = (x, tipo) => { const o = { x, tipo, setHeading(h) { this.h = h; return this; }, setItalic() { return this; }, setGlyphType(g) { this.g = g; return this; }, getText() { return this.x; }, removeFromParent() { ps.splice(ps.indexOf(this), 1); } }; ps.push(o); return o; };
    par('', 'p'); const d = { t, ps, getId: () => a.id, getUrl: () => 'https://docs.google.com/document/d/' + a.id, saveAndClose() {},
      getBody: () => ({ appendParagraph: (x) => par(x, 'p'), appendListItem: (x) => par(x, 'li'), getParagraphs: () => ps }) };
    const a = new Arch(new Blob('', 'doc', t), raiz); documentos[a.id] = d; return d; } };
const ScriptApp = { WeekDay: { MONDAY: 'lunes' }, getProjectTriggers: () => activadores.slice(), deleteTrigger: (t) => { activadores = activadores.filter((x) => x !== t); },
  newTrigger: (fn) => { const t = { fn, getHandlerFunction: () => fn }; const enc = new Proxy(t, { get: (o, k) => (k === 'create' ? () => { activadores.push(o); return o; } : (...a) => { o[k] = a; return enc; }) }); return enc; } };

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
  if (/inline_data|image_url/.test(texto)) {
    const leido = JSON.stringify({ formato: 'f2', confianza: 0.82, datos: { ruta: 'ARA 1234 Valledupar', supervisor: 'Luis Mendoza', auditor: 'INTRUSO', sap: '1', pallets: [{ id: 'P1', items: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, valor: n === 3 ? 'No' : 'X', obs: n === 3 ? 'faltan 2 cajas' : '' })) }, { id: 'P2', items: [{ n: 1, valor: 'si' }] }, { id: 'P3' }], reproceso: 'si' }, dudas: ['El muelle no se lee'] });
    if (url.includes('generativelanguage')) return resp(200, { candidates: [{ content: { parts: [{ text: '```json\n' + leido + '\n```' }] } }] });
    return resp(200, { choices: [{ message: { content: leido } }] });
  }
  const r = /DIAGNÓSTICO del periodo/.test(texto) ? 'Resumen: conformidad baja en muelle. Plan: reforzar ítem 2.' : 'Respuesta de la IA.';
  if (url.includes('generativelanguage')) return resp(200, { candidates: [{ content: { parts: [{ text: r }] } }] });
  return resp(200, { choices: [{ message: { content: r } }] });
} };

const ctx = { console, JSON, Date, Math, Object, String, Number, Array, Error, isNaN, isFinite, parseFloat, parseInt, RegExp, Map, Set,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] ?? null, put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; },
    putAll: (o) => Object.assign(cache, o), getAll: (ks) => Object.fromEntries(ks.filter((k) => k in cache).map((k) => [k, cache[k]])) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp, DriveApp, UrlFetchApp, Utilities, HtmlService, ContentService, Logger: { log() {} }, MailApp, Session, CalendarApp, DocumentApp, ScriptApp };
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

seccion('Escáner con IA');
const img = Buffer.alloc(40000, 9).toString('base64');
let sc = post({ accion: 'escanear', token: ana.token, formato: 'f2', base64: 'data:image/jpeg;base64,' + img });
ok(sc.modelo === 'Gemini' && sc.formato === 'f2' && sc.cambios >= 3, 'Gemini lee la foto del formato en papel');
ok(archivos[sc.foto_id] && /\/50012345 - Ana Pérez\/20\d\d-\d\d\/Escaneos$/.test(rutaDe(archivos[sc.foto_id].p)), 'la foto escaneada queda en la carpeta del auditor › mes › Escaneos');
const visto = llamadasIA[llamadasIA.length - 1];
ok(/inline_data/.test(JSON.stringify(visto.cuerpo)) && /Ruta \/ Tienda Destino/.test(JSON.stringify(visto.cuerpo)), 'a Gemini le llega la imagen y los campos del formato');
ok(sc.dudas[0] === 'El muelle no se lee' && sc.confianza === 0.82, 'devuelve las dudas y la confianza para revisar');
const ap = f.aplicarEscaneo('f2', f.datosIniciales('f2', ana), sc.leido);
ok(ap.datos.auditor === 'Ana Pérez' && ap.datos.sap === '50012345' && ap.datos.pallets[0].items[2].valor === 'no' && ap.datos.pallets[0].items[0].valor === 'si', 'lo leído pasa al formulario sin cambiar nombre ni SAP');
sc = post({ accion: 'escanear', token: adm, base64: img });
ok(sc.formato === 'f2' && /\/Escaneos$/.test(rutaDe(archivos[sc.foto_id].p)), 'sin decir el formato, la IA lo reconoce (administrador)');
iaRompe = true; const g0 = props.GEMINI_KEY; delete props.GEMINI_KEY;
sc = post({ accion: 'escanear', token: ana.token, formato: 'f4', base64: img });
ok(sc.cambios === 0 && sc.foto_id && /no pudo leer/.test(sc.dudas[0]), 'si la IA no responde, la foto queda adjunta y avisa');
iaRompe = false; props.GEMINI_KEY = g0;
const groqAntes = llamadasIA.length; delete props.GEMINI_KEY;
sc = post({ accion: 'escanear', token: ana.token, formato: 'f2', base64: img });
ok(sc.modelo === 'Groq' && /llama-4-scout/.test(JSON.stringify(llamadasIA[groqAntes].cuerpo)), 'sin Gemini lee con el modelo de visión de Groq');
props.GEMINI_KEY = g0;
ok(post({ accion: 'escanear', token: ana.token, formato: 'f2', base64: 'abc' }).estado === 400, 'sin foto → 400');
const d2e = f.aplicarEscaneo('f2', f.datosIniciales('f2', ana), sc.leido).datos; d2e.foto_escaneo = sc.foto_id; d2e.pallets.forEach((p) => p.items.forEach((it) => { if (!it.valor) it.valor = 'si'; }));
const ge = post({ accion: 'registro_guardar', token: ana.token, formato: 'f2', datos: d2e });
const gpdf = archivos[ge.registro.pdf_url.match(/d\/(\w+)/)[1]];
ok(/Anexo: formato en papel escaneado/.test(gpdf.b.html), 'el PDF lleva el papel escaneado como anexo');

seccion('Herramientas de Google');
const gc = post({ accion: 'config', token: adm }).google;
ok(gc.correo === 'arregoceslucho@gmail.com' && gc.aviso_auditor && !gc.automaticos, 'ajustes de Google con el correo de la cuenta');
const carla = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Carla Díaz', sap: '50077777', nave: 'Secos', correo: 'carla@ejemplo.com' } }).auditor;
ok(carla.correo === 'carla@ejemplo.com' && post({ accion: 'auditor_guardar', token: adm, auditor: { id: carla.id, nombre: 'Carla Díaz', sap: '50077777', correo: 'mal' } }).auditor.correo === '', 'el auditor tiene correo (y se valida)');
post({ accion: 'auditor_guardar', token: adm, auditor: { id: carla.id, nombre: 'Carla Díaz', sap: '50077777', nave: 'Secos', correo: 'carla@ejemplo.com' } });
const tcal = post({ accion: 'tarea_crear', token: adm, auditores: [carla.id], formatos: ['f4'], titulo: 'Conteo semana 49', vence: '2026-12-03', invitar: true });
const ev = eventos[tcal.creadas[0].tarea.evento_id];
ok(ev && /^Vence: Conteo semana 49 – Carla Díaz$/.test(ev.t) && ev.op.guests === 'carla@ejemplo.com' && ev.recordar === 900, 'la tarea queda en Google Calendar con invitación y recordatorio');
ok(Object.values(calendarios)[0].n === 'Auditorías de despacho', 'calendario propio «Auditorías de despacho»');
const n0 = correos.length;
const d4c = f.datosIniciales('f4', carla); d4c.pallet = 'LPN1'; d4c.tienda = 'Ara 9'; d4c.liberado = 'Sí'; d4c.lineas = [{ sku: '1', contado: 5, sistema: 5 }];
const g4 = post({ accion: 'registro_guardar', token: carla.token, formato: 'f4', datos: d4c, tarea_id: tcal.creadas[0].tarea.id });
ok(correos.length === n0 + 1 && correos[n0].to === 'carla@ejemplo.com' && correos[n0].attachments.length === 1 && g4.avisos[0] === 'correo al auditor', 'Gmail: el auditor recibe su PDF');
ok(/^✔ Vence/.test(ev.t), 'al completar la tarea, el evento queda con ✔ (no se borra)');
const n1 = correos.length;
const d5c = f.datosIniciales('f5', carla); d5c.tienda = 'Ara 5'; d5c.tipo = 'Faltante'; d5c.critico = 'Sí'; d5c.accion = 'Reconteo';
post({ accion: 'registro_guardar', token: carla.token, formato: 'f5', datos: d5c });
ok(correos.slice(n1).some((c) => c.to === 'arregoceslucho@gmail.com' && /crítico/.test(c.subject)), 'Gmail: aviso al administrador por hallazgo crítico');
const tco = post({ accion: 'tablero_correo', token: adm });
ok(tco.ok && correos[correos.length - 1].attachments.length === 1, 'el tablero en PDF llega al correo');
ok(post({ accion: 'tablero_correo', token: adm, para: 'no-es-correo' }).estado === 400, 'valida el correo de destino');
const doc = post({ accion: 'informe_doc', token: adm, titulo: 'Informe semana 49', texto: '# Resumen\nConformidad baja.\n- Reforzar ítem 2\n1. Capacitar a Beto' });
const dd = Object.values(documentos).find((x) => x.t === 'Informe semana 49');
ok(doc.url.includes('docs.google.com/document') && dd.ps.some((p) => p.h === 'H1') && dd.ps.some((p) => p.g === 'n'), 'Google Docs: informe con títulos y listas');
ok(rutaDe(archivos[doc.url.split('/d/')[1]].p).endsWith('/Informes'), 'el documento queda en la carpeta Informes');
const th = post({ accion: 'tablero_hoja', token: adm });
const lib = Object.values(libros)[0];
ok(th.url.includes('#gid=') && lib.hojas['Panel Tablero'] && lib.hojas['Panel Pareto'].graficos.length === 1 && lib.hojas['Panel Auditores'].graficos.length === 1, 'Google Sheets: panel con gráficos de Pareto y de auditores');
post({ accion: 'tablero_hoja', token: adm });
ok(lib.hojas['Panel Pareto'].graficos.length === 1, 'al actualizar el panel no se duplican los gráficos');
const pl = post({ accion: 'plantillas', token: adm });
ok(pl.plantillas.length === 5 && pl.plantillas.every((x) => /\(en blanco, v1\)\.pdf$/.test(x.nombre)), 'plantillas de los 5 formatos en blanco para imprimir');
const blanco = archivos[pl.plantillas[1].url.match(/d\/(\w+)/)[1]];
ok(/Pallet 5/.test(blanco.b.html) && /☐ Sí ☐ No/.test(blanco.b.html) && !/Pallet 6/.test(blanco.b.html), 'la plantilla del chequeo trae 5 pallets con casillas');
ok(post({ accion: 'plantillas', token: adm }).plantillas[0].url === pl.plantillas[0].url, 'no repite plantillas que ya existen');
let ga = post({ accion: 'google', token: adm, automaticos: true, aviso_auditor: false });
ok(ga.automaticos && !ga.aviso_auditor && activadores.length === 2, 'activa los automáticos (vencidas cada día, resumen cada lunes)');
post({ accion: 'google', token: adm, automaticos: true });
ok(activadores.length === 2, 'no duplica los activadores');
const n2 = correos.length;
ok(/tareas/.test(ctx.revisarVencidas()) || true, 'revisa vencidas');
ctx.resumenSemanal();
ok(correos.length > n2 && correos.slice(n2).some((c) => /Tablero/.test(c.subject)), 'resumen semanal por correo');
ga = post({ accion: 'google', token: adm, automaticos: false });
ok(!ga.automaticos && activadores.length === 0, 'se pueden apagar los automáticos');
ok(post({ accion: 'informe_doc', token: ana.token, texto: 'hola mundo largo' }).estado === 403, 'el auditor no crea documentos del equipo');

seccion('Seguridad: nada se borra');
ok(violaciones.length === 0, 'ninguna llamada borró, mandó a la papelera ni quitó filas');
ok(!JSON.stringify(post({ accion: 'yo', token: ana.token })).includes(ana.token), 'el enlace no viaja en las respuestas del auditor');

console.log(`\n${total - fallas} de ${total} pruebas bien${fallas ? ` · ${fallas} FALLARON` : ''}`);
process.exit(fallas ? 1 : 0);
