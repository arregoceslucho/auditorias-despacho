// =====================================================================================
//  NUBE · Seguimiento de Auditorías de Despacho (CEDI)
//  Apps Script publicado como app web: «Ejecutar como: Yo» · «Acceso: Cualquier persona».
//  Guarda todo en el Drive de esta cuenta: libro de datos, carpeta por auditor (PDF de cada
//  formato con nombre y SAP, fotos comprimidas) y la biblioteca del agente Arrego.
//  Nada se borra: los auditores se desactivan, las tareas se cierran.
//
//  Propiedades del script (Configuración del proyecto → Propiedades del script):
//    ADMIN_CLAVE   clave del administrador (si no está, «inicializar» crea una y la muestra en el registro)
//    GEMINI_KEY    llave de Gemini («AQ.…» o «AIza…»)            [opcional, para Arrego con IA]
//    GROQ_KEY      llave de Groq («gsk_…»)                       [opcional, respaldo de la IA]
//    PAGINA_URL    página pública de la app para los enlaces de WhatsApp (se puede poner desde la app)
//    SUBIR_APK     clave para que GitHub suba la APK nueva        [opcional]
// =====================================================================================

var VERSION_NUBE = '1.1.0';
var CARPETA_RAIZ = 'Auditorías de despacho (no borrar)';
var LIBRO = 'Auditorías de despacho - datos (no borrar)';
var TZ = 'America/Bogota';
var PAGINA_POR_DEFECTO = 'https://arregoceslucho.github.io/auditorias-despacho/';

var TABLAS = {
  auditores: ['id', 'nombre', 'sap', 'cedula', 'nave', 'turno', 'telefono', 'token', 'activo', 'carpeta_id', 'creado', 'actualizado', 'correo', 'quitado'],
  tareas: ['id', 'auditor_id', 'formatos', 'titulo', 'nota', 'vence', 'estado', 'hechos', 'creado', 'por', 'actualizado', 'evento_id'],
  registros: ['id', 'tarea_id', 'auditor_id', 'formato', 'fecha', 'resumen', 'metricas', 'datos_id', 'pdf_id', 'pdf_url', 'fotos', 'creado', 'por', 'cliente_id', 'escaneo_id'],
  lecciones: ['fecha', 'quien', 'pregunta', 'respuesta', 'util'],
  plantillas: ['id', 'codigo', 'titulo', 'definicion', 'version', 'activo', 'creado', 'actualizado', 'por', 'foto_id'],
};

// ---------------------------------------------------------------- arranque
function inicializar() {
  var pr = PropertiesService.getScriptProperties();
  if (!pr.getProperty('SECRETO')) pr.setProperty('SECRETO', Utilities.getUuid() + Utilities.getUuid());
  if (!pr.getProperty('ADMIN_CLAVE')) pr.setProperty('ADMIN_CLAVE', 'AUD-' + aleatorio(4) + '-' + aleatorio(4));
  libro(); carpetaRaiz(); carpetaBiblioteca(true);
  Logger.log('Libro de datos: ' + libro().getUrl());
  Logger.log('Carpeta en Drive: ' + carpetaRaiz().getUrl());
  Logger.log('Clave del administrador: ' + pr.getProperty('ADMIN_CLAVE') + '  (cámbiala en Propiedades del script si quieres)');
  return 'listo';
}

function doGet() {
  return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width"><h3>Nube de Auditorías de Despacho</h3><p>Funcionando (versión ' + VERSION_NUBE + '). Esta dirección la usa la app.</p>')
    .setTitle('Auditorías de despacho');
}

function doPost(e) {
  var b;
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return salida({ error: 'Petición inválida', estado: 400 }); }
  try { return salida(atender(b)); }
  catch (x) { return salida({ error: String(x.message || x), estado: x.estado || 500 }); }
}

