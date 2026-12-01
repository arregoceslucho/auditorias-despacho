// Pruebas de la NUBE para Informes, Reuniones, Cruce de reclamaciones y Correos de Arrego (sin internet).
// Uso: node google/pruebas/simular-informes.js
process.env.SOLO_ENTORNO = '1';
const path = require('path');
const { ctx, props, post, raiz, llamadasIA } = require('./simular.js');

let fallas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
const seccion = (t) => console.log('\n' + t);
const hoy = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
const dia = (n) => new Date(Date.parse(hoy + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// ---------------------------------------------------------------- Google de mentira que falta en simular.js
// Encadenable: cualquier método devuelve el mismo objeto (estilos de Docs, opciones de gráficos…)
const cadena = (base = {}) => { const p = new Proxy(base, { get: (o, k) => (k in o ? o[k] : () => p) }); return p; };
const documentos = {}; let sigDoc = 1;
const rutaDe = (c) => (c && c.p ? rutaDe(c.p) + '/' + c.n : '');
ctx.DocumentApp = {
  ParagraphHeading: { TITLE: 'T', HEADING1: 'H1', HEADING2: 'H2', HEADING3: 'H3' }, GlyphType: { BULLET: 'b', NUMBER: 'n' },
  create: (t) => {
    const items = [];
    const arch = raiz.createFile(t, '', 'doc');
    const par = (x, tipo) => { const o = cadena({ x, tipo, getText: () => x, removeFromParent: () => { items.splice(items.indexOf(o), 1); }, setHeading: (h) => { o.h = h; return o; } }); items.push(o); return o; };
    const body = { appendParagraph: (x) => par(x, 'p'), appendListItem: (x) => par(x, 'li'), appendPageBreak: () => par('', 'salto'), getParagraphs: () => items.filter((i) => i.tipo === 'p'),
      appendTable: (filas) => { const tb = cadena({ tipo: 'tabla', filas, getRow: (i) => cadena({ getNumCells: () => filas[i].length, getCell: () => cadena({}) }) }); items.push(tb); return tb; } };
    par('', 'p');
    const d = { t, items, getId: () => arch.getId(), getUrl: () => 'https://docs.google.com/document/d/' + arch.getId(), getBody: () => body, saveAndClose() {} };
    documentos[arch.getId()] = d; sigDoc++; return d;
  },
  openById: (id) => { if (!documentos[id]) throw new Error('doc no existe'); return documentos[id]; },
};
const eventos = {}; const calendarios = {};
ctx.CalendarApp = { Color: { BLUE: 'azul' }, getCalendarById: (id) => calendarios[id] || null, getCalendarsByName: (n) => Object.values(calendarios).filter((c) => c.n === n),
  createCalendar: (n) => { const id = 'CALX' + Object.keys(calendarios).length; const nuevo = (t, op, extra) => { const eid = 'EVX' + Object.keys(eventos).length; return (eventos[eid] = { t, op, ...extra, invitados: [], getId: () => eid, getTitle() { return this.t; }, setTitle(x) { this.t = x; }, setTime(a, b) { this.ini = a; this.fin = b; }, setDescription(x) { this.op.description = x; }, setLocation(x) { this.op.location = x; }, addGuest(c) { this.invitados.push(c); }, addPopupReminder(m) { this.recordar = m; } }); };
    return (calendarios[id] = { n, getId: () => id, createAllDayEvent: (t, d, op) => nuevo(t, op, { dia: d }), createEvent: (t, ini, fin, op) => nuevo(t, op, { ini, fin }), getEventById: (e) => eventos[e] || null }); } };
const crearLibro = ctx.SpreadsheetApp.create;
const librosNuevos = [];
ctx.SpreadsheetApp.create = (n) => { const l = crearLibro(n); l.getSheets = () => Object.values(l.hojas); librosNuevos.push(l); return l; };
const correos = [];
const enviarOriginal = ctx.MailApp.sendEmail;
ctx.MailApp.sendEmail = (o) => { correos.push(o); return enviarOriginal(o); };
ctx.ScriptApp.getOAuthToken = () => 'token-de-prueba';
ctx.Utilities.base64DecodeWebSafe = (s) => Array.from(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64'), (b) => (b > 127 ? b - 256 : b));
// Gmail (API REST de solo lectura) y respuestas de la IA para extraer reclamaciones y proponer reuniones
const b64web = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const GMAIL = { m1: { asunto: 'Reclamo tienda Ara 1234', de: 'tienda1234@ejemplo.com', texto: 'Buenas tardes. Tienda 1234 Valledupar, ruta R12.\nCódigo 7701111 Yogur fresa 6 und vencido\nGracias' } };
const fetchOriginal = ctx.UrlFetchApp.fetch;
let iaJson = true;
const pedidosGmail = [];
ctx.UrlFetchApp = { fetch: (url, op = {}) => {
  const resp = (c, o) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(o) });
  if (/gmail\.googleapis\.com/.test(url)) {
    pedidosGmail.push({ url, auth: (op.headers || {}).Authorization });
    if (/messages\?/.test(url)) return resp(200, { messages: [{ id: 'm1' }] });
    const id = (url.match(/messages\/(\w+)/) || [])[1], m = GMAIL[id];
    if (!m) return resp(404, {});
    if (/format=raw/.test(url)) return resp(200, { id, raw: b64web(`Subject: ${m.asunto}\r\nFrom: ${m.de}\r\n\r\n${m.texto}`) });
    return resp(200, { id, internalDate: String(Date.parse(hoy + 'T15:00:00Z')), payload: { mimeType: 'multipart/alternative', headers: [{ name: 'Subject', value: m.asunto }, { name: 'From', value: m.de }],
      parts: [{ mimeType: 'text/plain', body: { data: b64web(m.texto) } }, { mimeType: 'application/pdf', filename: 'soporte.pdf', body: {} }] } });
  }
  const txt = String(op.payload || '');
  if (iaJson && /EXTRAER_RECLAMACIONES/.test(txt)) {
    llamadasIA.push({ url, cuerpo: JSON.parse(txt) });
    const j = JSON.stringify({ reclamaciones: [{ fecha: hoy, tienda: 'Ara 55 Bosconia', ruta: 'R30', sap: '7702222', articulo: 'Arroz 500 g', cantidad: 3, tipo: 'Avería / aplastado', pallet: 'LPN777', observacion: 'Cajas aplastadas' }] });
    return /generativelanguage/.test(url) ? resp(200, { candidates: [{ content: { parts: [{ text: j }] } }] }) : resp(200, { choices: [{ message: { content: j } }] });
  }
  if (iaJson && /REUNIÓN DE SEGUIMIENTO/.test(txt)) {
    llamadasIA.push({ url, cuerpo: JSON.parse(txt) });
    const j = JSON.stringify({ objetivos: ['Bajar los vencidos en tienda'], metas: [{ meta: 'Conformidad ≥ 95 %', indicador: 'Conformidad en muelle', valor: '95%' }], mejoras: ['Revisar FEFO antes de liberar'], agenda: ['Indicadores (10 min)'] });
    return resp(200, { candidates: [{ content: { parts: [{ text: '```json\n' + j + '\n```' }] } }] });
  }
  return fetchOriginal(url, op);
} };

// ---------------------------------------------------------------- datos de prueba
ctx.inicializar();
const adm = post({ accion: 'entrar_admin', clave: props.ADMIN_CLAVE }).token;
const f = ctx.__formatos;
const ana = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Ana Pérez', sap: '50012345', nave: 'Secos', correo: 'ana@ejemplo.com' } }).auditor;
const beto = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Beto Ruiz', sap: '50099999', nave: 'Fríos' } }).auditor;
const guardarF2 = (a, fecha, ruta, mal) => {
  const d = f.datosIniciales('f2', a); d.ruta = ruta; d.supervisor = 'Carlos'; d.fecha = fecha;
  d.pallets.forEach((p) => p.items.forEach((it) => { it.valor = 'si'; }));
  if (mal) d.pallets[0].items[2] = { n: 3, valor: 'no', obs: 'Yogur con 3 días de vida útil' };
  return post({ accion: 'registro_guardar', token: adm, auditor_id: a.id, formato: 'f2', datos: d });
};
const r1 = guardarF2(ana, hoy, 'R12 - Ara 1234 Valledupar', true);
guardarF2(beto, dia(-1), 'R40 - Ara 88 Codazzi', false);
const d4 = f.datosIniciales('f4', beto); d4.fecha = dia(-1); d4.pallet = 'LPN777'; d4.tienda = 'Ara 55 Bosconia'; d4.liberado = 'Sí'; d4.lineas = [{ sku: '7702222', contado: 5, sistema: 5 }];
const r4 = post({ accion: 'registro_guardar', token: adm, auditor_id: beto.id, formato: 'f4', datos: d4 });
const d5 = f.datosIniciales('f5', beto); d5.tienda = 'Ara 77'; d5.tipo = 'Vencido / próximo a vencer'; d5.accion = 'Revisar FEFO'; d5.critico = 'Sí'; d5.fecha = hoy;
post({ accion: 'registro_guardar', token: adm, auditor_id: beto.id, formato: 'f5', datos: d5 });
guardarF2(ana, (Number(hoy.slice(0, 4)) - 1) + '-03-10', 'R12 - Ara 1234 Valledupar', true); // un registro del año anterior
post({ accion: 'tarea_crear', token: adm, auditores: [ana.id], formatos: ['f2'], titulo: 'Semana actual', vence: dia(2) });
ok(r1.registro && r4.registro, 'datos de prueba listos (formatos de Ana y Beto)');

// ---------------------------------------------------------------- INFORMES
seccion('Informes profesionales');
const semana = ctx.semanaDe(hoy);
ok(/^\d{4}-W\d\d$/.test(semana) && ctx.semanaISO(semana).desde <= hoy && ctx.semanaISO(semana).hasta >= hoy && ctx.semanaISO('2026-W01').desde === '2025-12-29' && ctx.semanaISO('2026-W53').desde === '2026-12-28', 'semanas ISO (la 1 de 2026 empieza el 29-dic-2025)');
let g = post({ accion: 'informe_generar', token: adm, tipo: 'semanal', semana, cedi: 'CEDI Norte', elaborado_por: 'Luis' });
const inf = g.informe;
ok(inf && inf.tipo === 'semanal' && inf.resumen.registros >= 3 && /^I\d{6}-/.test(inf.id), 'informe semanal con los datos de la semana y su id de historial');
ok(/class="portada"/.test(g.html) && /CEDI Norte/.test(g.html) && /Elaborado por/.test(g.html) && /Fecha del informe/.test(g.html), 'portada con CEDI, periodo, fecha y elaborado por');
ok(['Resumen ejecutivo', 'Indicadores contra meta', 'Comparación con el periodo anterior', 'Gráficos', 'Pareto de hallazgos', 'Hallazgos críticos', 'Reclamos de tienda', 'Tareas', 'Plan de acción', 'Conclusiones'].every((s) => g.html.includes(s)), 'todas las secciones del informe');
ok((g.html.match(/<svg/g) || []).length >= 3 && /<title>/.test(g.html) && /Meta 95%/.test(g.html), 'gráficos SVG con meta y detalle al pasar el dedo');
const conf = inf.indicadores.find((x) => x.id === 'conformidad');
ok(conf && conf.meta === 95 && ['verde', 'amarillo', 'rojo'].includes(conf.semaforo) && /En meta|Fuera de meta|Cerca/.test(g.html), 'indicadores con meta y semáforo');
ok(inf.resumen_modelo === 'reglas' && /formatos/.test(inf.resumen_ejecutivo) && /Decisión que se pide/.test(inf.resumen_ejecutivo), 'resumen ejecutivo por reglas sin llaves de IA');
ok(inf.criticos.length >= 1 && inf.pareto.length >= 1 && inf.conclusiones.length >= 2 && inf.acciones.length >= 1, 'hallazgos críticos, Pareto, acciones y conclusiones');
ok(Object.keys(g.hojas).includes('Indicadores') && Object.keys(g.hojas).includes('Pareto') && Object.keys(g.hojas).includes('Datos de gráficos') && g.hojas.Portada[0][1] === inf.titulo, 'hojas para el Excel de la app');
ok(post({ accion: 'informe_generar', token: adm, tipo: 'semanal', semana: '2026-49' }).estado === 400, 'semana inválida → 400');
ok(post({ accion: 'informe_generar', token: ana.token ? ana.token : 'x'.repeat(30), tipo: 'semanal' }).estado >= 401, 'el auditor no genera informes');
props.GEMINI_KEY = 'AQ.prueba';
const gi = post({ accion: 'informe_generar', token: adm, tipo: 'semanal', semana, ia: true });
ok(gi.informe.resumen_modelo === 'Gemini' && /RESUMEN EJECUTIVO/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)) && /Conformidad en muelle/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)), 'con IA: Arrego redacta el resumen ejecutivo con los datos');
delete props.GEMINI_KEY;
const ga = post({ accion: 'informe_generar', token: adm, tipo: 'auditor', auditor_id: ana.id, desde: dia(-30), hasta: hoy });
ok(ga.informe.auditor.nombre === 'Ana Pérez' && /Formatos del auditor/.test(ga.html) && ga.informe.tablas.find((t) => t.id === 'registros').filas.length >= 1 && /Ana Pérez/.test(ga.html), 'informe por auditor con sus formatos');
ok(post({ accion: 'informe_generar', token: adm, tipo: 'auditor' }).estado === 400, 'informe por auditor sin auditor → 400');
const gy = post({ accion: 'informe_generar', token: adm, tipo: 'anual', anio: Number(hoy.slice(0, 4)) });
const mesAnt = gy.informe.mensual[2].anterior;
ok(gy.informe.mensual.length === 12 && mesAnt.registros === 1 && gy.informe.series.some((s) => s.id === 'conf_mes' && s.series.length === 2) && /Resultados por mes/.test(gy.html) && gy.informe.tendencias.length >= 1, 'histórico anual por mes, contra el año anterior y con tendencias');
// PDF con las imágenes PNG que manda la app
const png = 'data:image/png;base64,' + Buffer.from('png de prueba').toString('base64');
const pdf = post({ accion: 'informe_pdf', token: adm, tipo: 'semanal', semana, informe_id: inf.id, imagenes: [png, png, 'malo'] });
const arch = ctx.DriveApp.getFileById(pdf.pdf_id);
ok(arch.getBlob().getContentType() === 'application/pdf' && rutaDe(arch.p).endsWith('/Informes') && (arch.getBlob().html.match(/<img src="data:image\/png/g) || []).length === 2 && /<svg/.test(arch.getBlob().html), 'PDF en Drive › Informes con los gráficos en PNG (y SVG si falta la imagen)');
const docR = post({ accion: 'informe_docs', token: adm, tipo: 'semanal', semana, informe_id: inf.id });
const doc = documentos[docR.url.split('/d/')[1]];
ok(doc && doc.items.filter((i) => i.tipo === 'tabla').length >= 6 && doc.items.some((i) => i.tipo === 'salto') && doc.items.some((i) => i.h === 'H1' && /Indicadores/.test(i.x)) && rutaDe(ctx.DriveApp.getFileById(docR.url.split('/d/')[1]).p).endsWith('/Informes'), 'Google Docs con portada, títulos y tablas reales');
const hoja = post({ accion: 'informe_hoja', token: adm, tipo: 'semanal', semana, informe_id: inf.id });
const lib = librosNuevos[librosNuevos.length - 1];
ok(hoja.graficos === inf.series.length && lib.hojas['Gráficos'].graficos.length === inf.series.length && lib.hojas.Indicadores && lib.hojas.Indicadores.reglas, 'Google Sheets con gráficos nativos y semáforo con color');
const nC = correos.length;
const ic = post({ accion: 'informe_correo', token: adm, tipo: 'semanal', semana, informe_id: inf.id, para: 'jefe@ejemplo.com; otro@ejemplo.com', resumen: 'Resumen revisado por el administrador: todo en orden.' });
ok(ic.ok && correos.length === nC + 1 && correos[nC].attachments.length === 1 && /Resumen revisado/.test(correos[nC].htmlBody) && correos[nC].to === 'jefe@ejemplo.com, otro@ejemplo.com', 'envío por Gmail con el PDF adjunto y el resumen editado');
ok(post({ accion: 'informe_correo', token: adm, tipo: 'semanal', semana, para: 'no-es-correo' }).estado === 400, 'valida el correo de destino');
const hist = post({ accion: 'informes_historial', token: adm }).informes;
const fila = hist.find((x) => x.id === inf.id);
ok(fila && fila.pdf_url && fila.doc_url && fila.hoja_url && /jefe@/.test(fila.enviado_a) && hist.length >= 4, 'historial de informes con PDF, Docs, Sheets y a quién se envió');

// ---------------------------------------------------------------- REUNIONES
seccion('Reuniones de seguimiento');
iaJson = true;
let pr = post({ accion: 'reunion_proponer', token: adm });
ok(pr.modelo === 'reglas' && pr.objetivos.length >= 2 && pr.metas.some((m) => m.indicador && m.valor) && pr.mejoras.length >= 1 && pr.agenda.length >= 5, 'Arrego propone objetivos, metas con indicador y valor, mejoras y agenda (por reglas)');
props.GEMINI_KEY = 'AQ.prueba';
pr = post({ accion: 'reunion_proponer', token: adm, tema: 'vencidos' });
ok(pr.modelo === 'Gemini' && pr.objetivos[0] === 'Bajar los vencidos en tienda' && pr.metas[0].valor === '95%', 'con IA: propuesta en JSON');
delete props.GEMINI_KEY;
const manana = dia(1);
ok(post({ accion: 'reunion_guardar', token: adm, reunion: { titulo: 'Seguimiento', fecha: manana } }).estado === 400, 'sin hora → 400');
ok(post({ accion: 'reunion_guardar', token: adm, reunion: { titulo: 'Seguimiento', fecha: manana, hora: '09:00', otros: 'malo@' } }).estado === 400, 'correo de otro participante inválido → 400');
let rg = post({ accion: 'reunion_guardar', token: adm, reunion: { titulo: 'Seguimiento semanal', fecha: manana, hora: '09:30', duracion: 45, lugar: 'Sala de muelles', auditores: [ana.id, beto.id], otros: 'jefe@ejemplo.com', invitar: true,
  objetivos: pr.objetivos, metas: pr.metas, mejoras: ['Revisar FEFO antes de liberar'], agenda: pr.agenda } });
const reu = rg.reunion, ev = eventos[reu.evento_id];
ok(reu.id && reu.estado === 'programada' && reu.participantes.length === 3 && reu.participantes.find((p) => p.nombre === 'Ana Pérez').correo === 'ana@ejemplo.com', 'reunión con auditores (con su correo) y otros correos');
ok(ev && ev.t === 'Reunión: Seguimiento semanal' && ev.op.guests === 'ana@ejemplo.com,jefe@ejemplo.com' && ev.op.sendInvites && (ev.fin - ev.ini) === 45 * 60000 && ev.ini.toISOString() === new Date(manana + 'T14:30:00Z').toISOString(), 'evento en Google Calendar con invitados, hora de Bogotá y duración');
ok(Object.values(calendarios)[0].n === 'Auditorías de despacho', 'en el calendario «Auditorías de despacho»');
const acta = documentos[reu.acta_url.split('/d/')[1]];
ok(acta && /^Acta – Seguimiento semanal/.test(acta.t) && acta.items.some((i) => i.tipo === 'tabla' && i.filas[0].join() === 'Qué,Responsable,Fecha,Estado') && acta.items.some((i) => /Mejoras propuestas/.test(i.x)) && rutaDe(ctx.DriveApp.getFileById(reu.acta_url.split('/d/')[1]).p).endsWith('/Reuniones/Actas'), 'acta en Google Docs (plantilla con compromisos: qué, responsable, fecha)');
ok(/Reunión de seguimiento/.test(reu.correo.asunto) && reu.correo.para.includes('jefe@ejemplo.com') && /Objetivos/.test(reu.correo.texto), 'la convocatoria sale como correo');
rg = post({ accion: 'reunion_guardar', token: adm, reunion: { id: reu.id, titulo: 'Seguimiento semanal', fecha: manana, hora: '10:00', duracion: 60, auditores: [ana.id, beto.id], otros: 'jefe@ejemplo.com', invitar: true } });
ok(rg.reunion.evento_id === reu.evento_id && eventos[reu.evento_id].ini.toISOString() === new Date(manana + 'T15:00:00Z').toISOString() && rg.reunion.acta_url === reu.acta_url && Object.values(eventos).filter((e) => /Reunión: Seguimiento semanal/.test(e.t)).length === 1, 'al editar se mueve el mismo evento (no se duplica) y se conserva el acta');
const rr = post({ accion: 'reunion_resultado', token: adm, id: reu.id, asistencia: rg.reunion.participantes.map((p, i) => ({ ...p, asistio: i !== 1 })), acuerdos: ['Revisar FEFO en cada pallet'],
  compromisos: [{ que: 'Chequeo de FEFO a los pallets de fríos', auditor_id: beto.id, fecha: dia(7) }, { que: 'Enviar el informe al jefe', responsable: 'Administrador', fecha: dia(3) }, { que: '' }] });
ok(rr.reunion.estado === 'realizada' && rr.reunion.compromisos.length === 2 && rr.reunion.compromisos[0].responsable === 'Beto Ruiz' && rr.reunion.asistencia.filter((a) => a.asistio).length === 2, 'después: asistencia, acuerdos y compromisos (qué, responsable, fecha)');
ok(acta.items.some((i) => /RESULTADO DE LA REUNIÓN/.test(i.x)) && acta.items.filter((i) => i.tipo === 'tabla' && i.filas[0][0] === 'Qué').length === 2 && /^✔ /.test(eventos[reu.evento_id].t), 'el resultado se agrega al acta y el evento queda con ✔');
ok(/^Acta/.test(rr.reunion.correo.asunto) && /Compromisos/.test(rr.reunion.correo.texto) && /<table/.test(rr.reunion.correo.html), 'el acta sale como correo (con tabla de compromisos)');
const comp = rr.reunion.compromisos[0];
const tc = post({ accion: 'tarea_crear', token: adm, auditores: [comp.auditor_id], formatos: ['f2'], titulo: comp.que, vence: comp.fecha, nota: 'Compromiso de la reunión ' + reu.id });
ok(tc.creadas.length === 1 && tc.creadas[0].tarea.titulo === comp.que, 'un compromiso se vuelve tarea con tarea_crear');
const comps = rr.reunion.compromisos.map((c, i) => (i ? c : { ...c, tarea_id: tc.creadas[0].tarea.id }));
const nItems = acta.items.length;
const rr2 = post({ accion: 'reunion_resultado', token: adm, id: reu.id, asistencia: rr.reunion.asistencia, acuerdos: rr.reunion.acuerdos, compromisos: comps, acta: false });
ok(rr2.reunion.compromisos[0].tarea_id === tc.creadas[0].tarea.id && acta.items.length === nItems, 'el compromiso queda con su tarea (sin repetir el acta)');
const otra = post({ accion: 'reunion_guardar', token: adm, reunion: { titulo: 'Reunión que se cancela', fecha: dia(5), hora: '07:00', auditores: [ana.id] } }).reunion;
ok(!eventos[otra.evento_id].op.guests, 'sin marcar «invitar» no se mandan invitaciones');
const can = post({ accion: 'reunion_cancelar', token: adm, id: otra.id });
const lr = post({ accion: 'reuniones_lista', token: adm });
ok(can.reunion.estado === 'cancelada' && /^✖ /.test(eventos[otra.evento_id].t) && lr.reuniones.length === 2 && lr.hoy === hoy, 'cancelar no borra: queda «cancelada» y el evento con ✖');

// ---------------------------------------------------------------- CRUCE
seccion('Reclamaciones de tiendas y cruce con las auditorías');
const correoTexto = 'De: tienda1234@ejemplo.com\nAsunto: Novedades despacho\n\nBuen día, tienda Ara 1234 Valledupar ruta R12, fecha 01/12/2026.\n| Código | Descripción | Cantidad | Novedad |\n| 7701111 | Yogur fresa | 6 und | vencido |\nSAP 7703333 Leche entera 12 unidades faltante\nPallet LPN555';
let ex = post({ accion: 'reclamaciones_extraer', token: adm, correos: [{ nombre: 'correo.txt', texto: correoTexto, fecha: hoy }] });
const rs = ex.correos[0].reclamaciones;
ok(ex.total === 2 && /sin llaves/.test(ex.correos[0].modelo) && rs[0].sap === '7701111' && rs[0].tipo === 'Vencido / próximo a vencer' && rs[0].cantidad === 6 && rs[1].sap === '7703333' && rs[1].tipo === 'Faltante' && rs[1].cantidad === 12, 'sin IA: las reglas leen el correo (tabla y líneas con SAP, cantidad y tipo)');
ok(rs.every((r) => /1234/.test(r.tienda) && r.ruta === 'R12' && r.fecha === '2026-12-01' && r.pallet === 'LPN555'), 'toma la tienda, ruta, fecha y pallet del encabezado');
props.GEMINI_KEY = 'AQ.prueba';
ex = post({ accion: 'reclamaciones_extraer', token: adm, texto: 'Hola, en la tienda Ara 55 llegaron cajas de arroz aplastadas.' });
ok(ex.correos[0].modelo === 'Gemini' && ex.correos[0].reclamaciones[0].pallet === 'LPN777' && /EXTRAER_RECLAMACIONES/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)), 'con IA: Arrego lee el correo y devuelve las reclamaciones');
iaJson = false;
ex = post({ accion: 'reclamaciones_extraer', token: adm, texto: correoTexto });
ok(/reglas/.test(ex.correos[0].modelo) && ex.total === 2, 'si la IA no devuelve JSON, sigue con las reglas');
iaJson = true; delete props.GEMINI_KEY;
ok(post({ accion: 'reclamaciones_extraer', token: adm }).estado === 400, 'sin correo → 400');
const gb = post({ accion: 'reclamaciones_gmail', token: adm, asunto: 'Reclamo', remitente: 'tienda', desde: dia(-7), hasta: hoy });
ok(gb.mensajes.length === 1 && gb.mensajes[0].asunto === 'Reclamo tienda Ara 1234' && /Yogur/.test(gb.mensajes[0].texto) && gb.mensajes[0].adjuntos[0] === 'soporte.pdf' && /subject:\(Reclamo\)/.test(gb.consulta) && pedidosGmail[0].auth === 'Bearer token-de-prueba', 'busca en Gmail (solo lectura) por asunto, remitente y fechas');
ok(post({ accion: 'reclamaciones_gmail', token: adm }).estado === 400, 'Gmail sin filtros → 400');
const exg = post({ accion: 'reclamaciones_extraer', token: adm, correos: [{ gmail_id: 'm1' }] });
ok(exg.correos[0].reclamaciones[0].sap === '7701111' && exg.correos[0].reclamaciones[0].tipo === 'Vencido / próximo a vencer', 'lee el correo de Gmail por su id');
// Guardar (el correo queda en Drive › Correos)
let gs = post({ accion: 'reclamaciones_guardar', token: adm, origen: 'gmail', reclamaciones: exg.correos[0].reclamaciones, correo: { gmail_id: 'm1', asunto: 'Reclamo tienda Ara 1234', de: 'tienda1234@ejemplo.com' } });
const ce = ctx.DriveApp.getFileById(gs.correo_url.match(/d\/(\w+)/)[1]);
ok(gs.guardadas === 1 && rutaDe(ce.p).endsWith('/Correos') && /\.eml$/.test(ce.getName()) && /Subject: Reclamo/.test(ce.getBlob().getDataAsString()), 'guarda la reclamación y el correo original (.eml) en Drive › Correos');
gs = post({ accion: 'reclamaciones_guardar', token: adm, origen: 'gmail', reclamaciones: exg.correos[0].reclamaciones });
ok(gs.guardadas === 0 && gs.repetidas === 1, 'no repite la misma reclamación');
gs = post({ accion: 'reclamaciones_guardar', token: adm, origen: 'correo', reclamaciones: [{ fecha: hoy, tienda: 'Ara 55 Bosconia', sap: '7702222', tipo: 'Avería / aplastado', cantidad: '3', pallet: 'lpn777' }], correo: { nombre: 'reclamo.eml', base64: Buffer.from('Subject: x\r\n\r\nhola').toString('base64') } });
ok(gs.guardadas === 1 && gs.reclamaciones[0].pallet === 'LPN777' && /\.eml$/.test(ctx.DriveApp.getFileById(gs.correo_url.match(/d\/(\w+)/)[1]).getName()), 'guarda un correo adjunto como archivo');
gs = post({ accion: 'reclamaciones_guardar', token: adm, origen: 'excel', reclamaciones: [{ fecha: '45992', tienda: 'Tienda 999 Ciénaga', sap: 7709999.0, tipo: 'faltante', cantidad: 2 }, { fecha: dia(-1), tienda: 'Ara 88 Codazzi', ruta: 'R40', tipo: 'Mal paletizado' }, { tienda: '' }] });
ok(gs.guardadas === 2 && gs.reclamaciones[0].fecha === '2025-12-01' && gs.reclamaciones[0].sap === '7709999' && gs.reclamaciones[0].tipo === 'Faltante', 'desde Excel: fecha de Excel, SAP numérico y tipo normalizado');
post({ accion: 'reclamaciones_guardar', token: adm, origen: 'manual', reclamaciones: [{ fecha: hoy, tienda: 'Tienda 999 Ciénaga', sap: '7708888', tipo: 'Trocado', observacion: 'Llegó otra referencia' }] });
ok(post({ accion: 'reclamaciones_lista', token: adm }).reclamaciones.length === 5, 'lista de reclamaciones');
// El cruce
let cr = post({ accion: 'cruce', token: adm, desde: dia(-10), hasta: hoy, ventana: 3 });
const porSap = (s) => cr.filas.find((x) => x.sap === s);
ok(porSap('7701111').clase === 'detectado' && porSap('7701111').auditor === 'Ana Pérez' && /drive\.google\.com/.test(porSap('7701111').pdf_url) && /Yogur|vida útil|FEFO/i.test(porSap('7701111').hallazgo), '«auditado con hallazgo relacionado»: tienda/ruta y fecha, con el auditor y el PDF');
ok(porSap('7702222').clase === 'conforme' && porSap('7702222').auditor === 'Beto Ruiz' && /pallet LPN777/.test(porSap('7702222').coincide) && /SAP 7702222/.test(porSap('7702222').coincide), '«auditado y conforme» (posible error después del despacho) por pallet y SAP');
ok(porSap('7708888').clase === 'no_auditado' && !porSap('7708888').auditor, '«no auditado» cuando ningún formato coincide');
const sinSap = cr.filas.find((x) => /Codazzi/.test(x.tienda));
ok(sinSap.clase === 'conforme' && sinSap.auditor === 'Beto Ruiz', 'cruza por ruta y tienda aunque no haya SAP');
ok(cr.resumen.total === 4 && cr.resumen.auditados === 3 && cr.resumen.tasa_auditados === 75 && cr.resumen.detectados === 1 && cr.resumen.no_detectados === 2 && cr.resumen.efectividad === 33.3, 'indicadores: tasa de reclamos auditados y efectividad de la auditoría');
ok(cr.por_auditor.find((x) => x.clave === 'Beto Ruiz').no_detectados === 2 && cr.por_tipo.length >= 3 && cr.por_ruta.length >= 2 && cr.hojas.Cruce.length === 5 && /<svg/.test(cr.html), 'por auditor, ruta y tipo; hojas para Excel y vista con gráfico');
const nIdx = Object.values(ctx.libro().hojas || {}).length;
const cr2 = post({ accion: 'cruce', token: adm, desde: dia(-10), hasta: hoy, ventana: 0 });
ok(cr.resumen.indexados >= 3 && cr2.resumen.indexados === 0 && cr2.resumen.ventana === 0, 'el índice de los formatos se guarda una vez (no se vuelve a leer Drive)');
ok(cr2.filas.find((x) => /Codazzi/.test(x.tienda)).clase === 'conforme' && cr2.filas.find((x) => x.sap === '7702222').clase === 'no_auditado', 'la ventana de días cambia el resultado');
let an = post({ accion: 'cruce_analisis', token: adm, desde: dia(-10), hasta: hoy });
ok(an.modelo === 'reglas' && /Efectividad de detección/.test(an.analisis) && /^Respuesta a las reclamaciones/.test(an.respuesta.asunto) && an.respuesta.plataformas.whatsapp.texto.startsWith('*'), 'análisis de Arrego y respuesta a la tienda (por reglas, lista como correo)');
props.GEMINI_KEY = 'AQ.prueba';
an = post({ accion: 'cruce_analisis', token: adm, desde: dia(-10), hasta: hoy });
ok(an.modelo === 'Gemini' && /Reclamaciones: 4/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)), 'con IA: el análisis recibe el resumen del cruce');
delete props.GEMINI_KEY;
const cp = post({ accion: 'cruce_pdf', token: adm, desde: dia(-10), hasta: hoy, analisis: 'Análisis <b>x</b>' });
const cpa = ctx.DriveApp.getFileById(cp.pdf_id);
ok(rutaDe(cpa.p).endsWith('/Cruce de reclamaciones') && !/<b>x/.test(cpa.getBlob().html) && /Detalle del cruce/.test(cpa.getBlob().html), 'PDF del cruce en Drive (texto escapado)');
const id0 = porSap('7708888').id;
ok(post({ accion: 'reclamacion_estado', token: adm, id: id0, estado: 'anulada' }).estado === 'anulada' && post({ accion: 'cruce', token: adm, desde: dia(-10), hasta: hoy }).resumen.total === 3 && post({ accion: 'reclamaciones_lista', token: adm, anuladas: true }).reclamaciones.length === 5, 'anular no borra: sale del cruce pero la fila sigue');
// El informe semanal ya trae el cruce
const gw = post({ accion: 'informe_generar', token: adm, tipo: 'semanal', semana });
ok(gw.informe.reclamos.cruce && gw.informe.reclamos.cruce.total >= 1 && /Cruce de reclamaciones de tiendas con las auditorías/.test(gw.html), 'el informe incluye el cruce de reclamaciones');
ok(post({ accion: 'cruce', token: ana.token || 'x'.repeat(30) }).estado >= 401, 'el auditor no ve el cruce');

