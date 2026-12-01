// =====================================================================================
//  REUNIONES DE SEGUIMIENTO (pestaña «Reuniones» del administrador)
//  Programar: fecha/hora, duración, participantes (auditores con correo y otros correos), objetivos, metas
//  (con indicador y valor), mejoras propuestas en pro de la operación y agenda. Arrego puede proponer
//  objetivos, metas y mejoras con los datos reales («Proponer con Arrego»).
//  Crea el evento en Google Calendar (calendario «Auditorías de despacho», con invitados si se marca) y el
//  acta en Google Docs (plantilla con compromisos: qué, responsable, fecha).
//  Después: asistencia, acuerdos y compromisos (que la app puede volver tareas con tarea_crear, con confirmación).
//  Nada se borra: una reunión cancelada queda «cancelada» y su evento con ✖.
// =====================================================================================

TABLAS.reuniones = ['id', 'titulo', 'fecha', 'hora', 'duracion', 'lugar', 'participantes', 'objetivos', 'metas', 'mejoras', 'agenda', 'invitar', 'evento_id', 'acta_id', 'acta_url', 'estado', 'asistencia', 'acuerdos', 'compromisos', 'notas', 'creado', 'actualizado', 'por'];

var RE_UN_CORREO = /^[^@\s,;]+@[^@\s,;]+\.[a-z]{2,}$/i;
function listaTextos(v, max, largo) { return (Array.isArray(v) ? v : String(v || '').split('\n')).map(function (x) { return texto(typeof x === 'object' && x ? x.texto || x.titulo || '' : x, largo || 300).replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').trim(); }).filter(String).slice(0, max || 20); }
function limpiarMetas(v) { return (Array.isArray(v) ? v : []).map(function (m) { return { meta: texto(m && m.meta, 200).trim(), indicador: texto(m && m.indicador, 120).trim(), valor: texto(m && m.valor, 40).trim(), actual: texto(m && m.actual, 40).trim() }; }).filter(function (m) { return m.meta || m.indicador; }).slice(0, 15); }
function limpiarCompromisos(v, auds) {
  return (Array.isArray(v) ? v : []).map(function (c) {
    c = c || {}; var a = c.auditor_id ? auds.filter(function (x) { return x.id === c.auditor_id; })[0] : null;
    return { que: texto(c.que, 300).trim(), responsable: texto(c.responsable || (a ? a.nombre : ''), 100).trim(), auditor_id: a ? a.id : '', fecha: /^\d{4}-\d{2}-\d{2}$/.test(String(c.fecha || '')) ? c.fecha : '', tarea_id: texto(c.tarea_id, 20), estado: texto(c.estado, 20) || 'abierto' };
  }).filter(function (c) { return c.que; }).slice(0, 30);
}
function reunionPublica(x) {
  var r = { id: x.id, titulo: x.titulo, fecha: fechaTxt(x.fecha), hora: String(x.hora || '').slice(0, 5), duracion: Number(x.duracion) || 60, lugar: x.lugar, participantes: json(x.participantes, []), objetivos: json(x.objetivos, []), metas: json(x.metas, []),
    mejoras: json(x.mejoras, []), agenda: json(x.agenda, []), invitar: x.invitar === true || x.invitar === 'true', evento_id: x.evento_id, acta_url: x.acta_url, estado: x.estado || 'programada', asistencia: json(x.asistencia, []), acuerdos: json(x.acuerdos, []),
    compromisos: json(x.compromisos, []), notas: x.notas || '', creado: x.creado, actualizado: x.actualizado };
  if (/^\d{1,2}:\d{2}$/.test(String(x.hora)) === false && x.hora instanceof Date) r.hora = Utilities.formatDate(x.hora, TZ, 'HH:mm');
  r.correo = reunionCorreo(r);
  return r;
}
function horaValida(h) { var m = String(h || '').match(/^(\d{1,2}):(\d{2})/); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? dosDig(Number(m[1])) + ':' + m[2] : ''; }
function inicioReunion(r) { return new Date(r.fecha + 'T' + (r.hora || '08:00') + ':00-05:00'); }

// Texto de la convocatoria (antes) o del acta (después) → correo para todas las plataformas
function reunionCorreo(r) {
  var l = [], hecha = r.estado === 'realizada';
  var para = r.participantes.map(function (p) { return p.correo; }).filter(function (c) { return RE_UN_CORREO.test(c || ''); });
  if (!hecha) {
    l.push('Asunto: Reunión de seguimiento de auditorías de despacho – ' + r.titulo + ' (' + r.fecha + ' ' + r.hora + ')', '', 'Buen día,', '', 'Los convoco a la reunión de seguimiento de auditorías de despacho:', '',
      '- Fecha: ' + r.fecha + ' a las ' + r.hora + ' (' + r.duracion + ' minutos)', '- Lugar: ' + (r.lugar || 'por confirmar'));
    if (r.objetivos.length) { l.push('', '**Objetivos**'); r.objetivos.forEach(function (o, i) { l.push((i + 1) + '. ' + o); }); }
    if (r.metas.length) { l.push('', '**Metas**'); r.metas.forEach(function (m) { l.push('- ' + (m.meta || m.indicador) + (m.indicador ? ' · indicador: ' + m.indicador : '') + (m.valor ? ' · valor: ' + m.valor : '')); }); }
    if (r.agenda.length) { l.push('', '**Agenda**'); r.agenda.forEach(function (o, i) { l.push((i + 1) + '. ' + o); }); }
    l.push('', 'Por favor traer los formatos de la semana y los hallazgos abiertos.' + (r.acta_url ? ' Acta (Google Docs): ' + r.acta_url : ''));
  } else {
    l.push('Asunto: Acta – ' + r.titulo + ' (' + r.fecha + ')', '', 'Buen día,', '', 'Comparto el resumen de la reunión de seguimiento del ' + r.fecha + '.', '');
    var asis = r.asistencia.filter(function (a) { return a.asistio; }).map(function (a) { return a.nombre; });
    l.push('- Asistentes: ' + (asis.join(', ') || 'sin registro'));
    if (r.acuerdos.length) { l.push('', '**Acuerdos**'); r.acuerdos.forEach(function (o, i) { l.push((i + 1) + '. ' + o); }); }
    if (r.compromisos.length) { l.push('', '**Compromisos**', 'Qué | Responsable | Fecha'); r.compromisos.forEach(function (c) { l.push(c.que + ' | ' + (c.responsable || '—') + ' | ' + (c.fecha || '—')); }); }
    if (r.acta_url) l.push('', 'Acta completa: ' + r.acta_url);
  }
  return correoArmar(l.join('\n'), { para: para });
}

// ---------------------------------------------------------------- Calendar
function eventoReunion(r, previo) {
  if (PropertiesService.getScriptProperties().getProperty('USAR_CALENDARIO') === 'no') return '';
  var ini = inicioReunion(r), fin = new Date(ini.getTime() + r.duracion * 60000);
  var desc = 'Reunión de seguimiento de auditorías de despacho' + (r.objetivos.length ? '\n\nObjetivos:\n- ' + r.objetivos.join('\n- ') : '') + (r.agenda.length ? '\n\nAgenda:\n- ' + r.agenda.join('\n- ') : '') + (r.acta_url ? '\n\nActa: ' + r.acta_url : '') + '\nReunión ' + r.id;
  var invitados = r.invitar ? r.participantes.map(function (p) { return p.correo; }).filter(function (c) { return RE_UN_CORREO.test(c || ''); }) : [];
  var cal = calendario(), ev = previo ? cal.getEventById(previo) : null;
  if (ev) {
    ev.setTime(ini, fin); ev.setTitle('Reunión: ' + r.titulo); ev.setDescription(desc); if (r.lugar) ev.setLocation(r.lugar);
    invitados.forEach(function (c) { try { ev.addGuest(c); } catch (x) { /* ya estaba */ } });
    return ev.getId();
  }
  var op = { description: desc, location: r.lugar || '' };
  if (invitados.length) { op.guests = invitados.join(','); op.sendInvites = true; }
  ev = cal.createEvent('Reunión: ' + r.titulo, ini, fin, op);
  try { ev.addPopupReminder(30); } catch (x) { /* sin recordatorio */ }
  return ev.getId();
}

// ---------------------------------------------------------------- acta en Google Docs (plantilla)
function actaReunion(r) {
  var doc = DocumentApp.create('Acta – ' + r.titulo + ' – ' + r.fecha), body = doc.getBody();
  body.appendParagraph('ACTA DE REUNIÓN DE SEGUIMIENTO').setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph('Auditorías de despacho · CEDI: ______________________').setItalic(true);
  docTabla(body, null, [['Reunión', r.titulo], ['Fecha y hora', r.fecha + ' · ' + r.hora + ' (' + r.duracion + ' min)'], ['Lugar / enlace', r.lugar || ''], ['Convoca', 'Administrador de auditorías de despacho'], ['Código', r.id]]);
  var h = function (t) { body.appendParagraph(t).setHeading(DocumentApp.ParagraphHeading.HEADING1); };
  h('1. Participantes');
  docTabla(body, ['Nombre', 'Correo', 'Asistió (Sí / No)', 'Firma'], (r.participantes.length ? r.participantes : [{ nombre: '', correo: '' }]).map(function (p) { return [p.nombre || '', p.correo || '', '', '']; }));
  h('2. Objetivos');
  (r.objetivos.length ? r.objetivos : ['']).forEach(function (o) { body.appendListItem(o).setGlyphType(DocumentApp.GlyphType.NUMBER); });
  h('3. Metas');
  docTabla(body, ['Meta', 'Indicador', 'Valor objetivo', 'Valor actual'], (r.metas.length ? r.metas : [{}]).map(function (m) { return [m.meta || '', m.indicador || '', m.valor || '', m.actual || '']; }));
  h('4. Mejoras propuestas para la operación');
  (r.mejoras.length ? r.mejoras : ['']).forEach(function (o) { body.appendListItem(o).setGlyphType(DocumentApp.GlyphType.BULLET); });
  h('5. Agenda');
  (r.agenda.length ? r.agenda : ['']).forEach(function (o) { body.appendListItem(o).setGlyphType(DocumentApp.GlyphType.NUMBER); });
  h('6. Desarrollo de la reunión');
  body.appendParagraph(' ');
  h('7. Acuerdos');
  body.appendListItem(' ').setGlyphType(DocumentApp.GlyphType.NUMBER);
  h('8. Compromisos');
  docTabla(body, ['Qué', 'Responsable', 'Fecha', 'Estado'], [['', '', '', ''], ['', '', '', ''], ['', '', '', '']]);
  h('9. Firmas');
  docTabla(body, null, [['Quien convoca', 'Secretario(a) del acta'], ['\n\n__________________________', '\n\n__________________________']]);
  var p0 = body.getParagraphs()[0]; if (p0 && !p0.getText()) { try { p0.removeFromParent(); } catch (x) { /* nada */ } }
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(subcarpeta(subcarpeta(carpetaRaiz(), 'Reuniones'), 'Actas'));
  return { id: doc.getId(), url: doc.getUrl() };
}
// Después de la reunión: se agrega el resultado al acta (no se borra lo que haya escrito la gente)
function actaResultado(r, actaId) {
  if (!actaId) return;
  var doc = DocumentApp.openById(actaId), body = doc.getBody();
  body.appendPageBreak();
  body.appendParagraph('RESULTADO DE LA REUNIÓN (registrado el ' + hoyCol() + ')').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph('Asistencia').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  docTabla(body, ['Nombre', 'Correo', 'Asistió'], r.asistencia.map(function (a) { return [a.nombre || '', a.correo || '', a.asistio ? 'Sí' : 'No']; }));
  body.appendParagraph('Acuerdos').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  (r.acuerdos.length ? r.acuerdos : ['Sin acuerdos registrados']).forEach(function (o) { body.appendListItem(o).setGlyphType(DocumentApp.GlyphType.NUMBER); });
  body.appendParagraph('Compromisos').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  if (r.compromisos.length) docTabla(body, ['Qué', 'Responsable', 'Fecha', 'Tarea en la app'], r.compromisos.map(function (c) { return [c.que, c.responsable || '', c.fecha || '', c.tarea_id || '']; }));
  else body.appendParagraph('Sin compromisos registrados.').setItalic(true);
  if (r.notas) { body.appendParagraph('Notas').setHeading(DocumentApp.ParagraphHeading.HEADING2); body.appendParagraph(r.notas); }
  doc.saveAndClose();
}

// ---------------------------------------------------------------- acciones
function reunionGuardar(q, b) {
  var d = b.reunion || {}, auds = auditoresLista(false), t = tabla('reuniones'), ahora = new Date().toISOString();
  var titulo = texto(d.titulo, 120).trim();
  if (titulo.length < 3) throw err('Escribe el título de la reunión', 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.fecha || ''))) throw err('Elige la fecha de la reunión', 400);
  var hora = horaValida(d.hora); if (!hora) throw err('Elige la hora de la reunión', 400);
  var parts = [], vistos = {};
  (Array.isArray(d.auditores) ? d.auditores : []).forEach(function (id) { var a = auds.filter(function (x) { return x.id === id; })[0]; if (a && !vistos[a.id]) { vistos[a.id] = 1; parts.push({ nombre: a.nombre, correo: a.correo || '', auditor_id: a.id }); } });
  (Array.isArray(d.participantes) ? d.participantes : []).forEach(function (p) { if (p && p.auditor_id && !vistos[p.auditor_id]) { var a = auds.filter(function (x) { return x.id === p.auditor_id; })[0]; if (a) { vistos[a.id] = 1; parts.push({ nombre: a.nombre, correo: a.correo || '', auditor_id: a.id }); } } else if (p && !p.auditor_id && (p.correo || p.nombre)) { var c = String(p.correo || '').trim().toLowerCase(); if (c && !RE_UN_CORREO.test(c)) return; if (c && vistos[c]) return; vistos[c || p.nombre] = 1; parts.push({ nombre: texto(p.nombre || c, 80), correo: c, auditor_id: '' }); } });
  String(d.otros || '').split(/[\s,;]+/).map(function (c) { return c.trim().toLowerCase(); }).filter(Boolean).forEach(function (c) {
    if (!RE_UN_CORREO.test(c)) throw err('Este correo no se ve bien: ' + c, 400);
    if (!vistos[c]) { vistos[c] = 1; parts.push({ nombre: c, correo: c, auditor_id: '' }); }
  });
  var r = { titulo: titulo, fecha: d.fecha, hora: hora, duracion: Math.max(15, Math.min(480, Number(d.duracion) || 60)), lugar: texto(d.lugar, 200), participantes: parts.slice(0, 60),
    objetivos: listaTextos(d.objetivos, 15), metas: limpiarMetas(d.metas), mejoras: listaTextos(d.mejoras, 20), agenda: listaTextos(d.agenda, 20), invitar: !!d.invitar };
  var fila = d.id ? t.filas().filter(function (x) { return x.id === String(d.id); })[0] : null;
  if (d.id && !fila) throw err('No encontré esa reunión', 404);
  var avisos = [];
  if (fila) { for (var k in r) fila[k] = r[k]; r.id = fila.id; r.acta_url = fila.acta_url; }
  else { r.id = 'M' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-' + aleatorio(5); r.estado = 'programada'; }
  if (!fila || !fila.acta_id) { try { var acta = actaReunion(r); r.acta_id = acta.id; r.acta_url = acta.url; } catch (x) { avisos.push('Acta en Docs: ' + x.message); } }
  try { r.evento_id = eventoReunion(r, fila ? fila.evento_id : ''); } catch (x) { avisos.push('Calendar: ' + x.message); }
  var guardar = function (o) { var x = {}; for (var k2 in o) x[k2] = o[k2]; ['participantes', 'objetivos', 'metas', 'mejoras', 'agenda'].forEach(function (c) { x[c] = JSON.stringify(o[c] || []); }); return x; };
  if (fila) { var g = guardar(r); for (var k3 in g) fila[k3] = g[k3]; fila.actualizado = ahora; t.actualizar(fila); }
  else { var nueva = guardar(r); nueva.estado = 'programada'; nueva.asistencia = '[]'; nueva.acuerdos = '[]'; nueva.compromisos = '[]'; nueva.creado = ahora; nueva.actualizado = ahora; nueva.por = 'admin'; t.agregar(nueva); }
  var x = t.filas().filter(function (y) { return y.id === r.id; })[0];
  return { reunion: reunionPublica(x), avisos: avisos };
}

function reunionResultado(q, b) {
  var t = tabla('reuniones'), x = t.filas().filter(function (y) { return y.id === String(b.id || ''); })[0];
  if (!x) throw err('No encontré esa reunión', 404);
  var r = reunionPublica(x), auds = auditoresLista(false);
  var asis = (Array.isArray(b.asistencia) ? b.asistencia : r.participantes.map(function (p) { return { nombre: p.nombre, correo: p.correo, asistio: false }; }))
    .map(function (a) { return { nombre: texto(a && a.nombre, 80), correo: texto(a && a.correo, 80), auditor_id: texto(a && a.auditor_id, 20), asistio: !!(a && a.asistio) }; }).slice(0, 80);
  x.asistencia = JSON.stringify(asis);
  x.acuerdos = JSON.stringify(listaTextos(b.acuerdos, 30, 400));
  x.compromisos = JSON.stringify(limpiarCompromisos(b.compromisos, auds));
  if (b.notas !== undefined) x.notas = texto(b.notas, 3000);
  x.estado = 'realizada'; x.actualizado = new Date().toISOString();
  t.actualizar(x);
  var r2 = reunionPublica(x), avisos = [];
  if (b.acta !== false) { try { actaResultado(r2, x.acta_id); } catch (e) { avisos.push('Acta: ' + e.message); } }
  if (x.evento_id) { try { var ev = calendario().getEventById(x.evento_id); if (ev && !/^✔ /.test(ev.getTitle())) ev.setTitle('✔ ' + ev.getTitle()); } catch (e) { /* sin evento */ } }
  return { reunion: r2, avisos: avisos };
}

function reunionCancelar(b) {
  var t = tabla('reuniones'), x = t.filas().filter(function (y) { return y.id === String(b.id || ''); })[0];
  if (!x) throw err('No encontré esa reunión', 404);
  x.estado = 'cancelada'; x.actualizado = new Date().toISOString(); t.actualizar(x);
  if (x.evento_id) { try { var ev = calendario().getEventById(x.evento_id); if (ev && !/^✖ /.test(ev.getTitle())) ev.setTitle('✖ ' + ev.getTitle().replace(/^✔ /, '')); } catch (e) { /* sin evento */ } }
  return { reunion: reunionPublica(x) };
}

// «Proponer con Arrego»: objetivos, metas, mejoras y agenda con los datos del último mes
function reunionPropuestaReglas(t, c) {
  var r = t.resumen, obj = ['Revisar los resultados de las auditorías de despacho del ' + (t.periodo.desde || 'inicio') + ' a hoy (' + r.registros + ' formatos).'];
  t.diagnostico.filter(function (x) { return x.nivel === 'alto'; }).slice(0, 3).forEach(function (x) { obj.push('Definir acciones para: ' + x.texto.replace(/\.$/, '') + '.'); });
  obj.push('Acordar compromisos con responsable y fecha para la próxima semana.');
  var metas = [];
  [['conformidad', 'Conformidad en muelle', METAS.conformidad, '%'], ['exactitud', 'Exactitud por conteo ciego', METAS.exactitud, '%'], ['vehiculosAptos', 'Vehículos aptos', METAS.aptos, '%'], ['notaPromedio', 'Nota mensual promedio', METAS.nota, ''], ['tareasCumplimiento', 'Cumplimiento de tareas', METAS.tareas, '%']].forEach(function (m) {
    var v = r[m[0]];
    metas.push({ meta: (v !== null && v < m[2] ? 'Llevar ' : 'Mantener ') + m[1].toLowerCase() + ' en ≥ ' + m[2] + m[3], indicador: m[1], valor: '≥ ' + m[2] + m[3], actual: v === null ? '' : String(v) + m[3] });
  });
  metas.sort(function (a, b) { return (/^Llevar/.test(b.meta) ? 1 : 0) - (/^Llevar/.test(a.meta) ? 1 : 0); });
  metas.push({ meta: 'Cero reclamos críticos de tienda', indicador: 'Reclamos críticos', valor: '0', actual: String(r.criticos) });
  if (c && c.resumen.total) metas.push({ meta: 'Subir la efectividad de detección de la auditoría', indicador: 'Reclamos detectados / auditados', valor: '≥ ' + METAS_CRUCE.efectividad + '%', actual: c.resumen.efectividad === null ? '' : c.resumen.efectividad + '%' });
  var mej = [];
  t.pareto.slice(0, 3).forEach(function (p) { mej.push('Reforzar en la charla de inicio de turno «' + p.item + '» (' + p.n + ' hallazgos) y revisarlo primero en el chequeo en muelle.'); });
  t.diagnostico.filter(function (x) { return x.nivel !== 'bien'; }).slice(0, 3).forEach(function (x) { if (mej.indexOf(x.accion) < 0) mej.push(x.accion); });
  if (c && c.resumen.no_detectados) mej.push('Calibrar a los auditores con reclamos que pasaron la auditoría como conformes (' + c.resumen.no_detectados + ').');
  if (c && c.resumen.no_auditados) mej.push('Aumentar el muestreo en las rutas con reclamos sin auditoría (' + c.resumen.no_auditados + ').');
  if (!mej.length) mej.push('Mantener el muestreo aleatorio de 3 a 5 pallets por auditor y la evaluación mensual.');
  var agenda = ['Bienvenida y objetivo de la reunión (5 min)', 'Indicadores de la semana contra la meta (10 min)', 'Pareto de hallazgos y reincidencias (10 min)', 'Reclamos de tiendas y cruce con las auditorías (10 min)', 'Mejoras propuestas para la operación (10 min)', 'Compromisos: qué, responsable y fecha (10 min)', 'Cierre (5 min)'];
  return { objetivos: obj.slice(0, 6), metas: metas.slice(0, 7), mejoras: mej.slice(0, 7), agenda: agenda };
}
function reunionProponer(q, b) {
  var d = datosTablero(), desde = sumarDias(hoyCol(), -30), t = armarTablero(d, { desde: desde });
  var recl = reclamacionesLista({ desde: desde }), c = recl.length ? cruzar(d, recl, { ventana: 3 }) : null;
  var base = reunionPropuestaReglas(t, c), modelo = 'reglas';
  var ia = iaRedactar(q, 'Propón para una REUNIÓN DE SEGUIMIENTO de auditorías de despacho ' + (b.tema ? 'sobre «' + texto(b.tema, 200) + '» ' : '') + 'los objetivos (3 a 5), metas medibles (con indicador y valor objetivo), mejoras en pro de la operación (4 a 6, concretas) y la agenda con minutos. Responde SOLO con JSON: {"objetivos":["…"],"metas":[{"meta":"…","indicador":"…","valor":"…"}],"mejoras":["…"],"agenda":["… (10 min)"]}. Usa solo los datos dados.',
    hechosDe(t, d, '') + (c ? '\nCruce de reclamaciones: ' + JSON.stringify(c.resumen) : '') + '\nPropuesta por reglas (puedes mejorarla): ' + JSON.stringify(base), 1200);
  if (ia) {
    var j = jsonDeTexto(ia.texto), o = listaTextos(j.objetivos, 8), m = limpiarMetas(j.metas), me = listaTextos(j.mejoras, 10), ag = listaTextos(j.agenda, 12);
    if (o.length && (m.length || me.length)) { base = { objetivos: o, metas: m.length ? m : base.metas, mejoras: me.length ? me : base.mejoras, agenda: ag.length ? ag : base.agenda }; modelo = ia.modelo; }
    else modelo = 'reglas (la IA no devolvió el JSON)';
  }
  base.modelo = modelo;
  return base;
}

function reunionesLista(b) {
  return tabla('reuniones').filas().map(reunionPublica).sort(function (a, c) { return String(c.fecha + c.hora).localeCompare(String(a.fecha + a.hora)); }).slice(0, Math.min(300, Number((b || {}).max) || 120));
}

// Una línea en el despachador de Codigo.gs (solo administrador)
function reunionesAccion(q, a, b) {
  if (a === 'reunion_guardar') return conCandado(function () { return reunionGuardar(q, b); });
  if (a === 'reunion_resultado') return conCandado(function () { return reunionResultado(q, b); });
  if (a === 'reunion_cancelar') return conCandado(function () { return reunionCancelar(b); });
  if (a === 'reunion_proponer') return reunionProponer(q, b);
  if (a === 'reuniones_lista') return { reuniones: reunionesLista(b), hoy: hoyCol() };
  throw err('Acción desconocida: ' + a, 400);
}
