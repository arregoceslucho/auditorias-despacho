// =====================================================================================
//  CRUCE · reclamaciones de tiendas contra las auditorías hechas (pestaña «Cruce» del administrador)
//  1) Cargar reclamaciones: Excel/CSV (la app hace el mapeo de columnas), a mano o desde CORREOS
//     (.eml/.txt/.html/.msg adjuntos, texto pegado o búsqueda en Gmail de solo lectura). Arrego (Gemini/Groq)
//     lee el correo y saca las reclamaciones; sin IA, reglas y expresiones regulares. El administrador revisa
//     y guarda (tabla «reclamaciones»; el correo queda como archivo en Drive › Correos).
//  2) Cruce automático por tienda/ruta, fecha (ventana de ± días), SAP del artículo y pallet:
//     «auditado con hallazgo relacionado» · «auditado y conforme» (posible error después del despacho) · «no auditado».
//  3) Indicadores (tasa de reclamos auditados, efectividad de la auditoría) y análisis + respuesta de Arrego.
//  Nada se borra: una reclamación equivocada se marca «anulada».
// =====================================================================================

TABLAS.reclamaciones = ['id', 'fecha', 'tienda', 'ruta', 'sap', 'articulo', 'cantidad', 'tipo', 'pallet', 'observacion', 'origen', 'correo_id', 'correo_url', 'asunto', 'remitente', 'estado', 'clave', 'creado', 'por', 'actualizado'];
TABLAS.cruce_indice = ['id', 'fecha', 'auditor_id', 'formato', 'tienda', 'ruta', 'pallets', 'skus', 'placa', 'texto', 'indexado'];

var CLASES_CRUCE = {
  detectado: 'Auditado con hallazgo relacionado',
  conforme: 'Auditado y conforme (posible error después del despacho / transporte)',
  no_auditado: 'No auditado',
};
var METAS_CRUCE = { auditados: 80, efectividad: 90 }; // metas sugeridas (se pueden ajustar con el jefe)
var TIPOS_RECLAMO = [
  ['Faltante', /falt|no lleg|incomplet|menos unidades|no vino|no venia/],
  ['Sobrante', /sobra|de mas|demas|exceso/],
  ['Trocado', /troc|cambiad|equivocad|errad|otra referencia|referencia diferente/],
  ['Avería / aplastado', /aver|aplast|rot[oa]s?\b|danad|golpe|mojad|humed|derram|abollad/],
  ['Vencido / próximo a vencer', /venc|caduc|vida util|fefo|proximo a vencer/],
  ['Mal paletizado', /paletiz|mal arm|estiba mal|pallet (mal|caido|inclinado)|desarmad/],
];
// Palabras de los hallazgos que se relacionan con cada tipo de reclamo
var RELACION_TIPO = {
  'Faltante': /falt|cantidad|incomplet|conteo|diferencia|unidades|cajas/,
  'Sobrante': /sobr|cantidad|conteo|diferencia/,
  'Trocado': /troc|referencia|cambiad|equivocad|codigo|presentacion/,
  'Avería / aplastado': /aver|aplast|rot|dan|golpe|estado|empaque|humed|integridad/,
  'Vencido / próximo a vencer': /venc|fefo|vida util|fecha|lote/,
  'Mal paletizado': /paletiz|estiba|altura|vinipel|estab|arm|conformacion|pallet/,
  'Otro': /./,
};
var GENERICAS_LUGAR = ['tienda', 'ruta', 'cedi', 'ciudad', 'sede', 'punto', 'almacen', 'destino', 'calle', 'carrera', 'barrio', 'local', 'pedido', 'despacho'];

function normTxt(t) { return sinTildes(t).replace(/[^a-z0-9]+/g, ' ').trim(); }
function normCodigo(t) { return String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function fechaTxt(v) {
  var s = String(v === null || v === undefined ? '' : v).trim(), m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + dosDig(Number(m[2])) + '-' + dosDig(Number(m[3]));
  if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/))) { var y = Number(m[3]); if (y < 100) y += 2000; return y + '-' + dosDig(Number(m[2])) + '-' + dosDig(Number(m[1])); }
  if (/^\d{5}(\.\d+)?$/.test(s)) { var d = new Date(Date.UTC(1899, 11, 30) + Number(s) * 864e5); return d.toISOString().slice(0, 10); } // fecha de Excel
  var f = new Date(s); return s && !isNaN(f) ? Utilities.formatDate(f, TZ, 'yyyy-MM-dd') : '';
}
function tipoDe(t) { var s = sinTildes(t); for (var i = 0; i < TIPOS_RECLAMO.length; i++) if (TIPOS_RECLAMO[i][1].test(s)) return TIPOS_RECLAMO[i][0]; return ''; }
function tipoValido(t) { var l = TIPOS_RECLAMO.map(function (x) { return x[0]; }).concat(['Otro']); return l.indexOf(t) >= 0 ? t : (tipoDe(t) || 'Otro'); }

// Lleva una reclamación (de la IA, de Excel o escrita a mano) a la forma de la tabla
function limpiarReclamacion(r, def) {
  r = r || {}; def = def || {};
  var cant = String(r.cantidad === undefined || r.cantidad === null ? '' : r.cantidad).replace(',', '.').match(/-?\d+(\.\d+)?/);
  return { fecha: fechaTxt(r.fecha) || fechaTxt(def.fecha) || hoyCol(), tienda: texto(r.tienda || def.tienda, 80).trim(), ruta: texto(r.ruta || def.ruta, 40).trim(),
    sap: texto(String(r.sap === undefined || r.sap === null ? '' : r.sap).replace(/\.0+$/, ''), 30).trim(), articulo: texto(r.articulo || r.descripcion, 120).trim(), cantidad: cant ? Number(cant[0]) : '',
    tipo: tipoValido(r.tipo || def.tipo || ''), pallet: texto(r.pallet || r.lpn || def.pallet, 40).trim().toUpperCase(), observacion: texto(r.observacion || r.obs, 400).trim() };
}

