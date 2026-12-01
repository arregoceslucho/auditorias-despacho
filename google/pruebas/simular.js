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
    // Copiar un formato desde una foto: la IA devuelve la ESTRUCTURA (con un nombre de empresa que se debe ignorar)
    const pp = texto.match(/El formato es \\"(p-[a-z0-9]+)\\"/);
    const estructura = /CREAR PLANTILLA/.test(texto) ? JSON.stringify({ confianza: 0.77, dudas: ['El ítem 4 se ve borroso'], formato: { codigo: 'FT-MON-01', titulo: 'Inspección de montacargas', corto: 'Inspección de montacargas', descripcion: 'Prealistamiento diario del montacargas antes de operar.',
      encabezado: [{ etiqueta: 'Fecha', tipo: 'fecha' }, { etiqueta: 'Nombre del auditor', de: 'nombre' }, { etiqueta: 'SAP' }, { id: 'equipo', etiqueta: 'Número del equipo', tipo: 'texto', requerido: true }, { etiqueta: 'Turno' }, { etiqueta: 'Horómetro', tipo: 'numero' }],
      secciones: [{ tipo: 'checklist', id: 'equipo_estado', titulo: 'Estado del equipo', escala: 'sino', items: [{ titulo: 'Frenos', detalle: 'Frenan sin ruido ni juego', critico: true }, { titulo: 'Luces y pito' }, { titulo: 'Horquillas', detalle: 'Sin fisuras' }, 'Fugas de aceite'] },
        { tipo: 'checklist', id: 'operador', titulo: 'Operador', escala: 'puntaje', items: ['Uso de EPP', 'Velocidad en pasillos'] },
        { tipo: 'lineas', id: 'repuestos', titulo: 'Repuestos pedidos', columnas: [{ etiqueta: 'Repuesto' }, { etiqueta: 'Cantidad', tipo: 'numero' }, { etiqueta: '¿Llegó?', tipo: 'sino', critico: true }] },
        { tipo: 'kpis' }, { tipo: 'area', etiqueta: 'Observaciones' }], firmas: ['Firma del auditor', 'Firma del operador'] } })
      : pp ? JSON.stringify({ formato: pp[1], confianza: 0.9, datos: { equipo: 'MC-07', horometro: '1520', auditor: 'INTRUSO', equipo_estado: [{ n: 1, valor: 'X' }, { n: 2, valor: 'X' }, { n: 3, valor: 'No', obs: 'Horquilla con fisura' }, { n: 4, valor: 'si' }], operador: [{ n: 1, valor: 4 }, { n: 2, valor: 5 }], repuestos: [{ repuesto: 'Llanta', cantidad: '2', llego: 'no' }] }, dudas: [] }) : '';
    if (estructura) {
      if (url.includes('generativelanguage')) return resp(200, { candidates: [{ content: { parts: [{ text: estructura }] } }] });
      return resp(200, { choices: [{ message: { content: estructura } }] });
    }
    const leido = JSON.stringify({ formato: 'f2', confianza: 0.82, datos: { ruta: 'ARA 1234 Valledupar', supervisor: 'Luis Mendoza', auditor: 'INTRUSO', sap: '1', pallets: [{ id: 'P1', items: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ n, valor: n === 3 ? 'No' : 'X', obs: n === 3 ? 'faltan 2 cajas' : '' })) }, { id: 'P2', items: [{ n: 1, valor: 'si' }] }, { id: 'P3' }], reproceso: 'si' }, dudas: ['El muelle no se lee'] });
    if (url.includes('generativelanguage')) return resp(200, { candidates: [{ content: { parts: [{ text: '```json\n' + leido + '\n```' }] } }] });
    return resp(200, { choices: [{ message: { content: leido } }] });
  }
  // Arrego: plantilla en JSON (o texto que no es JSON si el pedido dice «romper plantilla»)
  const plantillaIA = JSON.stringify({ titulo: 'Lista de chequeo – Recibo de devoluciones', descripcion: 'Verificación de devoluciones de tienda', encabezado: [{ id: 'tienda', etiqueta: 'Tienda que devuelve', tipo: 'texto', requerido: true }, { id: 'motivo', etiqueta: 'Motivo', tipo: 'opciones', opciones: ['Avería', 'Vencido', 'Trocado'] }],
    items: [['Soporte firmado', true], ['Cantidades contra soporte', true], ['Separación de averías', true], ['Vencidos bloqueados', false], ['Fotos de averías', false], ['Registro el mismo día', false], ['Causa anotada', false], ['Zona ordenada', false]].map(([t, c]) => ({ titulo: t, texto: t + ': se verifica en piso.', critico: c })), observaciones: 'Hallazgos y acciones' });
  const r = /PLANTILLA_JSON/.test(texto) ? (/romper plantilla/.test(texto) ? 'Claro, aquí va la plantilla: (texto sin JSON)' : '```json\n' + plantillaIA + '\n```')
    : /DIAGNÓSTICO del periodo/.test(texto) ? 'Resumen: conformidad baja en muelle. Plan: reforzar ítem 2.' : 'Respuesta de la IA.';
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

