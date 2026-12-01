// Evidencia: videos cortos de la sección «Evidencia» (todos los formatos) subidos POR PARTES, porque Apps Script
// recibe a lo sumo ≈ 50 MB por petición y cada ejecución dura máximo 6 minutos. Las fotos de la evidencia siguen
// por «foto_subir» (con carpeta: 'Evidencias'). Lo usa la app desde movil/js/evidencia.js.
//
//   evidencia_inicio { subida, nombre, bytes, tipo, duracion, fecha } → { subida, partes, parte_b64, recibidas: [n…], final? }
//        Crea el registro temporal (o lo retoma si la subida se cortó: dice qué partes ya llegaron).
//   evidencia_parte  { subida, n, base64 } → { n, recibidas, partes }
//        Cada parte = 4 MB de texto base64 (3 MB exactos del video) guardada en Drive como archivo temporal.
//   evidencia_fin    { subida } → { id, url, bytes, nombre }
//        Une las partes (los textos base64 se pegan uno tras otro porque cada parte es múltiplo de 3 bytes),
//        crea el video final en la carpeta del auditor › mes › Evidencias y anota el resultado (repetir no duplica).
//
// NADA SE BORRA: las partes temporales quedan en «Evidencias (temporal)». Se pueden limpiar a mano en Drive
// solo con autorización del dueño.

var EVI_MAX_BYTES = 20 * 1024 * 1024; // 20 MB por video (la app ya los comprime a ≈ 2–3 MB)
var EVI_MAX_SEG = 30;                 // 30 segundos por video
var EVI_PARTE_B64 = 4 * 1024 * 1024;  // 4 MB de base64 por parte = 3 MB del video (múltiplo de 3: se pegan sin romperse)
var EVI_TEMPORAL = 'Evidencias (temporal)';

function evidenciaAccion(q, accion, b) {
  var a = q.auditor;
  if (!a) throw err('Elige el auditor', 400);
  var subida = String(b.subida || '');
  if (!/^[\w-]{8,40}$/.test(subida)) throw err('Falta el código de la subida del video', 400);
  if (accion === 'evidencia_inicio') return eviInicio(a, subida, b);
  if (accion === 'evidencia_parte') return eviParte(a, subida, b);
  if (accion === 'evidencia_fin') return conCandado(function () { return eviFin(a, subida); });
  throw err('Acción desconocida: ' + accion, 400);
}

// Carpeta temporal de UNA subida (va con el id del auditor: nadie más la puede tocar)
function eviCarpeta(a, subida, crear) {
  var tmp = subcarpeta(carpetaRaiz(), EVI_TEMPORAL), nombre = String(a.id) + '_' + subida;
  var it = tmp.getFoldersByName(nombre);
  if (it.hasNext()) return it.next();
  return crear ? tmp.createFolder(nombre) : null;
}
function eviArchivo(c, nombre) { var it = c.getFilesByName(nombre); return it.hasNext() ? it.next() : null; }
function eviJson(c, nombre) { var f = eviArchivo(c, nombre); return f ? JSON.parse(f.getBlob().getDataAsString()) : null; }
function eviNombreParte(n) { return 'parte-' + ('000' + n).slice(-3) + '.b64'; }
function eviRecibidas(c, total) { var r = []; for (var i = 0; i < total; i++) if (eviArchivo(c, eviNombreParte(i))) r.push(i); return r; }
function eviLargoB64(bytes) { return Math.ceil(bytes / 3) * 4; }
function eviExtension(tipo) { return /webm/.test(tipo) ? '.webm' : /3gp/.test(tipo) ? '.3gp' : /quicktime/.test(tipo) ? '.mov' : /matroska/.test(tipo) ? '.mkv' : '.mp4'; }
function eviNombre(nombre, tipo) {
  var n = texto(nombre, 90).replace(/\.[A-Za-z0-9]{2,5}$/, '').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, ' ').trim() || ('Evidencia ' + Date.now());
  return n + eviExtension(tipo);
}