// ---------------------------------------------------------------- leer correos: reglas (sin IA)
function extraerPorReglas(textoCorreo, meta) {
  meta = meta || {};
  var t = String(textoCorreo || '').replace(/\r/g, ''), lineas = t.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  var buscar = function (re) { var m = t.match(re); return m ? m[1].trim() : ''; };
  var cab = {
    tienda: buscar(/tienda\s*(?:n[°º.o]*\s*)?[:#\-]?\s*([^\n|;,.]{2,40})/i).replace(/\s+(ruta|sap|fecha|pallet|lpn)\b.*$/i, ''),
    ruta: buscar(/\bruta\s*[:#\-]?\s*([A-Za-z0-9\-]{1,15})/i),
    fecha: fechaTxt(buscar(/(?:fecha(?: de (?:despacho|entrega|recibo))?|despacho del|entregado el)\s*[:\-]?\s*(\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{1,4})/i)) || fechaTxt(buscar(/\b(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/)) || meta.fecha || '',
    pallet: buscar(/\b(?:lpn|pallet|estiba)\s*(?:n[°º.o]*)?\s*[:#\-]?\s*([A-Z0-9\-]{3,20})\b/i),
    tipo: tipoDe(t),
  };
  if (/^(de|del|el|la|las|los)$/i.test(cab.pallet)) cab.pallet = '';
  var reCodigo = /\b(?:sap|c[oó]d(?:igo)?|art(?:[ií]culo)?|material|sku|plu|ref(?:erencia)?)\.?\s*(?:n[°º.o]*)?\s*[:#\-]?\s*(\d{4,12})\b/i;
  var items = [];
  lineas.forEach(function (l) {
    var m = l.match(reCodigo) || (/\|/.test(l) || /\t/.test(l) ? l.match(/(?:^|[|\t]\s*)(\d{5,12})(?=\s*[|\t]|$)/) : null);
    if (!m) return;
    var cant = l.match(/(\d+(?:[.,]\d+)?)\s*(?:und|unds|unid(?:ades)?|un|cajas?|cjs?|kg|kilos?|paquetes?|pq|bolsas?|canastillas?)\b/i) || l.match(/cant(?:idad)?\.?\s*[:#\-]?\s*(\d+(?:[.,]\d+)?)/i);
    if (!cant && /[|\t]/.test(l)) { var celdas = l.split(/[|\t]/).map(function (c) { return c.trim(); }); var nums = celdas.filter(function (c) { return /^\d{1,4}([.,]\d+)?$/.test(c) && c !== m[1]; }); if (nums.length) cant = [null, nums[0]]; }
    var desc = l.replace(m[0], ' ').replace(/[|\t]/g, ' ').replace(/(\d+(?:[.,]\d+)?)\s*(?:und|unds|unid(?:ades)?|un|cajas?|cjs?|kg)\b/ig, ' ').replace(/\b(faltante|sobrante|trocado|averiado|vencido|cantidad|cant)\b[:\s]*/ig, ' ').replace(/\s+/g, ' ').replace(/^[\s:\-–]+|[\s:\-–]+$/g, '');
    var pal = l.match(/\b(?:lpn|pallet|estiba)\s*[:#\-]?\s*([A-Z0-9\-]{3,20})\b/i);
    items.push(limpiarReclamacion({ fecha: cab.fecha, tienda: cab.tienda, ruta: cab.ruta, sap: m[1], articulo: desc.slice(0, 120), cantidad: cant ? cant[1] : '', tipo: tipoDe(l) || cab.tipo, pallet: pal ? pal[1] : cab.pallet, observacion: l.slice(0, 300) }, meta));
  });
  if (!items.length && (cab.tipo || cab.tienda)) items.push(limpiarReclamacion({ fecha: cab.fecha, tienda: cab.tienda, ruta: cab.ruta, tipo: cab.tipo, pallet: cab.pallet, observacion: (meta.asunto ? meta.asunto + ': ' : '') + lineas.slice(0, 6).join(' ').slice(0, 380) }, meta));
  return items.slice(0, 60);
}

// ---------------------------------------------------------------- leer correos: Arrego con IA (respaldo: reglas)
function extraerReclamaciones(q, b) {
  var correos = (Array.isArray(b.correos) ? b.correos : []).slice(0, 10);
  if (!correos.length && b.texto) correos = [{ nombre: 'texto pegado', texto: b.texto }];
  if (!correos.length) throw err('Adjunta un correo o pega su texto', 400);
  var out = [];
  correos.forEach(function (c, i) {
    var txt = String(c.texto || '').slice(0, 15000);
    if (c.gmail_id && txt.length < 5) { try { var gm = gmailMensaje(String(c.gmail_id)); txt = gm.texto; c.asunto = c.asunto || gm.asunto; c.de = c.de || gm.de; c.fecha = c.fecha || gm.fecha; } catch (x) { /* sin texto */ } }
    if (txt.trim().length < 5) { out.push({ correo: i, nombre: c.nombre || '', reclamaciones: [], modelo: '', aviso: 'El correo no trae texto legible' }); return; }
    var meta = { fecha: fechaTxt(c.fecha), asunto: texto(c.asunto, 200) };
    var tipos = TIPOS_RECLAMO.map(function (x) { return x[0]; }).concat(['Otro']).join(' | ');
    var ia = iaRedactar(q, 'EXTRAER_RECLAMACIONES. Lee el correo de una tienda al CEDI y saca TODAS las reclamaciones (una por artículo o novedad). Responde SOLO con JSON, sin texto antes ni después: {"reclamaciones":[{"fecha":"AAAA-MM-DD (del despacho o del reclamo)","tienda":"","ruta":"","sap":"código del artículo","articulo":"descripción","cantidad":0,"tipo":"' + tipos + '","pallet":"LPN o pallet","observacion":"lo que dice la tienda, corto"}]}. Si un dato no está, déjalo vacío. No inventes.',
      'Asunto: ' + (c.asunto || '') + '\nDe: ' + (c.de || '') + '\nFecha del correo: ' + (meta.fecha || '') + '\n\n' + txt, 1500);
    var lista = [], modelo = 'reglas';
    if (ia) { var j = jsonDeTexto(ia.texto), l = Array.isArray(j) ? j : (j && Array.isArray(j.reclamaciones) ? j.reclamaciones : []); lista = l.slice(0, 60).map(function (r) { return limpiarReclamacion(r, meta); }).filter(function (r) { return r.tienda || r.sap || r.observacion; }); if (lista.length) modelo = ia.modelo; }
    if (!lista.length) { lista = extraerPorReglas(txt, meta); modelo = ia ? 'reglas (la IA no devolvió reclamaciones)' : 'reglas (sin llaves de IA)'; }
    out.push({ correo: i, nombre: texto(c.nombre, 120), asunto: meta.asunto, de: texto(c.de, 120), fecha: meta.fecha, gmail_id: c.gmail_id || '', reclamaciones: lista, modelo: modelo });
  });
  return { correos: out, total: out.reduce(function (s, c) { return s + c.reclamaciones.length; }, 0) };
}

// ---------------------------------------------------------------- Gmail (solo lectura, API de Gmail con el permiso gmail.readonly)
function gmailApi(ruta) {
  var r = UrlFetchApp.fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + ruta, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  var c = r.getResponseCode();
  if (c === 401 || c === 403) throw err('Falta autorizar «Leer Gmail» (gmail.readonly): abre el editor de Apps Script, ejecuta «inicializar» y acepta el permiso nuevo; luego publica una versión nueva.', 403);
  if (c !== 200) throw err('Gmail respondió ' + c, 502);
  return JSON.parse(r.getContentText());
}
function b64webTexto(d) { return Utilities.newBlob(Utilities.base64DecodeWebSafe(String(d || ''))).getDataAsString('UTF-8'); }
function gmailMensaje(id) {
  var m = gmailApi('messages/' + encodeURIComponent(id) + '?format=full'), h = {};
  ((m.payload || {}).headers || []).forEach(function (x) { h[String(x.name).toLowerCase()] = x.value; });
  var plano = '', html = '', adjuntos = [];
  (function recorrer(p) {
    if (!p) return;
    if (p.filename) adjuntos.push(p.filename);
    else if (/^text\/plain/i.test(p.mimeType || '') && p.body && p.body.data && !plano) plano = b64webTexto(p.body.data);
    else if (/^text\/html/i.test(p.mimeType || '') && p.body && p.body.data && !html) html = b64webTexto(p.body.data);
    (p.parts || []).forEach(recorrer);
  })(m.payload);
  var f = m.internalDate ? Utilities.formatDate(new Date(Number(m.internalDate)), TZ, 'yyyy-MM-dd') : fechaTxt(h.date);
  return { gmail_id: m.id, asunto: h.subject || '', de: h.from || '', fecha: f, texto: (plano || htmlATexto(html)).slice(0, 20000), adjuntos: adjuntos };
}
function gmailBuscar(b) {
  var partes = [];
  var limpio = function (v) { return String(v || '').replace(/["()]/g, ' ').trim().slice(0, 80); };
  if (limpio(b.asunto)) partes.push('subject:(' + limpio(b.asunto) + ')');
  if (limpio(b.remitente)) partes.push('from:(' + limpio(b.remitente) + ')');
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || ''))) partes.push('after:' + b.desde.replace(/-/g, '/'));
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(b.hasta || ''))) partes.push('before:' + sumarDias(b.hasta, 1).replace(/-/g, '/'));
  if (limpio(b.texto)) partes.push(limpio(b.texto));
  if (!partes.length) throw err('Escribe al menos el asunto, el remitente o las fechas', 400);
  var l = gmailApi('messages?maxResults=' + Math.min(25, Number(b.max) || 15) + '&q=' + encodeURIComponent(partes.join(' ')));
  return { consulta: partes.join(' '), mensajes: (l.messages || []).slice(0, 25).map(function (x) { return gmailMensaje(x.id); }) };
}

// ---------------------------------------------------------------- guardar (correo en Drive › Correos y filas nuevas)
function guardarCorreo(c) {
  if (!c) return null;
  var carpeta = subcarpeta(carpetaRaiz(), 'Correos'), nombre = texto(c.nombre || c.asunto || 'correo', 100).replace(/[\\\/:*?"<>|]+/g, ' ').trim() || 'correo', f;
  if (c.gmail_id) {
    var raw = gmailApi('messages/' + encodeURIComponent(c.gmail_id) + '?format=raw');
    f = carpeta.createFile(Utilities.newBlob(Utilities.base64DecodeWebSafe(raw.raw || ''), 'message/rfc822', hoyCol() + ' ' + nombre.replace(/\.eml$/i, '') + '.eml'));
  } else if (c.base64) {
    var datos = String(c.base64).replace(/^data:[^;]*;base64,/, '');
    if (!/^[A-Za-z0-9+\/=\s]+$/.test(datos)) throw err('El archivo del correo no llegó bien', 400);
    var bytes = Utilities.base64Decode(datos.replace(/\s/g, ''));
    if (bytes.length > 8000000) throw err('El correo pesa más de 8 MB', 413);
    f = carpeta.createFile(Utilities.newBlob(bytes, /\.msg$/i.test(nombre) ? 'application/vnd.ms-outlook' : /\.html?$/i.test(nombre) ? 'text/html' : /\.eml$/i.test(nombre) ? 'message/rfc822' : 'text/plain', hoyCol() + ' ' + nombre));
  } else if (String(c.texto || '').trim()) {
    f = carpeta.createFile(Utilities.newBlob(String(c.texto).slice(0, 200000), 'text/plain', hoyCol() + ' ' + nombre.replace(/\.txt$/i, '') + '.txt'));
  } else return null;
  return { id: f.getId(), url: 'https://drive.google.com/file/d/' + f.getId() + '/view' };
}
function claveReclamacion(r) { return [r.fecha, normTxt(r.tienda), normCodigo(r.sap), r.tipo, String(r.cantidad), normCodigo(r.pallet), normTxt(r.observacion).slice(0, 40)].join('|'); }
function reclamacionesGuardar(q, b) {
  var lista = (Array.isArray(b.reclamaciones) ? b.reclamaciones : []).slice(0, 500);
  if (!lista.length) throw err('No hay reclamaciones para guardar', 400);
  var origen = ['excel', 'manual', 'correo', 'gmail'].indexOf(b.origen) >= 0 ? b.origen : 'manual';
  var c = b.correo ? guardarCorreo(b.correo) : null;
  var t = tabla('reclamaciones'), ya = {}, ahora = new Date().toISOString(), guardadas = [], repetidas = 0;
  t.filas().forEach(function (x) { if (x.estado !== 'anulada') ya[x.clave] = 1; });
  lista.forEach(function (r0) {
    var r = limpiarReclamacion(r0);
    if (!r.tienda && !r.sap && !r.observacion) return;
    var clave = claveReclamacion(r);
    if (ya[clave]) { repetidas++; return; }
    ya[clave] = 1;
    var fila = { id: 'RC' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-' + aleatorio(5), fecha: r.fecha, tienda: r.tienda, ruta: r.ruta, sap: r.sap, articulo: r.articulo, cantidad: r.cantidad, tipo: r.tipo, pallet: r.pallet, observacion: r.observacion,
      origen: origen, correo_id: c ? c.id : '', correo_url: c ? c.url : '', asunto: texto((b.correo || {}).asunto, 200), remitente: texto((b.correo || {}).de, 120), estado: 'activa', clave: clave, creado: ahora, por: q.admin ? 'admin' : '', actualizado: ahora };
    t.agregar(fila); guardadas.push(fila);
  });
  return { guardadas: guardadas.length, repetidas: repetidas, correo_url: c ? c.url : '', reclamaciones: guardadas.map(reclamacionPublica) };
}
function reclamacionPublica(x) { return { id: x.id, fecha: fechaTxt(x.fecha), tienda: x.tienda, ruta: String(x.ruta || ''), sap: String(x.sap || ''), articulo: x.articulo, cantidad: x.cantidad, tipo: x.tipo, pallet: String(x.pallet || ''), observacion: x.observacion, origen: x.origen, correo_url: x.correo_url, asunto: x.asunto, estado: x.estado || 'activa', creado: x.creado }; }
function reclamacionesLista(b) {
  b = b || {};
  return tabla('reclamaciones').filas().map(reclamacionPublica).filter(function (x) {
    return (b.anuladas || x.estado !== 'anulada') && (!b.desde || x.fecha >= b.desde) && (!b.hasta || x.fecha <= b.hasta) && (!b.tienda || normTxt(x.tienda).indexOf(normTxt(b.tienda)) >= 0);
  }).sort(function (a, c) { return String(c.fecha).localeCompare(String(a.fecha)); }).slice(0, Math.min(3000, Number(b.max) || 2000));
}
function reclamacionEstado(b) {
  var t = tabla('reclamaciones'), x = t.filas().filter(function (y) { return y.id === String(b.id || ''); })[0];
  if (!x) throw err('No encontré esa reclamación', 404);
  x.estado = b.estado === 'activa' ? 'activa' : 'anulada'; x.actualizado = new Date().toISOString(); t.actualizar(x);
  return { ok: true, estado: x.estado };
}

// ---------------------------------------------------------------- índice de los formatos (tienda, ruta, pallets, SAP)
// Los datos completos de cada formato están en su JSON de Drive; para no abrirlos en cada cruce se guarda un índice.
function datosAIndice(r, d, m) {
  d = d || {}; var tiendas = [], rutas = [], pallets = [], skus = [], textos = [];
  Object.keys(d).forEach(function (k) {
    var v = d[k];
    if (typeof v !== 'string' && typeof v !== 'number') return;
    v = String(v); if (!v.trim() || /^foto|firma/.test(k) || v.length > 300) return;
    if (/tienda|destino/.test(k)) tiendas.push(v);
    else if (/ruta/.test(k)) rutas.push(v);
    else if (/pallet|lpn|estiba/.test(k)) pallets.push(v);
    else if (/sku|sap_art|codigo|articulo/.test(k) && k !== 'sap') skus.push(v);
    if (!/^(auditor|sap|supervisor|cedula)$/.test(k)) textos.push(v);
  });
  Object.keys(d).forEach(function (k) {
    if (!Array.isArray(d[k])) return;
    d[k].forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      Object.keys(x).forEach(function (c) { var v = x[c]; if (v === null || v === undefined || typeof v === 'object') return; v = String(v); if (/^(sku|codigo|sap|articulo|referencia)$/.test(c)) skus.push(v); if (/^(pallet|lpn|id)$/.test(c) && /\d/.test(v)) pallets.push(v); if (/^(obs|descripcion)$/.test(c) && v) textos.push(v); });
    });
  });
  ((m || {}).hallazgos || []).forEach(function (h) { textos.push(h.item + ' ' + h.texto); });
  return { id: r.id, fecha: String(r.fecha).slice(0, 10), auditor_id: r.auditor_id, formato: r.formato, tienda: tiendas.join(' / ').slice(0, 200), ruta: rutas.join(' / ').slice(0, 120),
    pallets: pallets.map(normCodigo).filter(String).join(' ').slice(0, 1000), skus: skus.map(normCodigo).filter(function (s) { return s.length >= 3; }).join(' ').slice(0, 2000), placa: texto(d.placa, 20), texto: textos.join(' · ').slice(0, 3000), indexado: new Date().toISOString() };
}
function cruceIndice(desde, hasta) {
  var ti = tabla('cruce_indice'), idx = {};
  ti.filas().forEach(function (x) { idx[x.id] = x; });
  var nuevos = 0, inicio = Date.now();
  tabla('registros').filas().forEach(function (r) {
    var f = String(r.fecha).slice(0, 10);
    if (idx[r.id] || r.formato === 'f1' || r.formato === 'f5' || f < desde || f > hasta) return;
    if (nuevos >= 300 || Date.now() - inicio > 120000) return; // el resto se indexa en el siguiente cruce
    var d = {};
    try { d = (JSON.parse(DriveApp.getFileById(r.datos_id).getBlob().getDataAsString()) || {}).datos || {}; } catch (x) { /* sin datos */ }
    var fila = datosAIndice(r, d, json(r.metricas, {}));
    ti.agregar(fila); idx[r.id] = fila; nuevos++;
  });
  return { idx: idx, nuevos: nuevos };
}

// ---------------------------------------------------------------- el cruce
function tokensLugar(t) {
  var ws = normTxt(t).split(' ').filter(Boolean);
  return { nums: ws.filter(function (w) { return /\d/.test(w) && w.length >= 2; }), palabras: ws.filter(function (w) { return !/\d/.test(w) && w.length >= 4 && GENERICAS_LUGAR.indexOf(w) < 0; }) };
}
function puntajeCruce(rec, ix) {
  var p = 0, motivos = [];
  var pal = normCodigo(rec.pallet), sap = normCodigo(rec.sap), txt = normCodigo(ix.texto);
  if (pal && pal.length >= 3 && ((' ' + ix.pallets + ' ').indexOf(' ' + pal + ' ') >= 0 || txt.indexOf(pal) >= 0)) { p += 5; motivos.push('pallet ' + rec.pallet); }
  if (sap && sap.length >= 4 && ((' ' + ix.skus + ' ').indexOf(' ' + sap + ' ') >= 0 || txt.indexOf(sap) >= 0)) { p += 3; motivos.push('SAP ' + rec.sap); }
  var rr = normTxt(rec.ruta), ir = normTxt(ix.ruta + ' ' + ix.tienda);
  if (rr && (' ' + ir + ' ').indexOf(' ' + rr + ' ') >= 0) { p += 3; motivos.push('ruta ' + rec.ruta); }
  var a = tokensLugar(rec.tienda + ' ' + rec.ruta), b = tokensLugar(ix.tienda + ' ' + ix.ruta);
  var nums = a.nums.filter(function (n) { return b.nums.indexOf(n) >= 0 && n !== rr; });
  if (nums.length) { p += 3; motivos.push('tienda ' + nums[0]); }
  var pals = a.palabras.filter(function (w) { return b.palabras.indexOf(w) >= 0; });
  if (pals.length) { p += Math.min(2, pals.length); motivos.push('lugar «' + pals.slice(0, 2).join(' ') + '»'); }
  var fuerte = motivos.some(function (m) { return /^(pallet|SAP|ruta|tienda)/.test(m); });
  return { puntos: p, motivos: motivos, candidato: fuerte || pals.length >= 2 };
}
function hallazgoRelacionado(rec, reg, ix) {
  var hs = ((reg.metricas || {}).hallazgos || []), re = RELACION_TIPO[rec.tipo] || RELACION_TIPO.Otro, sap = normCodigo(rec.sap), pal = normCodigo(rec.pallet);
  var h = hs.filter(function (x) { var s = sinTildes(x.item + ' ' + x.texto), c = normCodigo(x.item + ' ' + x.texto); return re.test(s) || (sap.length >= 4 && c.indexOf(sap) >= 0) || (pal.length >= 3 && c.indexOf(pal) >= 0); })[0];
  if (h) return h.item + (h.texto ? ': ' + h.texto : '');
  var m = reg.metricas || {};
  if (reg.formato === 'f4' && (m.lineasError || m.faltan || m.sobran || m.trocados) && /Faltante|Sobrante|Trocado/.test(rec.tipo)) return 'Conteo ciego con diferencias (' + (m.resumen || '') + ')';
  if (reg.formato === 'f3' && m.apto === false && /Avería|Vencido|Mal paletizado/.test(rec.tipo)) return 'Vehículo no apto: ' + (m.resumen || '');
  return '';
}
function cruzar(d, recl, op) {
  op = op || {};
  var ventana = Math.max(0, Math.min(15, Number(op.ventana === undefined ? 3 : op.ventana)));
  var nombres = {}; d.auditores.forEach(function (a) { nombres[a.id] = a.nombre; });
  var porId = {}; d.registros.forEach(function (r) { porId[r.id] = r; });
  var fechas = recl.map(function (r) { return r.fecha; }).filter(Boolean).sort();
  var indice = fechas.length ? cruceIndice(sumarDias(fechas[0], -ventana), sumarDias(fechas[fechas.length - 1], ventana)) : { idx: {}, nuevos: 0 };
  var lista = Object.keys(indice.idx).map(function (k) { return indice.idx[k]; }).filter(function (ix) { return porId[ix.id]; });
  var filas = recl.map(function (rec) {
    var mejor = null;
    lista.forEach(function (ix) {
      var dd = Math.abs(diasEntre(String(ix.fecha).slice(0, 10), rec.fecha));
      if (!(dd <= ventana)) return;
      var pc = puntajeCruce(rec, ix);
      if (!pc.candidato) return;
      var reg = porId[ix.id], rel = hallazgoRelacionado(rec, reg, ix);
      var puntos = pc.puntos + (rel ? 2 : 0) - dd * 0.1;
      if (!mejor || puntos > mejor.puntos) mejor = { ix: ix, reg: reg, puntos: puntos, motivos: pc.motivos, rel: rel, dias: dd };
    });
    var clase = !mejor ? 'no_auditado' : mejor.rel ? 'detectado' : 'conforme';
    return { id: rec.id, fecha: rec.fecha, tienda: rec.tienda, ruta: rec.ruta, sap: rec.sap, articulo: rec.articulo, cantidad: rec.cantidad, tipo: rec.tipo, pallet: rec.pallet, observacion: rec.observacion,
      clase: clase, clase_txt: CLASES_CRUCE[clase], registro_id: mejor ? mejor.reg.id : '', registro_fecha: mejor ? mejor.reg.fecha : '', formato: mejor ? (NOMBRES_FORMATO[mejor.reg.formato] || mejor.reg.formato) : '',
      auditor_id: mejor ? mejor.reg.auditor_id : '', auditor: mejor ? (nombres[mejor.reg.auditor_id] || '') : '', pdf_url: mejor ? mejor.reg.pdf_url : '', coincide: mejor ? mejor.motivos.join(', ') + (mejor.dias ? ' · ' + mejor.dias + ' día(s) de diferencia' : ' · mismo día') : '', hallazgo: mejor ? mejor.rel : '' };
  });
  var cuenta = function (l, c) { return l.filter(function (f) { return f.clase === c; }).length; };
  var pct = function (a, b) { return b ? Math.round((a / b) * 1000) / 10 : null; };
  var grupo = function (campo) {
    var g = {};
    filas.forEach(function (f) { var k = f[campo] || '(sin dato)'; g[k] = g[k] || []; g[k].push(f); });
    return Object.keys(g).map(function (k) { var l = g[k], au = l.length - cuenta(l, 'no_auditado'); return { clave: k, total: l.length, auditados: au, detectados: cuenta(l, 'detectado'), no_detectados: cuenta(l, 'conforme'), no_auditados: cuenta(l, 'no_auditado'), efectividad: pct(cuenta(l, 'detectado'), au) }; })
      .sort(function (a, b) { return b.total - a.total; });
  };
  var aud = filas.length - cuenta(filas, 'no_auditado');
  var resumen = { total: filas.length, auditados: aud, tasa_auditados: pct(aud, filas.length), detectados: cuenta(filas, 'detectado'), no_detectados: cuenta(filas, 'conforme'), no_auditados: cuenta(filas, 'no_auditado'),
    efectividad: pct(cuenta(filas, 'detectado'), aud), ventana: ventana, metas: METAS_CRUCE, indexados: indice.nuevos };
  return { resumen: resumen, filas: filas, por_auditor: grupo('auditor').filter(function (x) { return x.clave !== '(sin dato)'; }), por_ruta: grupo('ruta'), por_tienda: grupo('tienda'), por_tipo: grupo('tipo') };
}
function cruceNube(b) {
  var desde = /^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || '')) ? b.desde : sumarDias(hoyCol(), -30), hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(b.hasta || '')) ? b.hasta : hoyCol();
  var recl = reclamacionesLista({ desde: desde, hasta: hasta, tienda: b.tienda });
  var r = cruzar(datosTablero(), recl, { ventana: b.ventana });
  r.periodo = { desde: desde, hasta: hasta, tienda: texto(b.tienda, 60) };
  return r;
}

// ---------------------------------------------------------------- análisis de Arrego y respuesta a la tienda
function cruceTexto(c) {
  var r = c.resumen, l = ['Periodo ' + c.periodo.desde + ' a ' + c.periodo.hasta + ' · ventana ±' + r.ventana + ' días',
    'Reclamaciones: ' + r.total + ' · auditadas ' + r.auditados + ' (' + valorTxt(r.tasa_auditados, '%') + ', meta ' + METAS_CRUCE.auditados + '%) · con hallazgo relacionado ' + r.detectados + ' · auditadas y conformes (no detectadas) ' + r.no_detectados + ' · no auditadas ' + r.no_auditados + ' · efectividad de detección ' + valorTxt(r.efectividad, '%') + ' (meta ' + METAS_CRUCE.efectividad + '%)'];
  l.push('Por tipo: ' + c.por_tipo.map(function (x) { return x.clave + ' ' + x.total + ' (no detectados ' + x.no_detectados + ', no auditados ' + x.no_auditados + ')'; }).join('; '));
  if (c.por_auditor.length) l.push('Por auditor: ' + c.por_auditor.map(function (x) { return x.clave + ' auditó ' + x.auditados + ', detectó ' + x.detectados + ', no detectó ' + x.no_detectados; }).join('; '));
  l.push('Por ruta: ' + c.por_ruta.slice(0, 8).map(function (x) { return x.clave + ' ' + x.total; }).join('; '));
  l.push('Detalle: ' + c.filas.slice(0, 25).map(function (f) { return f.fecha + ' ' + f.tienda + ' SAP ' + f.sap + ' ' + f.tipo + ' → ' + f.clase_txt + (f.auditor ? ' (' + f.auditor + ')' : '') + (f.hallazgo ? ' · hallazgo: ' + f.hallazgo : ''); }).join(' | '));
  return l.join('\n');
}
function cruceAnalisisReglas(c) {
  var r = c.resumen, l = ['# Análisis del cruce de reclamaciones (por reglas)', 'Periodo ' + c.periodo.desde + ' a ' + c.periodo.hasta + ' · ventana de ±' + r.ventana + ' días.', ''];
  l.push('## Resultado', '- ' + r.total + ' reclamaciones de tiendas.', '- ' + r.auditados + ' tenían una auditoría del mismo despacho (' + valorTxt(r.tasa_auditados, '%') + '; meta sugerida ' + METAS_CRUCE.auditados + '%).',
    '- ' + r.detectados + ' con hallazgo relacionado: la auditoría lo vio; falta asegurar que se corrija antes de cargar.', '- ' + r.no_detectados + ' auditadas y conformes: la auditoría no lo detectó o el daño pasó después del despacho (transporte, descargue en tienda).',
    '- ' + r.no_auditados + ' sin auditoría: no hubo muestreo de ese despacho.', '- Efectividad de detección: ' + valorTxt(r.efectividad, '%') + ' (meta sugerida ' + METAS_CRUCE.efectividad + '%).', '');
  var tipo = c.por_tipo[0];
  l.push('## Dónde se concentra');
  if (tipo) l.push('- Tipo más frecuente: ' + tipo.clave + ' (' + tipo.total + ').');
  if (c.por_ruta[0]) l.push('- Ruta con más reclamos: ' + c.por_ruta[0].clave + ' (' + c.por_ruta[0].total + ').');
  var floja = c.por_auditor.filter(function (x) { return x.no_detectados; }).sort(function (a, b) { return b.no_detectados - a.no_detectados; })[0];
  if (floja) l.push('- Auditor con más reclamos no detectados: ' + floja.clave + ' (' + floja.no_detectados + ' de ' + floja.auditados + ').');
  l.push('', '## Acciones', '1. Calibrar con el supervisor a los auditores con reclamos no detectados (repetir el chequeo de 1 pallet ya auditado).',
    '2. Subir el muestreo en las rutas con más reclamos no auditados (' + (c.por_ruta.filter(function (x) { return x.no_auditados; }).slice(0, 3).map(function (x) { return x.clave; }).join(', ') || 'ninguna') + ').',
    '3. Para los «auditados y conformes» revisar con transporte la entrega (fotos de cargue, precinto y temperatura).', '4. Cerrar cada reclamo con causa raíz (5 porqués) y responder a la tienda con fecha.');
  return l.join('\n');
}
function respuestaTiendaReglas(c) {
  var r = c.resumen, tiendas = c.por_tienda.slice(0, 3).map(function (x) { return x.clave; }).join(', ');
  var l = ['Asunto: Respuesta a las reclamaciones de despacho (' + c.periodo.desde + ' a ' + c.periodo.hasta + ')', '', 'Buen día,', '',
    'Gracias por reportar las novedades' + (tiendas ? ' de ' + tiendas : '') + '. Revisamos cada reclamación contra las auditorías de despacho del CEDI:', '',
    '- Reclamaciones revisadas: ' + r.total, '- Con auditoría del despacho: ' + r.auditados, '- Novedades que la auditoría había identificado: ' + r.detectados, '- Despachos auditados sin novedad: ' + r.no_detectados + ' (revisamos con transporte lo que pudo pasar después del cargue)', '- Despachos sin auditoría: ' + r.no_auditados, '',
    'Acciones: reforzamos el chequeo de los pallets en muelle, la verificación de cantidades y fechas (FEFO) y la revisión del cargue. Les compartiremos el cierre de cada caso a más tardar el ' + sumarDias(hoyCol(), 5) + '.', '', 'Quedamos atentos a cualquier novedad adicional.'];
  return l.join('\n');
}
function cruceAnalisis(q, b) {
  var c = cruceNube(b);
  if (!c.filas.length) throw err('No hay reclamaciones en el periodo para analizar', 400);
  var datos = cruceTexto(c);
  var ia = iaRedactar(q, 'Redacta el ANÁLISIS del cruce entre las reclamaciones de las tiendas y las auditorías de despacho: 1) resultado con cifras (tasa de reclamos auditados y efectividad contra la meta); 2) dónde se concentra (tipo, ruta, auditor); 3) qué significa (fallas de detección de la auditoría frente a errores después del despacho); 4) 4 a 6 acciones con responsable y fecha. Usa títulos (#) y viñetas.', datos, 1300);
  var ia2 = iaRedactar(q, 'Redacta la RESPUESTA a la tienda por correo: primera línea «Asunto: …», saludo, agradecimiento, qué se revisó y qué se encontró (sin culpar a personas), acciones del CEDI y fecha de cierre, despedida. Tono cordial y profesional. Máximo 15 líneas.', datos, 700);
  var respuesta = ia2 ? ia2.texto : respuestaTiendaReglas(c);
  return { analisis: ia ? ia.texto : cruceAnalisisReglas(c), modelo: ia ? ia.modelo : 'reglas', respuesta: correoArmar(respuesta, {}), respuesta_texto: respuesta, resumen: c.resumen };
}

// ---------------------------------------------------------------- exportar (Excel en la app y PDF en Drive)
function cruceHojas(c) {
  var r = c.resumen, cols = ['Fecha', 'Tienda', 'Ruta', 'SAP', 'Artículo', 'Cantidad', 'Tipo', 'Pallet', 'Resultado', 'Auditor', 'Formato', 'Fecha del formato', 'Coincide por', 'Hallazgo relacionado', 'PDF'];
  var grupo = function (titulo, l) { return [[titulo, 'Total', 'Auditados', 'Con hallazgo', 'No detectados', 'No auditados', 'Efectividad %']].concat(l.map(function (x) { return [x.clave, x.total, x.auditados, x.detectados, x.no_detectados, x.no_auditados, x.efectividad === null ? '' : x.efectividad]; })); };
  return {
    Resumen: [['Indicador', 'Valor', 'Meta sugerida'], ['Periodo', c.periodo.desde + ' a ' + c.periodo.hasta, ''], ['Ventana (± días)', r.ventana, ''], ['Reclamaciones', r.total, ''], ['Auditadas', r.auditados, ''], ['Tasa de reclamos auditados %', r.tasa_auditados === null ? '' : r.tasa_auditados, METAS_CRUCE.auditados],
      ['Con hallazgo relacionado', r.detectados, ''], ['Auditadas y conformes (no detectadas)', r.no_detectados, ''], ['No auditadas', r.no_auditados, ''], ['Efectividad de detección %', r.efectividad === null ? '' : r.efectividad, METAS_CRUCE.efectividad]],
    Cruce: [cols].concat(c.filas.map(function (f) { return [f.fecha, f.tienda, f.ruta, f.sap, f.articulo, f.cantidad, f.tipo, f.pallet, f.clase_txt, f.auditor, f.formato, f.registro_fecha, f.coincide, f.hallazgo, f.pdf_url]; })),
    'Por auditor': grupo('Auditor', c.por_auditor), 'Por ruta': grupo('Ruta', c.por_ruta), 'Por tienda': grupo('Tienda', c.por_tienda), 'Por tipo': grupo('Tipo', c.por_tipo),
  };
}
function htmlCruce(c, analisis) {
  var r = c.resumen, h = cruceHojas(c), t = function (filas) { return tablaHtml({ columnas: filas[0], filas: filas.slice(1) }); };
  var tarj = [['Reclamaciones', r.total, ''], ['Auditadas', valorTxt(r.tasa_auditados, '%'), 'meta ' + METAS_CRUCE.auditados + '%', semaforoInd(r.tasa_auditados, METAS_CRUCE.auditados, 1, '%')], ['Efectividad de detección', valorTxt(r.efectividad, '%'), 'meta ' + METAS_CRUCE.efectividad + '%', semaforoInd(r.efectividad, METAS_CRUCE.efectividad, 1, '%')], ['No detectadas por la auditoría', r.no_detectados, ''], ['No auditadas', r.no_auditados, '']]
    .map(function (x) { return '<td class="kpi"><div class="kn">' + svgEsc(x[0]) + '</div><div class="kv">' + svgEsc(x[1]) + '</div><div class="ks">' + (x[3] ? '<span class="punto" style="background:' + COLOR_SEMAFORO[x[3]] + '"></span> ' + TEXTO_SEMAFORO[x[3]] + ' · ' : '') + svgEsc(x[2]) + '</div></td>'; }).join('');
  var graf = svgBarras({ titulo: 'Reclamaciones por tipo y resultado del cruce', unidad: '', etiquetas: c.por_tipo.map(function (x) { return x.clave; }), series: [{ nombre: 'Con hallazgo', valores: c.por_tipo.map(function (x) { return x.detectados; }) }, { nombre: 'Auditado y conforme', valores: c.por_tipo.map(function (x) { return x.no_detectados; }) }, { nombre: 'No auditado', valores: c.por_tipo.map(function (x) { return x.no_auditados; }) }] });
  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Cruce de reclamaciones</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Arial,sans-serif;font-size:10px;color:#1a1a1a}h1{font-size:18px;color:#16324f;margin:0}h2{font-size:12px;background:#16324f;color:#fff;padding:4px 8px;margin:14px 0 6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cfd6df;padding:3px 4px;text-align:left;vertical-align:top}th{background:#eef2f7}.kpi{padding:6px}.kn{color:#555}.kv{font-size:18px;font-weight:bold;color:#16324f}.ks{font-size:9.5px}.punto{display:inline-block;width:9px;height:9px;border-radius:5px}.nota{color:#666}pre{white-space:pre-wrap;font-family:Arial;font-size:11px}</style></head><body>' +
    '<h1>Cruce de reclamaciones de tiendas con las auditorías de despacho</h1><p>CEDI: ______________________ · Periodo ' + svgEsc(c.periodo.desde + ' a ' + c.periodo.hasta) + ' · ventana ±' + r.ventana + ' días · generado ' + hoyCol() + '</p>' +
    '<h2>Indicadores</h2><table><tr>' + tarj + '</tr></table>' + (c.por_tipo.length ? '<div>' + graf + '</div>' : '') +
    (analisis ? '<h2>Análisis de Arrego</h2>' + parrafosHtml(analisis) : '') +
    '<h2>Por auditor</h2>' + t(h['Por auditor']) + '<h2>Por ruta</h2>' + t(h['Por ruta']) + '<h2>Por tipo</h2>' + t(h['Por tipo']) + '<h2>Detalle del cruce</h2>' + t(h.Cruce) + '</body></html>';
}
function crucePdf(q, b) {
  var c = cruceNube(b), html = htmlConImagenes(htmlCruce(c, String(b.analisis || '').slice(0, 8000)), b.imagenes);
  var nombre = 'Cruce de reclamaciones ' + c.periodo.desde + ' a ' + c.periodo.hasta + '.pdf';
  var f = subcarpeta(carpetaRaiz(), 'Cruce de reclamaciones').createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
  return { pdf_url: 'https://drive.google.com/file/d/' + f.getId() + '/view', pdf_id: f.getId(), nombre: nombre };
}

// Una línea en el despachador de Codigo.gs (solo administrador)
function cruceAccion(q, a, b) {
  if (a === 'reclamaciones_extraer') return extraerReclamaciones(q, b);
  if (a === 'reclamaciones_gmail') return gmailBuscar(b);
  if (a === 'reclamaciones_guardar') return conCandado(function () { return reclamacionesGuardar(q, b); });
  if (a === 'reclamaciones_lista') return { reclamaciones: reclamacionesLista(b) };
  if (a === 'reclamacion_estado') return conCandado(function () { return reclamacionEstado(b); });
  if (a === 'cruce') { var c = conCandado(function () { return cruceNube(b); }); c.hojas = cruceHojas(c); c.html = htmlCruce(c, ''); return c; }
  if (a === 'cruce_analisis') return conCandado(function () { return cruceAnalisis(q, b); });
  if (a === 'cruce_pdf') return conCandado(function () { return crucePdf(q, b); });
  throw err('Acción desconocida: ' + a, 400);
}
