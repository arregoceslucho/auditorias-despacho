// Listas desplegables que aprenden: hoja «catalogos» con los artículos (código SAP + descripción), productos,
// operadores, tiendas y rutas que se escriben en los formatos. Cada registro guardado suma sus valores (usos y
// último uso); la app recibe los más usados para autocompletar (también sin señal, desde su caché).
// Nada se borra: el administrador corrige un valor o lo marca «oculto».

TABLAS.catalogos = ['id', 'tipo', 'valor', 'descripcion', 'usos', 'ultimo_uso', 'oculto', 'creado', 'actualizado', 'por'];
var MAX_LISTA = { articulo: 400, producto: 300, operador: 200, tienda: 300, ruta: 200 };

// Acciones: «catalogos» (auditor y administrador) y «catalogo_guardar» (solo administrador)
function catalogosAccion(q, a, b) {
  if (a === 'catalogos') return catalogosLista(q, b || {});
  if (!q.admin) throw err('Solo el administrador puede corregir las listas', 403);
  if (a === 'catalogo_guardar') return conCandado(function () { return catalogoGuardar(b || {}); });
  throw err('Acción desconocida: ' + a, 400);
}

function esOculto(v) { return v === true || String(v).toLowerCase() === 'true'; }
function filaCatalogo(f) {
  return { id: f.id, tipo: f.tipo, valor: String(f.valor), descripcion: String(f.descripcion || ''), usos: Number(f.usos) || 0,
    ultimo_uso: String(f.ultimo_uso || ''), oculto: esOculto(f.oculto) };
}
function ordenCatalogo(x, y) { return (y.usos - x.usos) || String(y.ultimo_uso).localeCompare(String(x.ultimo_uso)) || x.valor.localeCompare(y.valor); }

// Los más usados de cada lista (sin los ocultos). El administrador con «todos» recibe todo, con id y ocultos.
function catalogosLista(q, b) {
  var filas = tabla('catalogos').filas().filter(function (f) { return TIPOS_LISTA.indexOf(f.tipo) >= 0; }).map(filaCatalogo);
  if (q.admin && b.todos) return { items: filas.sort(function (x, y) { return x.tipo.localeCompare(y.tipo) || ordenCatalogo(x, y); }) };
  var out = {};
  TIPOS_LISTA.forEach(function (t) {
    out[t] = filas.filter(function (f) { return f.tipo === t && !f.oculto; }).sort(ordenCatalogo).slice(0, MAX_LISTA[t] || 200)
      .map(function (f) { return f.descripcion ? { valor: f.valor, descripcion: f.descripcion, usos: f.usos } : { valor: f.valor, usos: f.usos }; });
  });
  return { catalogos: out, actualizado: new Date().toISOString() };
}

// Suma los valores de un registro guardado (lo llama el enrutador después de registro_guardar).
// Nunca rompe el guardado: si algo falla, el registro ya quedó y solo se anota en el registro de Apps Script.
function aprenderCatalogos(fid, d, quien) {
  try {
    var vals = valoresCatalogo(fid, d || {});
    if (!vals.length) return 0;
    var t = tabla('catalogos'), h = libro().getSheetByName('catalogos'), cols = TABLAS.catalogos;
    var filas = t.filas(), porClave = {}, ahora = new Date().toISOString(), nuevos = [], cambiados = [];
    filas.forEach(function (f) { porClave[f.tipo + '|' + claveCatalogo(f.valor)] = f; });
    vals.forEach(function (v) {
      var k = v.tipo + '|' + claveCatalogo(v.valor), f = porClave[k];
      if (f) {
        f.usos = (Number(f.usos) || 0) + 1; f.ultimo_uso = ahora;
        if (v.descripcion && !String(f.descripcion || '').trim()) f.descripcion = v.descripcion;
        if (f._fila && cambiados.indexOf(f) < 0) cambiados.push(f);
      } else {
        f = { id: 'K' + aleatorio(8), tipo: v.tipo, valor: v.valor, descripcion: v.descripcion || '', usos: 1, ultimo_uso: ahora, oculto: false, creado: ahora, actualizado: ahora, por: quien || '' };
        porClave[k] = f; nuevos.push(f);
      }
    });
    var aFila = function (o) { return cols.map(function (c) { var x = o[c]; return x === undefined || x === null ? '' : x; }); };
    // Filas cambiadas: una escritura por cada tramo de filas seguidas
    cambiados.sort(function (x, y) { return x._fila - y._fila; });
    for (var i = 0; i < cambiados.length;) {
      var j = i; while (j + 1 < cambiados.length && cambiados[j + 1]._fila === cambiados[j]._fila + 1) j++;
      h.getRange(cambiados[i]._fila, 1, j - i + 1, cols.length).setValues(cambiados.slice(i, j + 1).map(aFila));
      i = j + 1;
    }
    if (nuevos.length) h.getRange(h.getLastRow() + 1, 1, nuevos.length, cols.length).setValues(nuevos.map(aFila));
    return vals.length;
  } catch (x) { Logger.log('Listas: ' + (x.message || x)); return 0; }
}

// Corregir, agregar u ocultar un valor (nunca se borra la fila)
function catalogoGuardar(b) {
  var e = b.item && typeof b.item === 'object' ? b.item : {};
  var tipo = String(e.tipo || ''), valor = texto(e.valor, 80).replace(/\s+/g, ' ').trim();
  if (TIPOS_LISTA.indexOf(tipo) < 0) throw err('Lista desconocida', 400);
  if (!valor) throw err('Escribe el valor', 400);
  var t = tabla('catalogos'), filas = t.filas(), ahora = new Date().toISOString(), k = claveCatalogo(valor);
  var mismo = filas.filter(function (f) { return f.tipo === tipo && claveCatalogo(f.valor) === k; })[0] || null;
  var f;
  if (e.id) {
    f = filas.filter(function (x) { return x.id === String(e.id); })[0];
    if (!f) throw err('No encontré ese valor', 404);
    if (f.tipo !== tipo) throw err('No se puede cambiar de lista', 400);
    if (mismo && mismo.id !== f.id) throw err('Ya existe «' + mismo.valor + '» en la lista: oculta uno de los dos', 409);
  } else if (mismo) {
    f = mismo; // ya existía: se actualiza (y se vuelve a mostrar si no dicen lo contrario)
  }
  var descripcion = e.descripcion !== undefined ? texto(e.descripcion, 120).replace(/\s+/g, ' ').trim() : (f ? String(f.descripcion || '') : '');
  var oculto = e.oculto !== undefined ? e.oculto === true || e.oculto === 'true' : false;
  if (f) {
    f.valor = valor; f.descripcion = tipo === 'articulo' ? descripcion : ''; f.oculto = oculto; f.actualizado = ahora; f.por = 'admin';
    t.actualizar(f);
  } else {
    f = { id: 'K' + aleatorio(8), tipo: tipo, valor: valor, descripcion: tipo === 'articulo' ? descripcion : '', usos: 0, ultimo_uso: '', oculto: oculto, creado: ahora, actualizado: ahora, por: 'admin' };
    t.agregar(f);
  }
  return { item: filaCatalogo(f) };
}