// ---------------------------------------------------------------- enrutador
function atender(b) {
  var a = String(b.accion || '');
  if (a === 'ping') return { ok: true, version: VERSION_NUBE, formatos: VERSION_FORMATOS, ia: iaConfigurada() };
  if (a === 'entrar_admin') return entrarAdmin(b);
  if (a === 'apk_subir') return apkSubir(b);
  if (a === 'apk_ultima') return apkUltima();

  // Auditor (con su enlace) o administrador
  var q = quienEs(b);
  cargarPlantillas(); // formatos personalizados (hoja «plantillas») para validar, PDF, tablero y escáner
  if (a === 'plantillas_lista') return plantillasLista(q);
  if (a === 'yo') return yo(q);
  if (a === 'foto_subir') return fotoSubir(q, b);
  if (/^evidencia_/.test(a)) return evidenciaAccion(q, a, b); // videos de la sección «Evidencia» por partes (Evidencia.gs)
  if (a === 'registro_guardar') return conCandado(function () { var rg = registroGuardar(q, b); if (rg && rg.registro && !rg.repetido) aprenderCatalogos(String(b.formato || ''), b.datos, q.admin ? 'admin' : 'auditor'); return rg; }); // las listas desplegables aprenden (Catalogos.gs)
  if (/^catalogo/.test(a)) return catalogosAccion(q, a, b); // listas desplegables: «catalogos» (todos) y «catalogo_guardar» (admin)
  if (a === 'mis_registros') return { registros: registrosDe(q.auditor ? q.auditor.id : String(b.auditor_id || ''), 60) };
  if (a === 'registro') return registroVer(q, b);
  if (a === 'agente') return agente(q, b);
  if (/^agente_/.test(a)) return agenteAccion(q, a, b); // valorar 👍/👎, aprender, cronograma en Sheets, habilidades, lecciones (Habilidades.gs)
  if (a === 'escanear') return escanear(q, b);
  if (a === 'biblioteca_estado') return bibliotecaEstado();

  // Solo administrador
  if (!q.admin) throw err('Solo el administrador puede hacer esto', 403);
  if (a === 'auditores') return { auditores: auditoresLista(true) };
  if (a === 'auditor_guardar') return conCandado(function () { return auditorGuardar(b); });
  if (a === 'auditor_enlace') return conCandado(function () { return auditorEnlace(b); });
  if (a === 'auditor_quitar') return conCandado(function () { return auditorQuitar(b); });
  if (a === 'tareas') return { tareas: tareasLista(b) };
  if (a === 'tarea_crear') return conCandado(function () { return tareaCrear(b); });
  if (a === 'tarea_estado') return conCandado(function () { return tareaEstado(b); });
  if (a === 'registros') return { registros: registrosLista(b) };
  if (a === 'tablero') return tableroNube(b);
  if (a === 'tablero_pdf') return tableroPdf(b);
  if (a === 'tablero_correo') return tableroCorreo(b);
  if (a === 'tablero_hoja') return tableroHoja(b);
  if (a === 'informe_doc') return informeDoc(b);
  if (/^informes?_(generar|pdf|docs|hoja|correo|historial)$/.test(a)) return informesAccion(q, a, b); // pestaña Informes (Informes.gs)
  if (/^reunion(es)?_/.test(a)) return reunionesAccion(q, a, b); // pestaña Reuniones (Reuniones.gs)
  if (/^(reclamacion|cruce)/.test(a)) return cruceAccion(q, a, b); // pestaña Cruce (Cruce.gs)
  if (a === 'correo_enviar') return conCandado(function () { return correoEnviar(q, b); }); // «Enviar ahora por Gmail» (Correos.gs)
  if (a === 'plantillas') return plantillas();
  if (a === 'plantilla_desde_foto') return plantillaDesdeFoto(q, b);
  if (a === 'plantilla_guardar') return conCandado(function () { return plantillaGuardar(b); });
  if (a === 'plantilla_estado') return conCandado(function () { return plantillaEstado(b); });
  if (a === 'google') return googleConfig(b);
  if (a === 'exportar') return exportarDatos(b);
  if (a === 'config') return config(b);
  if (a === 'biblioteca_importar') return conCandado(function () { return importarBiblioteca(b.documentos || [], !!b.reemplazar, 'admin'); });
  if (a === 'biblioteca_github') return conCandado(function () { return bibliotecaDesdeGithub(); });
  if (a === 'biblioteca_listar') return { documentos: indiceBiblioteca().documentos.map(function (d) { return { nombre: d.nombre, titulo: d.titulo, bytes: d.bytes, actualizado: d.actualizado }; }) };
  throw err('Acción desconocida: ' + a, 400);
}

// ---------------------------------------------------------------- quién es
function entrarAdmin(b) {
  var pr = PropertiesService.getScriptProperties(), clave = pr.getProperty('ADMIN_CLAVE');
  if (!clave) throw err('La nube no está inicializada: ejecuta «inicializar» en el editor de Apps Script.', 503);
  var c = CacheService.getScriptCache(), k = 'fallos_admin', f = Number(c.get(k) || 0);
  if (f >= 8) throw err('Demasiados intentos. Espera 15 minutos.', 429);
  if (String(b.clave || '').trim() !== clave) { c.put(k, String(f + 1), 900); throw err('Clave incorrecta', 401); }
  var exp = Date.now() + 30 * 864e5;
  return { token: 'adm.' + exp + '.' + firma('adm.' + exp), expira: new Date(exp).toISOString(), pagina: pr.getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO };
}

