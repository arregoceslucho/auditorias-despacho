// Biblioteca del agente Arrego en Drive (documentos .md partidos en trozos para buscar). Misma lógica que Paletizado 3D.

var CARPETA_BIB = 'Arrego - biblioteca (no borrar)';
var TROZO_MAX = 900;

function carpetaBiblioteca(crear) {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('BIB_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* la movieron o la borraron: se busca o se crea */ } }
  var it = DriveApp.getFoldersByName(CARPETA_BIB);
  var c = it.hasNext() ? it.next() : (crear ? DriveApp.createFolder(CARPETA_BIB) : null);
  if (c) pr.setProperty('BIB_CARPETA_ID', c.getId());
  return c;
}

function nombreDoc(n) {
  var x = String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.md$/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  if (x.length < 3) throw err('Nombre de documento inválido', 400);
  return x + '.md';
}

// Trozos: cada sección ## (o ###) es un trozo; los largos se parten por párrafos.
function trozosDe(nombre, contenido) {
  var titulo = (String(contenido).match(/^# (.+)$/m) || [null, nombre])[1].replace(/^Biblioteca:\s*/, '').trim();
  var partes = String(contenido).split(/\n(?=#{2,3} )/), out = [];
  partes.forEach(function (p) {
    var cab = (p.match(/^#{1,3} (.+)$/m) || [null, titulo])[1].trim();
    var cuerpo = p.replace(/^#{1,3} .+$/m, '').trim();
    if (cuerpo.length < 20) return;
    var acum = '';
    cuerpo.split(/\n\s*\n/).forEach(function (par) {
      if ((acum + '\n\n' + par).length > TROZO_MAX && acum) { out.push({ doc: nombre, titulo: titulo, seccion: cab, texto: acum.trim() }); acum = ''; }
      acum += (acum ? '\n\n' : '') + par.slice(0, TROZO_MAX);
    });
    if (acum.trim()) out.push({ doc: nombre, titulo: titulo, seccion: cab, texto: acum.trim() });
  });
  return { titulo: titulo, trozos: out };
}

function importarBiblioteca(docs, reemplazar, por) {
  var c = carpetaBiblioteca(true), ind = indiceBiblioteca(), porNombre = {}, n = 0, saltados = 0;
  ind.documentos.forEach(function (d) { porNombre[d.nombre] = d; });
  docs.forEach(function (d) {
    var nombre = nombreDoc(d && d.nombre), contenido = String((d && d.contenido) || '');
    if (contenido.length < 20) throw err('El documento ' + nombre + ' está vacío', 400);
    if (contenido.length > 200000) throw err('El documento ' + nombre + ' pasa de 200 KB: pártelo', 400);
    if (/AKfycb|AIza[0-9A-Za-z_-]{20}|gsk_[0-9A-Za-z]{20}|sb_secret_/.test(contenido)) throw err('El documento ' + nombre + ' parece traer una clave: no se guarda', 400);
    var previo = porNombre[nombre];
    if (previo && !reemplazar) { saltados++; return; }
    var archivo = null;
    var it = c.getFilesByName(nombre);
    if (it.hasNext()) { archivo = it.next(); archivo.setContent(contenido); }
    else archivo = c.createFile(nombre, contenido, 'text/markdown');
    var t = trozosDe(nombre, contenido);
    porNombre[nombre] = { nombre: nombre, id: archivo.getId(), titulo: t.titulo, bytes: contenido.length, actualizado: new Date().toISOString(), por: por || '', trozos: t.trozos };
    n++;
  });
  var nuevo = { version: 1, actualizado: new Date().toISOString(), documentos: Object.keys(porNombre).sort().map(function (k) { return porNombre[k]; }) };
  guardarIndice(nuevo);
  return { ok: true, guardados: n, saltados: saltados, documentos: nuevo.documentos.length, carpeta: c.getUrl() };
}

function guardarIndice(ind) {
  var c = carpetaBiblioteca(true), json = JSON.stringify(ind);
  var it = c.getFilesByName('indice.json');
  if (it.hasNext()) it.next().setContent(json); else c.createFile('indice.json', json, 'application/json');
  ponerEnCache('bib_indice', json);
}

function indiceBiblioteca() {
  var j = sacarDeCache('bib_indice');
  if (!j) {
    var c = carpetaBiblioteca(false);
    if (!c) return { version: 1, documentos: [] };
    var it = c.getFilesByName('indice.json');
    if (!it.hasNext()) return { version: 1, documentos: [] };
    j = it.next().getBlob().getDataAsString();
    ponerEnCache('bib_indice', j);
  }
  try { return JSON.parse(j); } catch (x) { return { version: 1, documentos: [] }; }
}

function leerDocumento(nombre) {
  var n = nombreDoc(nombre), d = indiceBiblioteca().documentos.filter(function (x) { return x.nombre === n; })[0];
  if (!d) throw err('No encontré ese documento en la biblioteca', 404);
  return { nombre: n, contenido: DriveApp.getFileById(d.id).getBlob().getDataAsString() };
}

function bibliotecaEstado() {
  var ind = indiceBiblioteca(), c = carpetaBiblioteca(false);
  return { documentos: ind.documentos.length, trozos: ind.documentos.reduce(function (s, d) { return s + (d.trozos || []).length; }, 0), actualizado: ind.actualizado || null,
    carpeta: c ? c.getUrl() : null, ia: iaConfigurada() };
}

var VACIAS_BIB = { como: 1, para: 1, que: 1, cual: 1, cuales: 1, donde: 1, cuando: 1, porque: 1, por: 1, una: 1, uno: 1, las: 1, los: 1, del: 1, con: 1, sin: 1, este: 1, esta: 1, esto: 1, hay: 1, hago: 1, puedo: 1, debo: 1, tiene: 1, tengo: 1, quiero: 1, sobre: 1, mas: 1, muy: 1, el: 1, la: 1, de: 1, en: 1, se: 1, me: 1, es: 1, un: 1, al: 1, lo: 1, le: 1, su: 1 };
function palabrasBib(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/)
    .filter(function (w) { return w.length >= 3 && !VACIAS_BIB[w]; })
    .map(function (w) { return w.length > 4 ? w.replace(/(ando|iendo|aron|ar|er|ir|as|es|os|a|o|e|s)$/, '').slice(0, 6) : w; });
}

function buscarBiblioteca(consulta, max) {
  var q = palabrasBib(consulta);
  if (!q.length) return [];
  var res = [];
  indiceBiblioteca().documentos.forEach(function (d) {
    (d.trozos || []).forEach(function (t) {
      var cab = palabrasBib(t.titulo + ' ' + t.seccion), cuerpo = {}, p = 0;
      palabrasBib(t.texto).forEach(function (w) { cuerpo[w] = (cuerpo[w] || 0) + 1; });
      q.forEach(function (w) { if (cab.indexOf(w) >= 0) p += 3; if (cuerpo[w]) p += 1 + Math.min(2, cuerpo[w] - 1) * 0.25; });
      if (p >= 2) res.push({ p: p, doc: t.doc, titulo: t.titulo, seccion: t.seccion, texto: t.texto });
    });
  });
  res.sort(function (a, c) { return c.p - a.p; });
  return res.slice(0, max || 3).map(function (r) { return { doc: r.doc, titulo: r.titulo, seccion: r.seccion, texto: r.texto, puntos: Math.round(r.p * 10) / 10 }; });
}

// Caché en trozos de 90 KB (CacheService guarda hasta 100 KB por clave), 6 horas.
function ponerEnCache(clave, texto) {
  var c = CacheService.getScriptCache(), partes = Math.ceil(texto.length / 90000), o = {};
  for (var i = 0; i < partes; i++) o[clave + '_' + i] = texto.slice(i * 90000, (i + 1) * 90000);
  o[clave + '_n'] = String(partes);
  try { c.putAll(o, 21600); } catch (x) { /* si no cabe, se lee de Drive */ }
}
function sacarDeCache(clave) {
  var c = CacheService.getScriptCache(), n = Number(c.get(clave + '_n') || 0);
  if (!n) return null;
  var ks = []; for (var i = 0; i < n; i++) ks.push(clave + '_' + i);
  var v = c.getAll(ks), s = '';
  for (var j = 0; j < n; j++) { if (v[ks[j]] === undefined || v[ks[j]] === null) return null; s += v[ks[j]]; }
  return s;
}


// Carga (o actualiza) la biblioteca de Arrego directo desde el repositorio público de GitHub,
// sin pasar por el celular. Se ejecuta desde el editor (Ejecutar › bibliotecaDesdeGithub) o con la acción
// 'biblioteca_github' del administrador. Solo lee archivos .md de movil/biblioteca/; no borra nada.
var BIBLIOTECA_GITHUB = 'https://raw.githubusercontent.com/arregoceslucho/auditorias-despacho/main/movil/biblioteca/';
function bibliotecaDesdeGithub() {
  var base = PropertiesService.getScriptProperties().getProperty('BIBLIOTECA_URL') || BIBLIOTECA_GITHUB;
  var r = UrlFetchApp.fetch(base + 'indice.json', { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw err('No pude leer el índice de la biblioteca en GitHub (' + r.getResponseCode() + ')', 502);
  var lista = (JSON.parse(r.getContentText()).documentos || []).map(function (d) { return d.nombre; }).filter(function (n) { return /^[\w.-]+\.md$/.test(n); });
  var docs = [], fallas = [];
  for (var i = 0; i < lista.length; i += 20) {
    var resp = UrlFetchApp.fetchAll(lista.slice(i, i + 20).map(function (n) { return { url: base + encodeURIComponent(n), muteHttpExceptions: true }; }));
    resp.forEach(function (x, k) {
      var n = lista[i + k];
      if (x.getResponseCode() === 200) docs.push({ nombre: n, contenido: x.getContentText() }); else fallas.push(n);
    });
  }
  var guardados = 0;
  for (var j = 0; j < docs.length; j += 10) guardados += importarBiblioteca(docs.slice(j, j + 10), true, 'GitHub').guardados;
  var out = { guardados: guardados, total: lista.length, fallas: fallas };
  Logger.log('Biblioteca desde GitHub: ' + guardados + ' de ' + lista.length + ' documentos' + (fallas.length ? ' · no se pudieron leer: ' + fallas.join(', ') : ''));
  return out;
}
