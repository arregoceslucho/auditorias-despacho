// Registros: cada formato lleno queda en la carpeta del auditor (PDF con nombre y SAP + datos + fotos).

var MAX_FOTO = 1500000; // 1,5 MB por foto (la app ya las comprime a ~200–400 KB)

function fotoSubir(q, b) {
  var a = q.auditor;
  if (!a) throw err('Elige el auditor', 400);
  var datos = String(b.base64 || '').replace(/^data:image\/\w+;base64,/, '');
  if (!/^[A-Za-z0-9+\/=]+$/.test(datos) || datos.length < 100) throw err('La foto no llegó bien', 400);
  var bytes = Utilities.base64Decode(datos);
  if (bytes.length > MAX_FOTO) throw err('La foto pesa más de 1,5 MB: la app debe comprimirla', 413);
  // Evidencia del formato (Evidencia.gs): va a auditor › mes del formato › Evidencias; las demás fotos a › fotos
  var esEvidencia = b.carpeta === 'Evidencias', mesF = /^\d{4}-\d{2}/.test(String(b.fecha || '')) ? mesDe(b.fecha) : mesDe(hoyCol());
  var c = subcarpeta(subcarpeta(carpetaAuditor(a), esEvidencia ? mesF : mesDe(hoyCol())), esEvidencia ? 'Evidencias' : 'fotos');
  var nombre = texto(b.nombre, 60).replace(/[^\w.\- ]+/g, '') || ('foto-' + Date.now() + '.jpg');
  var f = c.createFile(Utilities.newBlob(bytes, 'image/jpeg', nombre));
  return { id: f.getId(), bytes: bytes.length };
}

function registroGuardar(q, b) {
  var a = q.auditor;
  if (!a) throw err('Elige el auditor', 400);
  var fid = String(b.formato || ''), def = formato(fid);
  if (!def) throw err('Formato desconocido', 400);
  var d = b.datos || {};
  if (typeof d !== 'object') throw err('Datos inválidos', 400);
  // Lo que se llena solo no se puede cambiar desde fuera
  d.auditor = a.nombre; d.sap = a.sap;
  d.evidencias = limpiarEvidencias(d.evidencias); // fotos y videos de la sección «Evidencia» (formatos.js)
  var faltan = validar(fid, d);
  if (faltan.length) throw err('Falta: ' + faltan.slice(0, 4).join('; '), 400);
  // Reintento de la app (sin señal): el mismo cliente_id no se guarda dos veces
  var cid = texto(b.cliente_id, 40), t = tabla('registros');
  if (cid) { var ya = t.filas().filter(function (r) { return r.cliente_id === cid; })[0]; if (ya) return { registro: limpiarRegistro(ya), repetido: true }; }

  var m = calcular(fid, d);
  var fecha = String(d.fecha || (d.periodo ? d.periodo + '-01' : '') || hoyCol()).slice(0, 10);
  var id = 'R' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-' + aleatorio(5);
  var carpeta = subcarpeta(carpetaAuditor(a), mesDe(fecha));
  var fotosIds = recogerFotos(d);
  var fotos = {};
  fotosIds.forEach(function (fid2) {
    try { var bl = DriveApp.getFileById(fid2).getBlob(); fotos[fid2] = 'data:image/jpeg;base64,' + Utilities.base64Encode(bl.getBytes()); } catch (x) { /* foto no encontrada */ }
  });
  var reg = { id: id, creado: new Date().toISOString() };
  var html = htmlImpresion(fid, d, { auditor: a, registro: reg, fotos: fotos });
  var nombre = nombreArchivo(fid, d, a);
  var pdf = carpeta.createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
  var datosArchivo = carpeta.createFile(Utilities.newBlob(JSON.stringify({ formato: fid, datos: d, metricas: m, auditor: publico(a), id: id }), 'application/json', nombre.replace(/\.pdf$/, '.json')));
  var fila = { id: id, tarea_id: texto(b.tarea_id, 20), auditor_id: a.id, formato: fid, fecha: fecha, resumen: m.resumen, metricas: JSON.stringify(recortar(m)),
    datos_id: datosArchivo.getId(), pdf_id: pdf.getId(), pdf_url: 'https://drive.google.com/file/d/' + pdf.getId() + '/view', fotos: JSON.stringify(fotosIds), creado: reg.creado, por: q.admin ? 'admin' : 'auditor', cliente_id: cid, escaneo_id: /^[\w-]{20,}$/.test(String(d.foto_escaneo || '')) ? d.foto_escaneo : '' };
  t.agregar(fila);
  if (fila.tarea_id) marcarTarea(fila.tarea_id, a.id, fid, id);
  var avisos = avisosRegistro(a, fila, m, pdf);
  return { registro: limpiarRegistro(fila), metricas: m, avisos: avisos };
}

function recogerFotos(d) {
  var ids = [];
  var mirar = function (v) { if (typeof v === 'string' && /^[\w-]{20,}$/.test(v) && !/^R\d/.test(v)) ids.push(v); };
  Object.keys(d).forEach(function (k) { if (/^foto/.test(k)) mirar(d[k]); });
  (d.pallets || []).forEach(function (p) { (p.items || []).forEach(function (it) { mirar(it.foto); }); });
  return ids.slice(0, 30);
}