function quienEs(b) {
  var t = String(b.token || '');
  if (/^adm\.\d+\./.test(t)) {
    var p = t.split('.'), exp = Number(p[1]);
    if (!(exp > Date.now()) || firma('adm.' + p[1]) !== p[2]) throw err('La sesión de administrador venció: vuelve a entrar con la clave.', 401);
    var aud = b.auditor_id ? auditorPorId(String(b.auditor_id)) : null;
    return { admin: true, auditor: aud, nombre: 'Administrador' };
  }
  if (t.length >= 20) {
    var a = auditorPorToken(t);
    if (!a) throw err('Este enlace ya no es válido. Pide uno nuevo al administrador.', 401);
    if (a.quitado) throw err('Este enlace ya no es válido: el administrador quitó este perfil.', 401);
    if (a.activo === false) throw err('Tu perfil está desactivado. Habla con el administrador.', 403);
    return { admin: false, auditor: a, nombre: a.nombre };
  }
  throw err('Falta el enlace o la clave', 401);
}

function yo(q) {
  var a = q.auditor;
  var tareas = a ? tareasLista({ auditor_id: a.id }).filter(function (t) { return t.estado !== 'cerrada'; }) : [];
  return { admin: q.admin, auditor: a ? publico(a) : null, tareas: tareas, registros: a ? registrosDe(a.id, 20) : [],
    pagina: PropertiesService.getScriptProperties().getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO, ia: iaConfigurada(), version: VERSION_NUBE };
}

// ---------------------------------------------------------------- auditores
function auditoresLista(conToken) {
  // Un auditor «quitado» (fecha en la columna quitado) cuenta como inactivo: no entra, no recibe tareas ni sale en las listas
  return tabla('auditores').filas().map(function (a) { a.quitado = a.quitado ? String(a.quitado) : ''; a.activo = a.activo !== false && a.activo !== 'false' && !a.quitado; return conToken ? a : publico(a); });
}
function publico(a) { return { id: a.id, nombre: a.nombre, sap: a.sap, cedula: a.cedula, nave: a.nave, turno: a.turno, telefono: a.telefono, correo: a.correo || '', activo: a.activo !== false && a.activo !== 'false' && !a.quitado, quitado: a.quitado ? String(a.quitado) : '' }; }
function auditorPorId(id) { return auditoresLista(true).filter(function (a) { return a.id === id; })[0] || null; }
function auditorPorToken(t) {
  var c = CacheService.getScriptCache(), id = c.get('tok_' + t);
  var lista = auditoresLista(true);
  var a = id ? lista.filter(function (x) { return x.id === id && x.token === t; })[0] : null;
  if (!a) a = lista.filter(function (x) { return x.token === t; })[0] || null;
  if (a) c.put('tok_' + t, a.id, 21600);
  return a;
}

function auditorGuardar(b) {
  var t = tabla('auditores'), d = b.auditor || {};
  var nombre = texto(d.nombre, 80).trim(), sap = texto(d.sap, 20).replace(/\D/g, '');
  if (nombre.length < 3) throw err('Escribe el nombre del auditor', 400);
  if (sap.length < 3) throw err('Escribe el código SAP (solo números)', 400);
  var lista = t.filas();
  var repetido = lista.filter(function (x) { return x.sap === sap && x.id !== d.id; })[0];
  if (repetido) throw err('Ya existe un auditor con el SAP ' + sap + ' (' + repetido.nombre + (repetido.quitado ? ', quitado: restáuralo en «Ver quitados»' : '') + ')', 409);
  var ahora = new Date().toISOString();
  var campos = { nombre: nombre, sap: sap, cedula: texto(d.cedula, 20), nave: texto(d.nave, 20), turno: texto(d.turno, 20),
    telefono: texto(d.telefono, 20).replace(/[^\d+]/g, ''), correo: /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(d.correo || '').trim()) ? String(d.correo).trim().slice(0, 80) : '', activo: d.activo === false ? false : true, actualizado: ahora };
  var a;
  if (d.id) {
    a = lista.filter(function (x) { return x.id === d.id; })[0];
    if (!a) throw err('No encontré ese auditor', 404);
    for (var k in campos) a[k] = campos[k];
    t.actualizar(a);
  } else {
    a = campos; a.id = 'A' + aleatorio(8); a.token = tokenNuevo(); a.creado = ahora;
    t.agregar(a);
  }
  a.carpeta_id = carpetaAuditor(a).getId();
  t.actualizar(a);
  return { auditor: a, enlace: enlaceDe(a) };
}