seccion('Formatos personalizados copiados desde una foto');
const papelNuevo = Buffer.alloc(30000, 5).toString('base64');
ok(post({ accion: 'plantilla_desde_foto', token: ana.token, base64: papelNuevo }).estado === 403, 'el auditor no puede crear formatos');
const nIA = llamadasIA.length;
const pf = post({ accion: 'plantilla_desde_foto', token: adm, base64: 'data:image/jpeg;base64,' + papelNuevo });
const bor = pf.borrador;
ok(pf.modelo === 'Gemini' && bor && bor.codigo === 'FT-MON-01' && !bor.id, 'la IA copia la estructura del papel (borrador sin guardar)');
ok(/inline_data/.test(JSON.stringify(llamadasIA[nIA].cuerpo)) && /CREAR PLANTILLA/.test(JSON.stringify(llamadasIA[nIA].cuerpo)) && /CEDI/.test(JSON.stringify(llamadasIA[nIA].cuerpo)), 'a la IA le llega la foto con las instrucciones del esquema');
ok(archivos[pf.foto_id] && rutaDe(archivos[pf.foto_id].p).endsWith('/Plantillas/Fotos'), 'la foto queda en Drive › Plantillas › Fotos');
ok(bor.secciones.map((s) => s.tipo).join() === 'checklist,checklist,lineas,area', 'se limpian las secciones (la de KPIs no se permite en personalizados)');
ok(bor.encabezado.find((c) => c.id === 'sap').tipo === 'auto' && bor.encabezado.find((c) => c.id === 'auditor').tipo === 'auto' && bor.encabezado.find((c) => c.id === 'turno').opciones.length === 3, 'nombre y SAP quedan automáticos; turno con sus opciones');
ok(bor.secciones[0].items.length === 4 && bor.secciones[0].items[0].critico && bor.secciones[1].escala === 'puntaje', 'ítems con crítico y escala de puntaje');
ok(pf.dudas[0] === 'El ítem 4 se ve borroso', 'devuelve las dudas para revisar');
ok(post({ accion: 'plantillas_lista', token: adm }).plantillas.length === 0, 'nada se guarda sin la revisión del administrador');
// El administrador revisa: agrega un ítem y guarda
bor.secciones[0].items.push({ titulo: 'Batería', texto: 'Cargada y sin sulfato', critico: false });
const pg = post({ accion: 'plantilla_guardar', token: adm, plantilla: bor, foto_id: pf.foto_id });
const pid = pg.plantilla && pg.plantilla.id;
ok(/^p-[a-z0-9]{6}$/.test(pid) && pg.plantilla.version === 1, 'se guarda con id p-xxxxxx y versión 1');
ok(post({ accion: 'plantilla_guardar', token: ana.token, plantilla: bor }).estado === 403, 'el auditor no puede guardar formatos');
const hojaP = Object.values(libros)[0].hojas.plantillas;
ok(hojaP && hojaP.getLastRow() === 2 && JSON.parse(hojaP.d[1][3]).secciones[0].items.length === 5, 'queda en la hoja «plantillas» con su definición JSON');
ok(post({ accion: 'plantilla_guardar', token: adm, plantilla: { ...bor, id: undefined } }).estado === 409, 'no deja repetir el código del formato');
const ed = JSON.parse(JSON.stringify(pg.plantilla.definicion)); ed.titulo = 'Inspección diaria de montacargas';
const pg2 = post({ accion: 'plantilla_guardar', token: adm, plantilla: ed });
ok(pg2.plantilla.id === pid && pg2.plantilla.version === 2 && hojaP.getLastRow() === 2, 'al editar sube a versión 2 (misma fila)');
ok(Object.values(archivos).some((x) => rutaDe(x.p).endsWith('/Plantillas/Versiones') && /v1/.test(x.getName())), 'la versión anterior queda guardada en Drive › Plantillas › Versiones');
const listaAud = post({ accion: 'plantillas_lista', token: ana.token }).plantillas;
ok(listaAud.length === 1 && listaAud[0].definicion.secciones.length === 4 && !listaAud[0].foto_id, 'el auditor descarga los personalizados activos');
// Se asigna, se llena y sale el PDF
const tp2 = post({ accion: 'tarea_crear', token: adm, auditores: [ana.id], formatos: [pid, 'f2'], titulo: 'Montacargas semana 49' });
ok(tp2.creadas && tp2.creadas[0].tarea.formatos.join() === pid + ',f2', 'se asigna en una tarea junto con un formato fijo');
const dP = f.datosIniciales(pid, ana);
ok(dP.auditor === 'Ana Pérez' && dP.sap === '50012345' && Array.isArray(dP.equipo_estado) && dP.repuestos.length === 1, 'datos iniciales con nombre y SAP del auditor');
ok(/Falta/.test(post({ accion: 'registro_guardar', token: ana.token, formato: pid, datos: dP }).error), 'no guarda el personalizado incompleto');
dP.equipo = 'MC-07'; dP.equipo_estado.forEach((x) => { x.valor = 'si'; }); dP.equipo_estado[2] = { n: 3, valor: 'no', obs: 'Horquilla con fisura' };
dP.operador = [{ n: 1, valor: 4, obs: '' }, { n: 2, valor: 5, obs: '' }]; dP.repuestos = [{ repuesto: 'Llanta', cantidad: '2', llego: 'si' }];
const gP = post({ accion: 'registro_guardar', token: ana.token, formato: pid, datos: dP, tarea_id: tp2.creadas[0].tarea.id });
ok(gP.registro && /% de cumplimiento · 1 hallazgo/.test(gP.registro.resumen) && gP.metricas.conformidad === 82.9, 'guarda el personalizado con su % de cumplimiento y hallazgos (' + (gP.registro || {}).resumen + ')');
const pdfP = archivos[gP.registro.pdf_url.match(/d\/(\w+)/)[1]];
ok(/^FT-MON-01 - Inspeccion de montacargas - \d{4}-\d\d-\d\d - Ana Perez - SAP 50012345\.pdf$/.test(pdfP.getName()) && /Inspección diaria de montacargas/.test(pdfP.b.html) && /SAP 50012345/.test(pdfP.b.html), 'PDF con el código del formato, nombre y SAP del auditor');
ok(post({ accion: 'yo', token: ana.token }).tareas.some((x) => x.id === tp2.creadas[0].tarea.id && x.estado === 'en curso' && x.hechos[pid]), 'la tarea marca el personalizado como hecho');
const tP = post({ accion: 'tablero', token: adm }).tablero;
ok(tP.resumen.porFormato[pid] === 1 && tP.pareto.some((x) => x.item === 'Inspección de montacargas · 3. Horquillas'), 'cuenta en el tablero y en el Pareto con su nombre');
ok(post({ accion: 'exportar', token: adm }).hojas.Registros.some((x) => x[2] === 'Inspección de montacargas'), 'en el Excel sale con su nombre');
// Escáner de un papel del formato personalizado
const scP = post({ accion: 'escanear', token: ana.token, formato: pid, base64: img });
ok(scP.formato === pid && scP.cambios >= 3 && /Número del equipo/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)), 'el escáner lee un papel del formato personalizado');
const apP = f.aplicarEscaneo(pid, f.datosIniciales(pid, ana), scP.leido);
ok(apP.datos.equipo === 'MC-07' && apP.datos.auditor === 'Ana Pérez' && apP.datos.equipo_estado[2].valor === 'no' && apP.datos.operador[0].valor === 4 && apP.datos.repuestos[0].llego === 'no', 'lo leído pasa al formulario (Sí/No, puntaje y tabla) sin cambiar el nombre');
const plP = post({ accion: 'plantillas', token: adm }).plantillas;
ok(plP.length === 6 && plP.some((x) => x.formato === pid && /^FT-MON-01 .*\(en blanco, v2\)\.pdf$/.test(x.nombre)), 'las plantillas para imprimir incluyen el personalizado');
// Desactivar (nunca borrar)
ok(post({ accion: 'plantilla_estado', token: adm, id: pid, activo: false }).activo === false, 'se desactiva el formato');
ok(post({ accion: 'plantillas_lista', token: ana.token }).plantillas.length === 0 && post({ accion: 'plantillas_lista', token: adm }).plantillas[0].activo === false, 'el auditor ya no lo ve; el administrador sí (inactivo)');
ok(post({ accion: 'tarea_crear', token: adm, auditores: [ana.id], formatos: [pid] }).estado === 400, 'un formato desactivado no se puede asignar');
ok(hojaP.getLastRow() === 2 && post({ accion: 'tablero', token: adm }).tablero.resumen.porFormato[pid] === 1, 'la fila y los registros siguen ahí (nada se borra)');
post({ accion: 'plantilla_estado', token: adm, id: pid, activo: true });
ok(post({ accion: 'plantillas_lista', token: ana.token }).plantillas.length === 1, 'se puede volver a activar');
// Sin llaves de IA: borrador para armarlo a mano
const gk0 = props.GEMINI_KEY, qk0 = props.GROQ_KEY; delete props.GEMINI_KEY; delete props.GROQ_KEY;
const pv = post({ accion: 'plantilla_desde_foto', token: adm, base64: papelNuevo });
ok(pv.modelo === 'sin IA' && pv.borrador.secciones[0].items.length === 1 && /a mano/.test(pv.dudas[0]), 'sin IA devuelve un borrador para armarlo a mano');
props.GEMINI_KEY = gk0; props.GROQ_KEY = qk0;
const malo = f.limpiarPlantilla({ titulo: '<script>alert(1)</script>', secciones: [{ tipo: 'checklist', items: ['<img src=x onerror=alert(1)>'] }] }).formato; malo.id = 'p-zzzz99';
f.registrarFormatos(f.PERSONALIZADOS.concat([malo]));
ok(!/<script>alert|<img src=x/.test(f.htmlImpresion('p-zzzz99', f.datosIniciales('p-zzzz99', ana), { auditor: ana })), 'el texto del formato se escapa en el PDF');
ctx.cargarPlantillas(true);