// ---------------------------------------------------------------- CORREOS
seccion('Correos de Arrego en todas las plataformas');
const c = ctx.correoArmar('Asunto: Conformidad baja en muelle\nPara: jefe de despacho, jefe@ejemplo.com\nCC: ana@ejemplo.com\n\nBuen día,\n\nLa conformidad bajó a **80%**.\n- Ruta R12: 2 pallets\n- Ruta R40: 1 pallet\n\nSolicito revisar el viernes.\n\nQuedo atento.', { firma: 'Luis M.\nCEDI' });
ok(c.asunto === 'Conformidad baja en muelle' && c.para.join() === 'jefe@ejemplo.com' && c.cc.join() === 'ana@ejemplo.com' && c.roles.includes('jefe de despacho'), 'asunto, para/CC sugeridos (y el rol)');
ok(/<ul/.test(c.html) && /<b>80%<\/b>/.test(c.html) && /Luis M\./.test(c.texto) && !/Cordialmente/.test(c.firma), 'cuerpo en HTML con formato y firma (sin repetir la despedida)');
ok(c.plataformas.outlook.tono === 'formal' && c.plataformas.teams.texto.startsWith('**Conformidad') && !/Buen día/.test(c.plataformas.teams.texto) && /^\*Conformidad baja en muelle\*/.test(c.plataformas.whatsapp.texto) && /• Ruta R12/.test(c.plataformas.whatsapp.texto) && /\*80%\*/.test(c.plataformas.whatsapp.texto), 'tono por plataforma: Outlook formal, Teams corto, WhatsApp con *negritas*');
const en = ctx.correoEnlaces(c);
ok(en.outlook.startsWith('https://outlook.office.com/mail/deeplink/compose?to=jefe%40ejemplo.com') && /subject=Conformidad%20baja/.test(en.outlook) && en.gmail.startsWith('https://mail.google.com/mail/?view=cm&fs=1&to=') && /&su=/.test(en.gmail) && en.mailto.startsWith('mailto:jefe%40ejemplo.com?cc=') && !en.largo, 'enlaces para Outlook, Gmail y el correo del celular');
ok(ctx.correoEnlaces(ctx.correoArmar('Asunto: x\n\n' + 'texto largo '.repeat(300))).largo, 'avisa cuando el texto es muy largo para el enlace');
props.GEMINI_KEY = 'AQ.prueba';
let ag = post({ accion: 'agente', token: adm, mensaje: 'Redacta un correo para Ana sobre sus hallazgos de FEFO', tarea: 'correo' });
ok(ag.correo && ag.correo.para.includes('ana@ejemplo.com') && ag.correo.plataformas.teams && ag.correo.html && /ASUNTO|Asunto:/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)) && /Para:/.test(JSON.stringify(llamadasIA[llamadasIA.length - 1].cuerpo)), 'la habilidad «correo» entrega el correo armado (con el auditor como destinatario)');
delete props.GEMINI_KEY;
ag = post({ accion: 'agente', token: adm, mensaje: 'Redacta un correo para el jefe con el estado de la semana', tarea: 'correo' });
ok(/reglas/.test(ag.modelo) && /^Seguimiento de auditorías/.test(ag.correo.asunto) && ag.correo.roles.includes('jefe de despacho'), 'sin IA: correo por reglas con asunto y para sugerido');
ag = post({ accion: 'agente', token: adm, mensaje: 'Haz el diagnóstico del equipo' });
ok(ag.correo === null, 'las respuestas que no son correo no traen correo');
const nE = correos.length;
const ce1 = post({ accion: 'correo_enviar', token: adm, para: 'jefe@ejemplo.com', cc: 'ana@ejemplo.com', asunto: c.asunto, texto: c.texto, adjunto_id: pdf.pdf_id });
ok(ce1.ok && correos.length === nE + 1 && correos[nE].cc === 'ana@ejemplo.com' && /<ul/.test(correos[nE].htmlBody) && correos[nE].attachments.length === 1, '«Enviar ahora por Gmail» con HTML, copia y adjunto');
ok(post({ accion: 'correo_enviar', token: adm, para: 'malo', asunto: 'x', texto: 'hola hola' }).estado === 400 && post({ accion: 'correo_enviar', token: adm, para: 'a@b.co', asunto: 'Asunto', texto: '' }).estado === 400, 'valida destinatarios y cuerpo');
const tokAna = post({ accion: 'auditores', token: adm }).auditores.find((a) => a.id === ana.id).token;
ok(post({ accion: 'correo_enviar', token: tokAna, para: 'a@b.co', asunto: 'Asunto', texto: 'hola hola' }).estado === 403, 'el auditor no envía correos desde la nube');
const agA = post({ accion: 'agente', token: tokAna, mensaje: 'Redacta un correo para mi supervisor sobre un pallet aplastado' });
ok(agA.correo && /pallet aplastado/i.test(agA.correo.asunto + agA.correo.texto) && agA.correo.para.includes('arregoceslucho@gmail.com'), 'el auditor también recibe su correo listo (para el administrador)');

