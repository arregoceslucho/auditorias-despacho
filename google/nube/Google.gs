// Herramientas gratis de Google conectadas a la nube:
//   Gmail (avisos y PDF), Google Calendar (plazos de las tareas), Google Docs (informes de Arrego),
//   Google Sheets (tablero con gráficos, sirve también para Looker Studio), Drive (plantillas para imprimir)
//   y activadores automáticos (vencidas cada mañana y resumen semanal). Todo con la cuenta dueña de la nube.
// Nada de esto borra información: los eventos se marcan con ✔, los archivos se crean nuevos.

var NOMBRE_CALENDARIO = 'Auditorías de despacho';

function ajustesGoogle() {
  var pr = PropertiesService.getScriptProperties();
  return {
    correo: correoAdmin(),
    aviso_auditor: pr.getProperty('AVISO_AUDITOR') !== 'no',
    aviso_critico: pr.getProperty('AVISO_CRITICO') !== 'no',
    calendario: pr.getProperty('USAR_CALENDARIO') !== 'no',
    automaticos: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'revisarVencidas'; }),
    correos_restantes: (function () { try { return MailApp.getRemainingDailyQuota(); } catch (x) { return null; } })(),
  };
}

function googleConfig(b) {
  var pr = PropertiesService.getScriptProperties();
  if (b.correo !== undefined) {
    var c = String(b.correo || '').trim();
    if (c && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c)) throw err('Ese correo no se ve bien', 400);
    pr.setProperty('ADMIN_CORREO', c);
  }
  ['aviso_auditor', 'aviso_critico', 'calendario'].forEach(function (k) {
    var p = { aviso_auditor: 'AVISO_AUDITOR', aviso_critico: 'AVISO_CRITICO', calendario: 'USAR_CALENDARIO' }[k];
    if (b[k] !== undefined) pr.setProperty(p, b[k] ? 'si' : 'no');
  });
  if (b.automaticos !== undefined) automaticos(!!b.automaticos);
  return ajustesGoogle();
}

function correoAdmin() {
  var c = PropertiesService.getScriptProperties().getProperty('ADMIN_CORREO');
  if (c) return c;
  try { return Session.getEffectiveUser().getEmail() || ''; } catch (x) { return ''; }
}
var escH = function (v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

// ---------------------------------------------------------------- Gmail
// Después de guardar un formato: al auditor su PDF (si tiene correo) y al administrador si hay hallazgos críticos.
function avisosRegistro(a, fila, m, pdf) {
  var pr = PropertiesService.getScriptProperties(), hechos = [];
  var titulo = (NOMBRES_FORMATO[fila.formato] || fila.formato) + ' · ' + fila.fecha;
  try {
    if (a.correo && pr.getProperty('AVISO_AUDITOR') !== 'no') {
      MailApp.sendEmail({ to: a.correo, subject: 'Formato guardado: ' + titulo, name: 'Auditorías de despacho',
        htmlBody: '<p>Hola ' + escH(a.nombre) + ',</p><p>Tu formato <b>' + escH(titulo) + '</b> quedó guardado en tu carpeta (SAP ' + escH(a.sap) + ').</p><p>' + escH(fila.resumen) + '</p><p>Va adjunto el PDF.</p>',
        attachments: [pdf.getBlob()] });
      hechos.push('correo al auditor');
    }
  } catch (x) { hechos.push('correo al auditor falló: ' + x.message); }
  try {
    var criticos = (m.hallazgos || []).filter(function (h) { return h.critico; });
    if ((criticos.length || (fila.formato === 'f5' && m.critico)) && pr.getProperty('AVISO_CRITICO') !== 'no' && correoAdmin()) {
      MailApp.sendEmail({ to: correoAdmin(), subject: '⚠ Hallazgo crítico: ' + titulo + ' · ' + a.nombre, name: 'Auditorías de despacho',
        htmlBody: '<p><b>' + escH(a.nombre) + '</b> (SAP ' + escH(a.sap) + ') registró hallazgos críticos.</p><ul>' +
          (criticos.length ? criticos : [{ item: 'Reclamo crítico', texto: fila.resumen }]).slice(0, 10).map(function (h) { return '<li><b>' + escH(h.item) + ':</b> ' + escH(h.texto) + '</li>'; }).join('') +
          '</ul><p><a href="' + fila.pdf_url + '">Ver el PDF en Drive</a></p>' });
      hechos.push('aviso crítico al administrador');
    }
  } catch (x) { hechos.push('aviso crítico falló: ' + x.message); }
  return hechos;
}

function tableroCorreo(b) {
  var para = String(b.para || correoAdmin()).trim();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}(\s*,\s*[^@\s]+@[^@\s]+\.[a-z]{2,})*$/i.test(para)) throw err('Escribe un correo válido', 400);
  var r = tableroPdf(b);
  var f = DriveApp.getFileById(r.pdf_url.match(/\/d\/([\w-]+)/)[1]);
  MailApp.sendEmail({ to: para, subject: r.nombre.replace(/\.pdf$/, ''), name: 'Auditorías de despacho',
    htmlBody: '<p>Va adjunto el tablero de auditorías de despacho.</p>' + (b.analisis ? '<pre style="white-space:pre-wrap;font-family:Arial">' + escH(String(b.analisis).slice(0, 6000)) + '</pre>' : '') + '<p><a href="' + r.pdf_url + '">Abrir en Drive</a></p>',
    attachments: [f.getBlob()] });
  return { ok: true, para: para, pdf_url: r.pdf_url };
}