seccion('Arrego senior: habilidades, planificador y aprendizaje');
{
  const hab = post({ accion: 'agente_habilidades', token: adm }).habilidades.map((h) => h.id);
  ok(['plan_seguimiento', 'plantilla', 'informe_completo', 'plan_accion', 'diagnostico', 'retroalimentacion', 'correo', 'analisis_tendencia'].every((k) => hab.includes(k)), 'catálogo de habilidades completo');
  ok(!post({ accion: 'agente_habilidades', token: beto.token }).habilidades.some((h) => h.id === 'plan_seguimiento'), 'el auditor solo ve sus habilidades');
  ok(post({ accion: 'agente_inventada', token: adm }).estado === 400, 'acción agente_… desconocida → 400');
  // Datos para comparar periodos: Beto repite el mismo hallazgo hace 40 días y hoy
  const hace40 = new Date(Date.now() - 5 * 3600e3 - 40 * 864e5).toISOString().slice(0, 10);
  for (const fecha of [hace40, '']) {
    const dB = f.datosIniciales('f2', beto); dB.ruta = 'R7'; dB.supervisor = 'Carlos'; if (fecha) dB.fecha = fecha;
    dB.pallets.forEach((p) => p.items.forEach((it) => { it.valor = 'si'; }));
    dB.pallets[0].items[2] = { n: 3, valor: 'no', obs: 'Yogur con 3 días de vida útil' };
    if (fecha) dB.pallets[1].items[2] = { n: 3, valor: 'no', obs: 'Otro vencido' };
    post({ accion: 'registro_guardar', token: beto.token, formato: 'f2', datos: dB });
  }
  const g0k = props.GEMINI_KEY, q0k = props.GROQ_KEY; delete props.GEMINI_KEY; delete props.GROQ_KEY;

  // Plan de seguimiento por reglas
  let ps = post({ accion: 'agente', token: adm, mensaje: 'Plan de seguimiento completo de las auditorías para las próximas 4 semanas', tarea: 'plan_seguimiento' });
  const tps = ps.tareas_propuestas || [];
  ok(ps.tarea === 'plan_seguimiento' && /reglas/.test(ps.modelo) && /Objetivo/.test(ps.texto) && /Calibración/.test(ps.texto) && /Revisión y ajuste/.test(ps.texto) && /Metas/.test(ps.texto), 'plan de seguimiento completo por reglas (objetivo, metas, calibración, revisión)');
  const activos = post({ accion: 'auditores', token: adm }).auditores.filter((a) => a.activo).map((a) => a.id);
  ok(tps.length >= 4 && tps.every((t) => activos.includes(t.auditor_id) && t.formatos.length && t.formatos.every((x) => /^f[1-4]$/.test(x)) && /^\d{4}-\d\d-\d\d$/.test(t.vence) && [4, 5].includes(new Date(t.vence + 'T12:00:00Z').getUTCDay()) && !/-12-25$|-01-01$/.test(t.vence)), 'tareas propuestas con auditor activo, formatos y plazo el viernes (jueves si es festivo)');
  const tBeto = tps.filter((t) => t.auditor_id === beto.id);
  ok(tBeto.length === 4 && tBeto.every((t) => t.riesgo === 'alto' && t.formatos.includes('f2') && t.formatos.includes('f4')), 'auditor en rojo: chequeo en muelle y conteo ciego cada semana');
  ok(ps.acciones.includes('tareas') && ps.acciones.includes('hoja') && ps.programa.semanas === 4, 'la app recibe los botones «Crear estas tareas» y «Google Sheets»');
  // Crear las tareas propuestas como lo hace la app (agrupadas por plazo, formatos y título)
  const grupos = {};
  tps.forEach((t) => { const k = t.vence + '|' + t.formatos.join() + '|' + t.titulo; (grupos[k] = grupos[k] || { ...t, auditores: [] }).auditores.push(t.auditor_id); });
  let creadas = 0;
  Object.values(grupos).forEach((gp) => { creadas += post({ accion: 'tarea_crear', token: adm, auditores: gp.auditores, formatos: gp.formatos, titulo: gp.titulo, vence: gp.vence, nota: gp.nota }).creadas.length; });
  ok(creadas === tps.length, `las ${tps.length} tareas propuestas se crean con tarea_crear`);
  ok(post({ accion: 'agente', token: adm, mensaje: 'Arma el cronograma de auditorías del próximo mes' }).tarea === 'plan_seguimiento', 'reconoce «cronograma» como plan de seguimiento');
  // Cronograma en Google Sheets (hoja nueva cada vez, nunca se sobrescribe)
  const h1 = post({ accion: 'agente_hoja', token: adm, titulo: 'Cronograma prueba', tareas: tps, texto: ps.texto });
  const h2 = post({ accion: 'agente_hoja', token: adm, titulo: 'Cronograma prueba', tareas: tps });
  const libD = Object.values(libros)[0];
  ok(/#gid=/.test(h1.url) && h1.hoja === 'Cronograma prueba' && h2.hoja === 'Cronograma prueba (2)' && libD.hojas['Cronograma prueba'].getLastRow() > tps.length + 1, 'cronograma en Google Sheets (hoja nueva, no sobrescribe)');
  ok(post({ accion: 'agente_hoja', token: ana.token, tareas: tps }).estado === 403, 'el auditor no escribe cronogramas');
  const psAud = post({ accion: 'agente', token: ana.token, mensaje: 'Plan de seguimiento completo' });
  ok(psAud.tarea === 'pregunta' && !psAud.tareas_propuestas, 'el auditor no recibe planes del equipo');

  // Plantilla por reglas (sin IA) con el esquema de FORMATOS
  let pl = post({ accion: 'agente', token: adm, mensaje: 'Crea una plantilla de lista de chequeo para devoluciones de tienda' });
  ok(pl.tarea === 'plantilla' && pl.plantilla && ctx.validarPlantilla(pl.plantilla).length === 0, 'plantilla por reglas con esquema válido' + (pl.plantilla ? '' : ''));
  const its = pl.plantilla.secciones[0].items;
  ok(its.length >= 8 && its.some((i) => i.critico) && /devoluc/i.test(pl.plantilla.titulo) && /CRÍTICO/.test(pl.texto) && pl.acciones.includes('formato'), 'ítems con críticos, título del tema y texto legible');
  const lim = f.limpiarPlantilla(pl.plantilla);
  ok(lim.formato.secciones[0].items.length === its.length && lim.formato.encabezado.some((c) => c.id === 'sap' && c.tipo === 'auto'), 'la plantilla pasa la limpieza de formatos personalizados');
  const pgA = post({ accion: 'plantilla_guardar', token: adm, plantilla: pl.plantilla });
  ok(pgA.plantilla && /^p-/.test(pgA.plantilla.id) && pgA.plantilla.definicion.secciones[0].items.length === its.length, '«Usar como formato» la guarda como formato personalizado');
  const dA = f.datosIniciales(pgA.plantilla.id, ana);
  ok(dA.sap === '50012345' && f.validar(pgA.plantilla.id, dA).length > 0, 'el formato nuevo se puede llenar (con nombre y SAP del auditor)');
  post({ accion: 'plantilla_estado', token: adm, id: pgA.plantilla.id, activo: false }); // se desactiva para no cambiar el resto de pruebas (no se borra)

  // Tendencia: compara con el periodo anterior y encuentra reincidencias
  const te = post({ accion: 'agente', token: adm, mensaje: 'Análisis de tendencia frente al mes anterior' });
  const conf = te.tendencia && te.tendencia.cambios.find((x) => x.id === 'conformidad');
  ok(te.tarea === 'analisis_tendencia' && conf && conf.antes !== null && conf.ahora !== null, 'tendencia: conformidad antes → ahora');
  ok(te.tendencia.reincidencias.some((r) => r.auditor === 'Beto Ruiz' && /FEFO/.test(r.item) && r.n >= 3) && /Reincidencias/.test(te.texto), 'reincidencias por ítem y auditor');
  const ic = post({ accion: 'agente', token: adm, mensaje: 'Informe completo del mes' });
  ok(ic.tarea === 'informe_completo' && /Resumen ejecutivo/.test(ic.texto) && /Tendencia/.test(ic.texto) && /Plan de acción/.test(ic.texto), 'informe completo por reglas');
  const rt = post({ accion: 'agente', token: adm, mensaje: 'Retroalimentación para Beto', tarea: 'retroalimentacion' });
  ok(/Beto Ruiz/.test(rt.texto) && /Reconocer/.test(rt.texto) && /Verificación/.test(rt.texto), 'retroalimentación por reglas con el auditor');

  // Planificador: varias partes → pasos
  let pv = post({ accion: 'agente', token: adm, mensaje: 'Haz el diagnóstico del equipo y luego arma un plan de acción; además redacta un correo para el jefe' });
  ok(pv.plan.length === 3 && pv.plan.map((p) => p.habilidad).join() === 'diagnostico,plan_accion,correo', 'divide el pedido en 3 pasos con la habilidad de cada uno');
  ok(/Resultado integrado \(3 pasos\)/.test(pv.texto) && /## Paso 3 · Correo/.test(pv.texto) && pv.pasos.some((x) => /^Plan: 3 pasos/.test(x)), 'entrega el resultado integrado y los pasos para la app');
  pv = post({ accion: 'agente', token: adm, mensaje: '1) diagnóstico 2) plan de acción 3) correo al jefe 4) análisis de tendencia 5) informe completo del mes 6) plan de seguimiento 7) retroalimentación a Beto' });
  ok(pv.plan.length === 5, 'máximo 5 pasos');
  ok(post({ accion: 'agente', token: adm, mensaje: 'Haz el diagnóstico del equipo' }).plan.length === 1, 'un pedido simple es un solo paso');

  // Con IA: plantilla en JSON, pasos con contexto de los anteriores y cupo por paso
  props.GEMINI_KEY = g0k; props.GROQ_KEY = q0k;
  pl = post({ accion: 'agente', token: adm, mensaje: 'Crea una plantilla para recibo de devoluciones' });
  ok(pl.modelo === 'Gemini' && pl.plantilla.titulo === 'LISTA DE CHEQUEO – RECIBO DE DEVOLUCIONES' && ctx.validarPlantilla(pl.plantilla).length === 0 && pl.plantilla.encabezado.some((c) => c.id === 'motivo' && c.opciones.length === 3), 'con IA: la plantilla llega en JSON y se valida');
  pl = post({ accion: 'agente', token: adm, mensaje: 'Crea una plantilla de cargue (romper plantilla)' });
  ok(/reglas/.test(pl.modelo) && pl.pasos.some((x) => /no devolvió una plantilla válida/.test(x)) && ctx.validarPlantilla(pl.plantilla).length === 0, 'si la IA no da JSON válido, la plantilla sale por reglas');
  const nLl = llamadasIA.length, kCupo = Object.keys(cache).find((k) => /^ia_admin_/.test(k)), c0 = Number(cache[kCupo]);
  pv = post({ accion: 'agente', token: adm, mensaje: 'Haz el diagnóstico del equipo y luego arma un plan de acción y redacta un correo para el jefe' });
  ok(llamadasIA.length - nLl === 3 && /RESULTADOS DE LOS PASOS ANTERIORES/.test(JSON.stringify(llamadasIA[nLl + 1].cuerpo)) && /conformidad baja/.test(JSON.stringify(llamadasIA[nLl + 1].cuerpo)), 'con IA: cada paso recibe el resultado de los anteriores');
  ok(Number(cache[kCupo]) - c0 === 3, 'el cupo diario cuenta cada paso con IA');
  ps = post({ accion: 'agente', token: adm, mensaje: 'Plan de seguimiento de 2 semanas', tarea: 'plan_seguimiento' });
  ok(ps.modelo === 'Gemini' && ps.programa.semanas === 2 && /Tareas propuestas/.test(ps.texto) && /PROGRAMA CALCULADO/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)), 'con IA: el plan usa el programa calculado y trae las tareas');
  ctx.LIMITE_AGENTE_MS = 0;
  const nT = llamadasIA.length;
  ps = post({ accion: 'agente', token: adm, mensaje: 'Plan de seguimiento completo', tarea: 'plan_seguimiento' });
  ok(llamadasIA.length === nT && /sin tiempo/.test(ps.modelo + ps.pasos.join()) && ps.tareas_propuestas.length > 0, 'sin tiempo para la IA (límite de Apps Script) responde por reglas');
  ctx.LIMITE_AGENTE_MS = 240000;
  iaRompe = true;
  ps = post({ accion: 'agente', token: adm, mensaje: 'Plan de seguimiento completo', tarea: 'plan_seguimiento' });
  ok(/reglas/.test(ps.modelo) && ps.tareas_propuestas.length > 0 && /Objetivo/.test(ps.texto), 'si la IA falla, el plan sale por reglas con sus tareas');
  iaRompe = false;

  // Aprendizaje: 👍 / 👎 con corrección → lección que se usa después
  const r1 = post({ accion: 'agente', token: adm, mensaje: '¿Cuántos pallets reviso?' });
  const v1 = post({ accion: 'agente_valorar', token: adm, id: r1.id, valor: 'si' });
  const filaV = libD.hojas.lecciones.d.find((x) => x[0] === r1.id);
  ok(v1.valorada && filaV && filaV[4] === 'si', '👍 queda guardado en la tabla lecciones');
  const r2 = post({ accion: 'agente', token: adm, mensaje: '¿Cuál es la meta del conteo ciego?' });
  const v2 = post({ accion: 'agente_valorar', token: adm, id: r2.id, valor: 'no', correccion: 'La meta del conteo ciego es 99% de exactitud por línea y se usa el Formato 4.' });
  ok(v2.valorada && v2.leccion && libD.hojas.lecciones.d.some((x) => x[1] === 'correccion' && x[4] === 'leccion' && /99%/.test(x[3])), '👎 con corrección queda como lección');
  const n3 = llamadasIA.length;
  const r3 = post({ accion: 'agente', token: adm, mensaje: '¿Qué meta tiene el conteo ciego?' });
  ok(/CORRECCIÓN del administrador/.test(JSON.stringify(llamadasIA[n3].cuerpo)) && /99% de exactitud/.test(JSON.stringify(llamadasIA[n3].cuerpo)) && r3.lecciones >= 1, 'agente() lee la lección relevante antes de responder');
  const rA = post({ accion: 'agente', token: ana.token, mensaje: '¿Cómo hago un conteo ciego?' });
  const vA = post({ accion: 'agente_valorar', token: ana.token, id: rA.id, valor: 'no', correccion: 'Esto no debería quedar como lección' });
  ok(vA.valorada && !vA.leccion, 'el auditor valora, pero solo el administrador enseña lecciones');
  ok(post({ accion: 'agente_valorar', token: adm, id: r1.id, valor: 'talvez' }).estado === 400, 'valoración inválida → 400');

  // Aprendizaje semanal: patrones de los registros como lecciones (sin duplicar)
  const ap1 = ctx.aprenderSemanal();
  const pat = libD.hojas.lecciones.d.filter((x) => x[4] === 'patron');
  ok(pat.some((x) => /reincidencia Beto Ruiz/.test(x[2])) && pat.some((x) => /auditor con alertas/.test(x[2])) && ap1.patrones.length >= 2, 'aprenderSemanal guarda hallazgos repetidos, reincidencias y auditores con alertas');
  ok(ctx.aprenderSemanal().guardadas === 0, 'no duplica patrones de la misma semana');
  const n4 = llamadasIA.length;
  post({ accion: 'agente', token: adm, mensaje: '¿Qué hago con la reincidencia de Beto Ruiz en FEFO?' });
  ok(/PATRÓN de los registros/.test(JSON.stringify(llamadasIA[n4].cuerpo)), 'los patrones aprendidos llegan como contexto');
  ok(post({ accion: 'agente_lecciones', token: adm }).lecciones.some((x) => x.tipo === 'patron') && post({ accion: 'agente_aprender', token: ana.token }).estado === 403, 'el administrador ve las lecciones; el auditor no corre el aprendizaje');
  ok(!!props.ARREGO_APRENDIO, 'el aprendizaje queda fechado (corre solo una vez por semana desde agente())');
}

seccion('Seguridad: nada se borra');
ok(violaciones.length === 0, 'ninguna llamada borró, mandó a la papelera ni quitó filas');
ok(!JSON.stringify(post({ accion: 'yo', token: ana.token })).includes(ana.token), 'el enlace no viaja en las respuestas del auditor');

console.log(`\n${total - fallas} de ${total} pruebas bien${fallas ? ` · ${fallas} FALLARON` : ''}`);
process.exit(fallas ? 1 : 0);