function eviInicio(a, subida, b) {
  var bytes = Math.floor(Number(b.bytes) || 0), dur = Number(b.duracion) || 0;
  var tipo = String(b.tipo || '').split(';')[0].trim().toLowerCase();
  if (!(bytes > 0)) throw err('El video está vacío', 400);
  if (bytes > EVI_MAX_BYTES) throw err('El video pesa más de 20 MB: grábalo más corto (máximo 30 segundos)', 413);
  if (dur > EVI_MAX_SEG + 1) throw err('El video dura más de 30 segundos', 400);
  if (!/^video\/[\w.+-]{2,30}$/.test(tipo)) throw err('Ese archivo no es un video', 400);
  var c = eviCarpeta(a, subida, false);
  if (c) { // reanudar: la subida ya existía
    var m = eviJson(c, 'subida.json');
    if (!m) throw err('La subida quedó a medias: vuelve a intentar', 409);
    if (m.bytes !== bytes) throw err('El video cambió: se empieza una subida nueva', 409);
    var listo = eviJson(c, 'final.json');
    if (listo) return { subida: subida, partes: m.partes, parte_b64: EVI_PARTE_B64, recibidas: [], final: listo };
    return { subida: subida, partes: m.partes, parte_b64: EVI_PARTE_B64, recibidas: eviRecibidas(c, m.partes), reanudada: true };
  }
  c = eviCarpeta(a, subida, true);
  var meta = { subida: subida, auditor_id: a.id, nombre: eviNombre(b.nombre, tipo), tipo: tipo, bytes: bytes,
    partes: Math.max(1, Math.ceil(eviLargoB64(bytes) / EVI_PARTE_B64)), duracion: Math.round(dur * 10) / 10,
    fecha: /^\d{4}-\d{2}-\d{2}/.test(String(b.fecha || '')) ? String(b.fecha).slice(0, 10) : hoyCol(), creado: new Date().toISOString() };
  c.createFile(Utilities.newBlob(JSON.stringify(meta), 'application/json', 'subida.json'));
  return { subida: subida, partes: meta.partes, parte_b64: EVI_PARTE_B64, recibidas: [] };
}

function eviParte(a, subida, b) {
  var c = eviCarpeta(a, subida, false);
  if (!c) throw err('No encontré esa subida: vuelve a empezarla', 404);
  var m = eviJson(c, 'subida.json');
  if (!m) throw err('La subida quedó a medias: vuelve a intentar', 409);
  var n = Math.floor(Number(b.n));
  if (!(n >= 0 && n < m.partes)) throw err('Parte fuera de rango', 400);
  var d = String(b.base64 || '');
  var esperado = n === m.partes - 1 ? eviLargoB64(m.bytes) - n * EVI_PARTE_B64 : EVI_PARTE_B64;
  if (d.length !== esperado || !/^[A-Za-z0-9+\/]+={0,2}$/.test(d) || (n < m.partes - 1 && d.indexOf('=') >= 0)) throw err('La parte ' + (n + 1) + ' de ' + m.partes + ' no llegó completa', 400);
  if (!eviArchivo(c, eviNombreParte(n))) c.createFile(Utilities.newBlob(d, 'text/plain', eviNombreParte(n))); // repetida: no se duplica
  return { n: n, recibidas: eviRecibidas(c, m.partes).length, partes: m.partes };
}

function eviFin(a, subida) {
  var c = eviCarpeta(a, subida, false);
  if (!c) throw err('No encontré esa subida: vuelve a empezarla', 404);
  var listo = eviJson(c, 'final.json');
  if (listo) return listo; // reintento: ya estaba unido
  var m = eviJson(c, 'subida.json');
  if (!m) throw err('La subida quedó a medias: vuelve a intentar', 409);
  var trozos = [];
  for (var i = 0; i < m.partes; i++) {
    var f = eviArchivo(c, eviNombreParte(i));
    if (!f) throw err('Falta la parte ' + (i + 1) + ' de ' + m.partes + ' del video: se reanuda la subida', 409);
    trozos.push(f.getBlob().getDataAsString());
  }
  var bytes = Utilities.base64Decode(trozos.join(''));
  trozos = null;
  if (bytes.length !== m.bytes) throw err('El video llegó incompleto (' + bytes.length + ' de ' + m.bytes + ' bytes): se sube de nuevo', 409);
  var destino = subcarpeta(subcarpeta(carpetaAuditor(a), mesDe(m.fecha)), 'Evidencias');
  var video = destino.createFile(Utilities.newBlob(bytes, m.tipo, m.nombre));
  var r = { id: video.getId(), url: 'https://drive.google.com/file/d/' + video.getId() + '/view', bytes: bytes.length, nombre: m.nombre, duracion: m.duracion };
  c.createFile(Utilities.newBlob(JSON.stringify(r), 'application/json', 'final.json'));
  return r;
}