// ---------------------------------------------------------------- Google Calendar
function calendario() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('CALENDARIO_ID');
  if (id) { var c = CalendarApp.getCalendarById(id); if (c) return c; }
  var l = CalendarApp.getCalendarsByName(NOMBRE_CALENDARIO);
  var cal = l.length ? l[0] : CalendarApp.createCalendar(NOMBRE_CALENDARIO, { summary: 'Plazos de los formatos de auditoría de despacho (lo llena la app)', color: CalendarApp.Color.BLUE });
  pr.setProperty('CALENDARIO_ID', cal.getId());
  return cal;
}

// Evento de todo el día en el plazo de la tarea; si el auditor tiene correo y se pidió, queda invitado.
function eventoTarea(tarea, a, invitar) {
  if (!tarea.vence || PropertiesService.getScriptProperties().getProperty('USAR_CALENDARIO') === 'no') return '';
  var p = tarea.vence.split('-').map(Number), dia = new Date(p[0], p[1] - 1, p[2]);
  var fs = (Array.isArray(tarea.formatos) ? tarea.formatos : json(tarea.formatos, [])).map(function (f) { return NOMBRES_FORMATO[f] || f; });
  var op = { description: 'Auditor: ' + a.nombre + ' (SAP ' + a.sap + ')\nFormatos: ' + fs.join(', ') + (tarea.nota ? '\nNota: ' + tarea.nota : '') + '\nTarea ' + tarea.id };
  if (invitar && a.correo) { op.guests = a.correo; op.sendInvites = true; }
  var ev = calendario().createAllDayEvent('Vence: ' + tarea.titulo + ' – ' + a.nombre, dia, op);
  try { ev.addPopupReminder(900); } catch (x) { /* sin recordatorio */ }
  return ev.getId();
}
function eventoMarcar(tarea, estado) {
  if (!tarea.evento_id) return;
  try {
    var ev = calendario().getEventById(tarea.evento_id);
    if (!ev) return;
    var t = ev.getTitle().replace(/^(✔|✖) /, '');
    ev.setTitle((estado === 'completa' ? '✔ ' : estado === 'cerrada' ? '✖ ' : '') + t);
  } catch (x) { /* el evento ya no existe */ }
}