seccion('Seguridad: nada se borra');
ok(eventos[reu.evento_id] && eventos[otra.evento_id] && post({ accion: 'reuniones_lista', token: adm }).reuniones.length === 2 && post({ accion: 'informes_historial', token: adm }).informes.length >= hist.length, 'los eventos se marcan y las filas se conservan (nada se borra)');

// Las funciones del archivo compartido correo.js también se prueban en node (leer .eml y .msg)
(async () => {
  const m = await import(path.join(__dirname, '..', '..', 'movil', 'js', 'correo.js'));
  const eml = 'From: =?UTF-8?B?' + Buffer.from('Tienda Ñuñoa').toString('base64') + '?= <t@ejemplo.com>\r\nSubject: =?UTF-8?Q?Reclamaci=C3=B3n_despacho?=\r\nDate: Tue, 01 Dec 2026 15:00:00 -0500\r\nContent-Type: multipart/mixed; boundary="XX"\r\n\r\n--XX\r\nContent-Type: text/html; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n<p>Tienda 1234 =E2=80=93 c&oacute;digo 7701111</p><table><tr><td>Yogur</td><td>6 und</td></tr></table>\r\n--XX\r\nContent-Type: application/pdf; name="soporte.pdf"\r\nContent-Disposition: attachment; filename="soporte.pdf"\r\nContent-Transfer-Encoding: base64\r\n\r\nJVBERi0=\r\n--XX--\r\n';
  const le = m.leerEml(eml);
  ok(le.asunto === 'Reclamación despacho' && /Ñuñoa/.test(le.de) && le.fecha === '2026-12-01' && /Tienda 1234 – código 7701111/.test(le.texto) && /Yogur \| 6 und/.test(le.texto) && le.adjuntos[0] === 'soporte.pdf', 'lee .eml (encabezados codificados, quoted-printable, HTML a texto y adjuntos)');
  const u16 = Buffer.from('\u0000\u0001Reclamo tienda 55: cajas aplastadas código 7702222\u0000\u0000', 'utf16le');
  const msg = m.textoDeMsg(new Uint8Array(Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0, 0]), u16, Buffer.from([0, 0, 0, 0])])));
  ok(/Reclamo tienda 55: cajas aplastadas código 7702222/.test(msg.texto), 'saca el texto legible de un .msg de Outlook');
  const emlOut = m.correoEml(c);
  ok(/X-Unsent: 1/.test(emlOut) && /Subject: Conformidad baja en muelle/.test(emlOut) && /Content-Type: text\/html; charset=UTF-8/.test(emlOut) && /To: jefe@ejemplo.com/.test(emlOut) && m.leerEml(emlOut).asunto === c.asunto, 'arma el .eml (borrador para Outlook de escritorio) y se puede volver a leer');
  console.log(`\n${total - fallas} de ${total} pruebas bien${fallas ? ` · ${fallas} FALLARON` : ''}`);
  process.exit(fallas ? 1 : 0);
})();