function recortar(m) {
  var x = JSON.parse(JSON.stringify(m));
  if (x.hallazgos) { x.hallazgos = x.hallazgos.slice(0, 40).map(function (h) { return { item: texto(h.item, 120), texto: texto(h.texto, 240), critico: !!h.critico }; }); }
  return x;
}

function marcarTarea(tid, aid, fid, rid) {
  var t = tabla('tareas'), x = t.filas().filter(function (y) { return y.id === tid && y.auditor_id === aid; })[0];
  if (!x) return;
  var hechos = json(x.hechos, {}), fs = json(x.formatos, []);
  hechos[fid] = rid;
  x.hechos = JSON.stringify(hechos);
  x.estado = fs.every(function (f) { return hechos[f]; }) ? 'completa' : 'en curso';
  x.actualizado = new Date().toISOString();
  t.actualizar(x);
  if (x.estado === 'completa') eventoMarcar(x, 'completa');
}

function limpiarRegistro(r) {
  return { id: r.id, tarea_id: r.tarea_id, auditor_id: r.auditor_id, formato: r.formato, fecha: String(r.fecha).slice(0, 10), resumen: r.resumen,
    metricas: json(r.metricas, {}), pdf_url: r.pdf_url, creado: r.creado, por: r.por };
}

function registrosLista(b) {
  var l = tabla('registros').filas().map(limpiarRegistro);
  if (b.desde) l = l.filter(function (r) { return r.fecha >= b.desde; });
  if (b.hasta) l = l.filter(function (r) { return r.fecha <= b.hasta; });
  if (b.auditor_id) l = l.filter(function (r) { return r.auditor_id === b.auditor_id; });
  if (b.formato) l = l.filter(function (r) { return r.formato === b.formato; });
  return l.sort(function (x, y) { return String(y.creado).localeCompare(String(x.creado)); }).slice(0, Math.min(5000, Number(b.max) || 2000));
}
function registrosDe(aid, max) { return registrosLista({ auditor_id: aid, max: max || 60 }); }

function registroVer(q, b) {
  var r = tabla('registros').filas().filter(function (x) { return x.id === String(b.id || ''); })[0];
  if (!r) throw err('No encontré ese registro', 404);
  if (!q.admin && (!q.auditor || q.auditor.id !== r.auditor_id)) throw err('Ese registro no es tuyo', 403);
  var datos = null;
  try { datos = JSON.parse(DriveApp.getFileById(r.datos_id).getBlob().getDataAsString()); } catch (x) { /* sin datos */ }
  return { registro: limpiarRegistro(r), datos: datos && datos.datos };
}

function mesDe(f) { return String(f || hoyCol()).slice(0, 7); }

// ---------------------------------------------------------------- tablero
function datosTablero() {
  return { registros: tabla('registros').filas().map(limpiarRegistro), auditores: auditoresLista(false), tareas: tareasLista({}) };
}
function tableroNube(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  return { tablero: t };
}
function tableroPdf(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  var html = htmlTablero(t, 'Tablero de auditorías de despacho');
  if (b.analisis) html = html.replace('</body>', '<h2>Análisis de Arrego</h2><div style="white-space:pre-wrap">' + String(b.analisis).slice(0, 8000).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</div></body>');
  var nombre = 'Tablero ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || hoyCol()) + (t.periodo.nave ? ' ' + t.periodo.nave : '') + '.pdf';
  var f = subcarpeta(carpetaRaiz(), 'Tableros').createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
  return { pdf_url: 'https://drive.google.com/file/d/' + f.getId() + '/view', nombre: nombre };
}
function exportarDatos(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  var regs = d.registros.filter(function (r) { return (!b.desde || r.fecha >= b.desde) && (!b.hasta || r.fecha <= b.hasta); });
  return { hojas: hojasExcel(t, regs, d.auditores) };
}

// ---------------------------------------------------------------- APK (la sube GitHub; la app la busca)
function apkSubir(b) {
  var pr = PropertiesService.getScriptProperties(), clave = pr.getProperty('SUBIR_APK');
  if (!clave || String(b.clave || '') !== clave) throw err('No autorizado', 401);
  var datos = Utilities.base64Decode(String(b.base64 || ''));
  if (datos.length < 100000) throw err('APK muy pequeña', 400);
  var c = subcarpeta(carpetaRaiz(), 'APK');
  var nombre = 'auditorias-despacho-' + texto(b.version, 20).replace(/[^\d.]/g, '') + '.apk';
  var f = c.createFile(Utilities.newBlob(datos, 'application/vnd.android.package-archive', nombre));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  pr.setProperty('APK_ULTIMA', JSON.stringify({ version: texto(b.version, 20), codigo: Number(b.codigo) || 0, id: f.getId(), url: 'https://drive.google.com/uc?export=download&id=' + f.getId(), fecha: new Date().toISOString() }));
  return { ok: true, id: f.getId() };
}
function apkUltima() { return json(PropertiesService.getScriptProperties().getProperty('APK_ULTIMA'), {}); }