// ---------------------------------------------------------------- Google Docs
// Guarda un texto (informe, plan de acción, correo de Arrego) como documento de Google en Drive › Informes.
function informeDoc(b) {
  var titulo = texto(b.titulo, 120) || ('Informe de auditoría ' + hoyCol());
  var cuerpo = String(b.texto || '').slice(0, 60000);
  if (cuerpo.length < 10) throw err('No hay texto para guardar', 400);
  var doc = DocumentApp.create(titulo), body = doc.getBody();
  body.appendParagraph(titulo).setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph(EMPRESA + ' · ' + hoyCol()).setItalic(true);
  cuerpo.split(/\n/).forEach(function (l) {
    var s = l.replace(/\*\*/g, '').replace(/\s+$/, '');
    if (!s.trim()) return;
    var h = s.match(/^(#{1,3})\s+(.*)$/);
    if (h) { body.appendParagraph(h[2]).setHeading([0, DocumentApp.ParagraphHeading.HEADING1, DocumentApp.ParagraphHeading.HEADING2, DocumentApp.ParagraphHeading.HEADING3][h[1].length]); return; }
    var li = s.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
    if (li) { body.appendListItem(li[1]).setGlyphType(/^\s*\d/.test(s) ? DocumentApp.GlyphType.NUMBER : DocumentApp.GlyphType.BULLET); return; }
    body.appendParagraph(s);
  });
  var p0 = body.getParagraphs()[0]; if (p0 && !p0.getText()) p0.removeFromParent();
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(subcarpeta(carpetaRaiz(), 'Informes'));
  return { url: doc.getUrl(), titulo: titulo };
}

// ---------------------------------------------------------------- Google Sheets (tablero con gráficos)
function tableroHoja(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  var hojas = hojasExcel(t, d.registros, d.auditores), l = libro();
  var urls = {};
  ['Tablero', 'Auditores', 'Pareto'].forEach(function (n) {
    var filas = hojas[n] || [];
    var nombre = 'Panel ' + n, h = l.getSheetByName(nombre) || l.insertSheet(nombre);
    h.clear(); h.getCharts().forEach(function (c) { h.removeChart(c); });
    if (!filas.length) return;
    var ancho = Math.max.apply(null, filas.map(function (f) { return f.length; }));
    var datos = filas.map(function (f) { var x = f.slice(); while (x.length < ancho) x.push(''); return x; });
    h.getRange(1, 1, datos.length, ancho).setValues(datos);
    h.getRange(1, 1, 1, ancho).setFontWeight('bold').setBackground('#16324f').setFontColor('#ffffff');
    h.setFrozenRows(1); h.autoResizeColumns(1, ancho);
    if (n === 'Pareto' && datos.length > 2) {
      h.insertChart(h.newChart().asColumnChart().addRange(h.getRange(1, 1, Math.min(datos.length, 11), 2)).setPosition(2, ancho + 2, 0, 0)
        .setOption('title', 'Pareto de hallazgos').setOption('legend', { position: 'none' }).build());
    }
    if (n === 'Auditores' && datos.length > 1) {
      var cols = datos[0], iNom = cols.indexOf('Auditor'), iConf = cols.indexOf('Conformidad muelle %'), iNota = cols.indexOf('Nota mensual');
      if (iNom >= 0 && (iConf >= 0 || iNota >= 0)) {
        var g = h.newChart().asBarChart().addRange(h.getRange(1, iNom + 1, datos.length, 1));
        if (iNota >= 0) g.addRange(h.getRange(1, iNota + 1, datos.length, 1));
        if (iConf >= 0) g.addRange(h.getRange(1, iConf + 1, datos.length, 1));
        h.insertChart(g.setPosition(datos.length + 3, 1, 0, 0).setOption('title', 'Nota y conformidad por auditor').build());
      }
      var iSem = cols.indexOf('Semáforo');
      if (iSem >= 0) {
        var rango = h.getRange(2, iSem + 1, datos.length - 1, 1);
        h.setConditionalFormatRules([['rojo', '#f4c7c3'], ['amarillo', '#fce8b2'], ['verde', '#b7e1cd']].map(function (c) {
          return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(c[0]).setBackground(c[1]).setRanges([rango]).build();
        }));
      }
    }
    urls[n] = l.getUrl() + '#gid=' + h.getSheetId();
  });
  return { url: urls.Tablero || l.getUrl(), hojas: urls, nota: 'Este libro también se puede conectar a Looker Studio (gratis) para tableros en línea.' };
}

// ---------------------------------------------------------------- Plantillas para imprimir (Drive)
// Los 5 formatos (y los personalizados activos) en blanco en PDF: se imprimen, se llenan a mano y luego se escanean con la app.
function plantillas() {
  cargarPlantillas();
  var c = subcarpeta(carpetaRaiz(), 'Plantillas para imprimir'), out = [];
  formatosDisponibles().forEach(function (f) {
    var nombre = (f.codigo + ' - ' + f.corto).replace(/[\\\/:*?"<>|]+/g, ' ') + ' (en blanco, v' + (f.personalizado ? f.version : VERSION_FORMATOS) + ').pdf';
    var it = c.getFilesByName(nombre), archivo;
    if (it.hasNext()) archivo = it.next();
    else {
      var html = htmlImpresion(f.id, datosEnBlanco(f.id), { auditor: {}, registro: { id: 'EN BLANCO' }, enBlanco: true });
      archivo = c.createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
    }
    out.push({ formato: f.id, nombre: nombre, url: 'https://drive.google.com/file/d/' + archivo.getId() + '/view' });
  });
  return { plantillas: out, carpeta: c.getUrl() };
}

// ---------------------------------------------------------------- automáticos (activadores de tiempo)
function automaticos(activar) {
  var nombres = ['revisarVencidas', 'resumenSemanal'];
  var existentes = ScriptApp.getProjectTriggers().filter(function (t) { return nombres.indexOf(t.getHandlerFunction()) >= 0; });
  if (!activar) { existentes.forEach(function (t) { ScriptApp.deleteTrigger(t); }); return false; }
  if (!existentes.some(function (t) { return t.getHandlerFunction() === 'revisarVencidas'; }))
    ScriptApp.newTrigger('revisarVencidas').timeBased().everyDays(1).atHour(6).inTimezone(TZ).create();
  if (!existentes.some(function (t) { return t.getHandlerFunction() === 'resumenSemanal'; }))
    ScriptApp.newTrigger('resumenSemanal').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).inTimezone(TZ).create();
  return true;
}

// Cada mañana: tareas vencidas y las que vencen hoy, con enlace de WhatsApp para recordar.
function revisarVencidas() {
  var para = correoAdmin(); if (!para) return 'sin correo';
  cargarPlantillas();
  var hoy = hoyCol(), auds = {}; auditoresLista(true).forEach(function (a) { auds[a.id] = a; });
  var abiertas = tareasLista({}).filter(function (t) { return t.vence && t.vence <= hoy && ['completa', 'cerrada'].indexOf(t.estado) < 0; });
  if (!abiertas.length) return 'nada vencido';
  var filas = abiertas.map(function (t) {
    var a = auds[t.auditor_id] || {}, faltan = t.formatos.filter(function (f) { return !t.hechos[f]; }).map(function (f) { return NOMBRES_FORMATO[f]; });
    var tel = String(a.telefono || '').replace(/\D/g, ''); if (tel.length === 10) tel = '57' + tel;
    var wa = 'https://wa.me/' + tel + '?text=' + encodeURIComponent('Hola ' + (a.nombre || '') + ', te recuerdo los formatos pendientes de «' + t.titulo + '»: ' + faltan.join(', ') + '. ' + (enlaceDe(a) || ''));
    return '<tr><td>' + escH(a.nombre) + '</td><td>' + escH(t.titulo) + '</td><td>' + (t.vence < hoy ? '<b style="color:#b42318">' + t.vence + '</b>' : 'hoy') + '</td><td>' + escH(faltan.join(', ')) + '</td><td><a href="' + wa + '">WhatsApp</a></td></tr>';
  });
  MailApp.sendEmail({ to: para, subject: 'Tareas de auditoría vencidas o que vencen hoy (' + abiertas.length + ')', name: 'Auditorías de despacho',
    htmlBody: '<table border="1" cellpadding="5" style="border-collapse:collapse"><tr><th>Auditor</th><th>Tarea</th><th>Plazo</th><th>Faltan</th><th>Recordar</th></tr>' + filas.join('') + '</table>' });
  return abiertas.length + ' tareas';
}

// Cada lunes: tablero de los últimos 7 días en PDF y el diagnóstico.
function resumenSemanal() {
  var para = correoAdmin(); if (!para) return 'sin correo';
  cargarPlantillas();
  try { aprenderSemanal(); } catch (x) { /* el aprendizaje no frena el resumen */ }
  var desde = Utilities.formatDate(new Date(Date.now() - 7 * 864e5), TZ, 'yyyy-MM-dd');
  var t = armarTablero(datosTablero(), { desde: desde });
  var diag = t.diagnostico.map(function (x) { return '• [' + x.nivel + '] ' + x.texto + ' → ' + x.accion; }).join('\n');
  return tableroCorreo({ desde: desde, para: para, analisis: 'Diagnóstico de la semana:\n' + diag });
}