function auditorEnlace(b) {
  var t = tabla('auditores'), a = t.filas().filter(function (x) { return x.id === String(b.id || ''); })[0];
  if (!a) throw err('No encontré ese auditor', 404);
  if (a.quitado) throw err('Este auditor está quitado: restáuralo primero para enviarle un enlace', 409);
  if (b.nuevo) { CacheService.getScriptCache().remove('tok_' + a.token); a.token = tokenNuevo(); a.actualizado = new Date().toISOString(); t.actualizar(a); }
  return { auditor: a, enlace: enlaceDe(a) };
}

// Quitar (o restaurar) un auditor: NUNCA se borra la fila ni su carpeta. Queda la fecha en «quitado»;
// su enlace deja de servir y no sale en las listas ni en tareas nuevas, pero su historial, PDF y carpeta se conservan.
function auditorQuitar(b) {
  var t = tabla('auditores'), a = t.filas().filter(function (x) { return x.id === String(b.id || ''); })[0];
  if (!a) throw err('No encontré ese auditor', 404);
  var ahora = new Date().toISOString();
  if (b.restaurar) { a.quitado = ''; a.activo = true; }
  else { if (a.quitado) return { auditor: publico(a), ya: true }; a.quitado = ahora; }
  a.actualizado = ahora;
  try { CacheService.getScriptCache().remove('tok_' + a.token); } catch (x) { /* sin caché */ }
  t.actualizar(a);
  return { auditor: publico(a) };
}
function enlaceDe(a) {
  var p = PropertiesService.getScriptProperties().getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO;
  return p ? p.replace(/#.*$/, '') + '#a=' + a.token : '';
}

// ---------------------------------------------------------------- tareas
function tareasLista(b) {
  var l = tabla('tareas').filas().map(function (t) { t.formatos = json(t.formatos, []); t.hechos = json(t.hechos, {}); return t; });
  if (b && b.auditor_id) l = l.filter(function (t) { return t.auditor_id === b.auditor_id; });
  if (b && b.estado) l = l.filter(function (t) { return t.estado === b.estado; });
  return l.sort(function (x, y) { return String(y.creado).localeCompare(String(x.creado)); }).slice(0, 500);
}

function tareaCrear(b) {
  var ids = Array.isArray(b.auditores) ? b.auditores : [];
  // Formatos permitidos: los 5 fijos + los personalizados activos
  var permitidos = formatosDisponibles().map(function (f) { return f.id; });
  var fs = (Array.isArray(b.formatos) ? b.formatos : []).filter(function (f) { return permitidos.indexOf(f) >= 0; });
  if (!ids.length) throw err('Elige al menos un auditor', 400);
  if (!fs.length) throw err('Elige al menos un formato', 400);
  var lista = auditoresLista(true), t = tabla('tareas'), ahora = new Date().toISOString(), creadas = [];
  ids.forEach(function (id) {
    var a = lista.filter(function (x) { return x.id === id && x.activo; })[0];
    if (!a) return;
    var tarea = { id: 'T' + aleatorio(8), auditor_id: a.id, formatos: JSON.stringify(fs), titulo: texto(b.titulo, 100) || 'Formatos de auditoría', nota: texto(b.nota, 500),
      vence: /^\d{4}-\d{2}-\d{2}$/.test(String(b.vence || '')) ? b.vence : '', estado: 'pendiente', hechos: '{}', creado: ahora, por: 'admin', actualizado: ahora };
    tarea.formatos = fs;
    var aviso = '';
    if (b.calendario !== false) { try { tarea.evento_id = eventoTarea(tarea, a, !!b.invitar); } catch (x) { aviso = 'Calendar: ' + x.message; } }
    tarea.formatos = JSON.stringify(fs);
    t.agregar(tarea);
    tarea.formatos = fs; tarea.hechos = {}; if (aviso) tarea.aviso = aviso;
    creadas.push({ tarea: tarea, auditor: publico(a), enlace: enlaceDe(a), telefono: a.telefono });
  });
  if (!creadas.length) throw err('Ninguno de los auditores elegidos está activo', 400);
  return { creadas: creadas };
}

function tareaEstado(b) {
  var t = tabla('tareas'), x = t.filas().filter(function (y) { return y.id === String(b.id || ''); })[0];
  if (!x) throw err('No encontré esa tarea', 404);
  if (['pendiente', 'en curso', 'completa', 'cerrada'].indexOf(b.estado) < 0) throw err('Estado inválido', 400);
  x.estado = b.estado; x.actualizado = new Date().toISOString(); t.actualizar(x);
  eventoMarcar(x, b.estado);
  return { ok: true };
}

// ---------------------------------------------------------------- utilidades
function config(b) {
  var pr = PropertiesService.getScriptProperties();
  if (b.pagina !== undefined) {
    var p = String(b.pagina || '').trim();
    if (p && !/^https:\/\/[\w.-]+\.[a-z]{2,}(\/[\w.\-\/]*)?$/i.test(p)) throw err('La página debe ser una dirección https://', 400);
    pr.setProperty('PAGINA_URL', p);
  }
  return { pagina: pr.getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO, ia: iaConfigurada(), google: ajustesGoogle(), libro: libro().getUrl(), carpeta: carpetaRaiz().getUrl(), biblioteca: bibliotecaEstado() };
}
function iaConfigurada() { var pr = PropertiesService.getScriptProperties(); return { gemini: !!pr.getProperty('GEMINI_KEY'), groq: !!(pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY')) }; }

function firma(t) {
  var s = PropertiesService.getScriptProperties().getProperty('SECRETO');
  if (!s) throw err('La nube no está inicializada: ejecuta «inicializar».', 503);
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(t, s)).replace(/=+$/, '').slice(0, 32);
}
function aleatorio(n) {
  var letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now()), s = '';
  for (var i = 0; i < n; i++) s += letras.charAt(((b[i] + 256) % 256) % letras.length);
  return s;
}
function tokenNuevo() { return Utilities.base64EncodeWebSafe(Utilities.getUuid() + Utilities.getUuid()).replace(/[=_-]+/g, '').slice(0, 32); }
function conCandado(f) { var l = LockService.getScriptLock(); l.waitLock(25000); try { return f(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function texto(v, max) { return String(v === undefined || v === null ? '' : v).slice(0, max || 120); }
function json(v, def) { if (v && typeof v === 'object') return v; try { return JSON.parse(v); } catch (x) { return def; } }
function err(m, estado) { var e = new Error(m); e.estado = estado; return e; }
function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function hoyCol() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

// ---------------------------------------------------------------- libro y tablas
function libro() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('LIBRO_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (x) { /* se crea de nuevo */ } }
  var l = SpreadsheetApp.create(LIBRO);
  pr.setProperty('LIBRO_ID', l.getId());
  try { DriveApp.getFileById(l.getId()).moveTo(carpetaRaiz()); } catch (x) { /* queda en Mi unidad */ }
  return l;
}

function tabla(nombre) {
  var cols = TABLAS[nombre], l = libro(), h = l.getSheetByName(nombre);
  if (!h) { h = l.insertSheet(nombre); h.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold'); h.setFrozenRows(1); }
  else if (h.getLastColumn() < cols.length) h.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold'); // columnas nuevas de una versión nueva
  function aFila(o) { return cols.map(function (c) { var v = o[c]; if (v === undefined || v === null) return ''; if (typeof v === 'object') return JSON.stringify(v); return v; }); }
  return {
    filas: function () {
      var n = h.getLastRow();
      if (n < 2) return [];
      return h.getRange(2, 1, n - 1, cols.length).getValues().map(function (f, i) {
        var o = { _fila: i + 2 };
        cols.forEach(function (c, j) { o[c] = f[j] instanceof Date ? f[j].toISOString() : f[j]; });
        if (o.activo === 'false' || o.activo === false) o.activo = false;
        return o;
      }).filter(function (o) { return o.id || o.fecha; });
    },
    agregar: function (o) { h.getRange(h.getLastRow() + 1, 1, 1, cols.length).setValues([aFila(o)]); },
    actualizar: function (o) {
      var fila = o._fila;
      if (!fila) { var x = this.filas().filter(function (y) { return y.id === o.id; })[0]; fila = x && x._fila; }
      if (!fila) throw err('Fila no encontrada', 500);
      h.getRange(fila, 1, 1, cols.length).setValues([aFila(o)]);
    },
  };
}

// ---------------------------------------------------------------- carpetas
function carpetaRaiz() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* se busca o se crea */ } }
  var it = DriveApp.getFoldersByName(CARPETA_RAIZ);
  var c = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_RAIZ);
  pr.setProperty('CARPETA_ID', c.getId());
  return c;
}
function subcarpeta(padre, nombre) { var it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : padre.createFolder(nombre); }
function carpetaAuditor(a) {
  if (a.carpeta_id) { try { return DriveApp.getFolderById(a.carpeta_id); } catch (x) { /* se crea */ } }
  var nombre = String(a.sap) + ' - ' + String(a.nombre).replace(/[\\\/:*?"<>|]+/g, ' ').trim();
  return subcarpeta(subcarpeta(carpetaRaiz(), 'Auditores'), nombre);
}
