// Formatos personalizados («plantillas»): el administrador toma la foto de CUALQUIER formato en papel,
// la IA (Gemini o Groq con visión) copia su estructura y la app la muestra para revisarla antes de guardar.
// Quedan en la hoja «plantillas» y se asignan, se llenan, salen en PDF y cuentan en el tablero igual que los 5 fijos.
// Nada se borra: un formato se desactiva; al editarlo sube la versión y la anterior queda en Drive › Plantillas › Versiones.

var MAX_PLANTILLA = 45000; // caracteres del JSON (una celda de Sheets aguanta 50.000)
var CACHE_PLANTILLAS = 'plantillas_v1';
var plantillasCargadas = false;

// Lee la hoja (o la caché) y registra los personalizados en el motor de formatos. Se llama en cada petición.
function cargarPlantillas(forzar) {
  if (plantillasCargadas && !forzar) return PERSONALIZADOS;
  var c = CacheService.getScriptCache(), crudo = forzar ? null : c.get(CACHE_PLANTILLAS), lista = null;
  if (crudo) { try { lista = JSON.parse(crudo); } catch (x) { lista = null; } }
  if (!lista) {
    lista = tabla('plantillas').filas().map(function (p) { return { id: p.id, version: Number(p.version) || 1, activo: p.activo !== false && p.activo !== 'false', definicion: json(p.definicion, null) }; })
      .filter(function (p) { return p.definicion; });
    var s = JSON.stringify(lista);
    if (s.length < 95000) { try { c.put(CACHE_PLANTILLAS, s, 600); } catch (x) { /* sin caché */ } }
  }
  registrarFormatos(lista);
  plantillasCargadas = true;
  return PERSONALIZADOS;
}
function olvidarPlantillas() { try { CacheService.getScriptCache().remove(CACHE_PLANTILLAS); } catch (x) { /* nada */ } plantillasCargadas = false; }

function carpetaPlantillas() { return subcarpeta(carpetaRaiz(), 'Plantillas'); }

// Para la app: el administrador recibe todos (con los desactivados); el auditor, solo los activos.
function plantillasLista(q) {
  cargarPlantillas();
  var filas = {}; tabla('plantillas').filas().forEach(function (p) { filas[p.id] = p; });
  var l = PERSONALIZADOS.filter(function (f) { return q.admin || f.activo !== false; }).map(function (f) {
    var p = filas[f.id] || {};
    return { id: f.id, codigo: f.codigo, titulo: f.titulo, version: f.version, activo: f.activo !== false, actualizado: p.actualizado || '', foto_id: q.admin ? (p.foto_id || '') : '', definicion: f };
  });
  return { plantillas: l };
}

// 1) Foto → IA → borrador del formato (NO se guarda: el administrador lo revisa y luego usa plantilla_guardar)
function plantillaDesdeFoto(q, b) {
  var b64 = String(b.base64 || '').replace(/^data:[^,]+,/, '');
  if (b64.length < 2000) throw err('Falta la foto del formato', 400);
  var bytes = Utilities.base64Decode(b64);
  if (bytes.length > MAX_ESCANEO) throw err('La foto es muy grande (máx. 2,5 MB)', 413);
  limitarAgente(q);
  var archivo = subcarpeta(carpetaPlantillas(), 'Fotos').createFile(Utilities.newBlob(bytes, 'image/jpeg', 'Formato en papel ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmmss') + '.jpg'));

  var instrucciones = [
    'Eres Arrego, auditor senior de despacho de un CEDI (centro de distribución) en Colombia.',
    'CREAR PLANTILLA: te paso la FOTO de un formato en papel (vacío o llenado). NO transcribas lo que esté escrito a mano:',
    'copia su ESTRUCTURA (título, campos del encabezado, listas de chequeo, tablas, espacios de texto y firmas) para crear la versión digital.',
    'Reglas:',
    '- Respeta el orden y el texto de cada pregunta o ítem tal como está impreso (corrige solo la ortografía evidente).',
    '- Si el papel tiene nombre, logo o marca de una empresa, NO lo copies: escribe «CEDI» en su lugar.',
    '- Campos que pone la app sola: nombre del auditor ("de": "nombre"), SAP / cédula del auditor ("de": "sap"), nave ("de": "nave") y turno ("de": "turno").',
    '- Columnas o casillas Sí / No / N.A. o Cumple / No cumple → sección "checklist" con "escala": "sino". Calificaciones de 1 a 5 → "escala": "puntaje".',
    '- Marca "critico": true en los ítems de seguridad, inocuidad, cantidades, vencimientos o los que el papel resalte como críticos.',
    '- Tablas con varias filas para llenar (referencias, cantidades, novedades…) → sección "lineas" con sus "columnas" (tipo "texto", "numero", "fecha", "hora", "sino" u "opciones").',
    '- Espacios grandes para escribir (observaciones, compromisos, plan de acción) → sección "area".',
    '- Tipos de campo: "texto", "numero", "fecha", "hora", "opciones" (con "opciones": [...]), "area" (texto largo), "foto".',
    '- En "dudas" anota lo que no se lee bien, para que el administrador lo revise.',
    'Devuelve SOLO este JSON (sin texto antes ni después):',
    '{"formato": {"codigo": "código del papel, p. ej. FT-LOG-012 (si no tiene, invéntalo corto)", "titulo": "...", "subtitulo": "...", "corto": "nombre corto (máx. 40 letras)", "descripcion": "para qué sirve, en una frase", "instrucciones": "si el papel trae instrucciones",',
    ' "encabezado": [{"id": "placa", "etiqueta": "Placa del vehículo", "tipo": "texto", "requerido": true}, {"etiqueta": "Nombre del auditor", "de": "nombre"}],',
    ' "secciones": [{"tipo": "checklist", "titulo": "...", "escala": "sino", "items": [{"titulo": "...", "detalle": "...", "critico": false}]},',
    '   {"tipo": "campos", "titulo": "...", "campos": [{"etiqueta": "...", "tipo": "numero"}]},',
    '   {"tipo": "lineas", "titulo": "...", "columnas": [{"etiqueta": "...", "tipo": "texto"}, {"etiqueta": "¿Cumple?", "tipo": "sino", "critico": true}]},',
    '   {"tipo": "area", "etiqueta": "Observaciones"}],',
    ' "firmas": [{"etiqueta": "Firma del auditor", "pie": "Nombre y SAP"}]},',
    ' "confianza": número de 0 a 1, "dudas": ["..."]}',
  ].join('\n');

  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  var vacio = function (dudas, modelo) {
    var r = limpiarPlantilla({ titulo: 'FORMATO NUEVO', secciones: [{ tipo: 'checklist', titulo: 'Lista de chequeo', items: [{ titulo: 'Primer ítem a verificar' }] }] });
    return { borrador: r.formato, foto_id: archivo.getId(), avisos: r.avisos, dudas: dudas, modelo: modelo, confianza: 0 };
  };
  if (!gk && !qk) return vacio(['La nube no tiene llaves de IA: arma el formato a mano en la pantalla de revisión (la foto quedó guardada en Drive › Plantillas › Fotos).'], 'sin IA');
  var errores = [], crudo = '', modelo = '';
  if (gk) { try { crudo = visionGemini(gk, pr.getProperty('GEMINI_MODELO'), b64, instrucciones); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
  if (!crudo && qk) { try { crudo = visionGroq(qk, pr.getProperty('GROQ_VISION') || MODELO_VISION_GROQ, b64, instrucciones); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
  if (!crudo) return vacio(['La IA no pudo leer la foto ahora (' + errores.join(' · ').slice(0, 160) + '). Arma el formato a mano o vuelve a intentar.'], 'sin respuesta');

  var r = jsonDeTexto(crudo);
  var def = r && typeof r.formato === 'object' ? r.formato : r;
  if (!def || (!def.titulo && !def.secciones)) return vacio(['La IA no devolvió la estructura del formato. Arma el formato a mano o toma otra foto más derecha y con buena luz.'], modelo);
  var limpio = limpiarPlantilla(def);
  var dudas = (Array.isArray(r.dudas) ? r.dudas : []).map(function (x) { return texto(x, 200); }).slice(0, 12);
  return { borrador: limpio.formato, foto_id: archivo.getId(), avisos: limpio.avisos, dudas: dudas, modelo: modelo, confianza: Math.max(0, Math.min(1, Number(r.confianza) || 0)) };
}

// 2) Guardar (crear o editar) después de la revisión del administrador. Al editar, versión + 1.
function plantillaGuardar(b) {
  var t = tabla('plantillas'), lista = t.filas(), ahora = new Date().toISOString();
  var entrada = b.plantilla && typeof b.plantilla === 'object' ? b.plantilla : null;
  if (!entrada) throw err('Falta el formato', 400);
  // Un id que no está en la hoja (p. ej. una plantilla que propuso Arrego) se guarda como formato nuevo
  var previa = entrada.id ? lista.filter(function (p) { return p.id === String(entrada.id); })[0] || null : null;
  var id = previa ? previa.id : 'p-' + aleatorio(6).toLowerCase();
  var version = previa ? (Number(previa.version) || 1) + 1 : 1;
  var copia = JSON.parse(JSON.stringify(entrada)); copia.id = id; if (!previa && copia.codigo === 'PLANTILLA') delete copia.codigo; copia.version = version; copia.activo = previa ? previa.activo !== false && previa.activo !== 'false' : true;
  var r = limpiarPlantilla(copia, { id: id });
  var def = r.formato;
  if (!def.secciones.some(function (s) { return s.tipo !== 'area'; }) && def.encabezado.length < 4) r.avisos.push('El formato quedó con muy poco contenido: revísalo.');
  var cuerpo = JSON.stringify(def);
  if (cuerpo.length > MAX_PLANTILLA) throw err('El formato es demasiado grande: quita ítems o secciones', 413);
  var codigoRepetido = lista.filter(function (p) { return p.id !== id && String(p.codigo).toLowerCase() === def.codigo.toLowerCase(); })[0];
  if (codigoRepetido) throw err('Ya existe un formato con el código ' + def.codigo + ' (' + codigoRepetido.titulo + ')', 409);
  if (previa) {
    // La versión anterior no se pierde: queda en Drive › Plantillas › Versiones
    try { subcarpeta(carpetaPlantillas(), 'Versiones').createFile(Utilities.newBlob(String(previa.definicion || ''), 'application/json', id + ' v' + (Number(previa.version) || 1) + ' ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmmss') + '.json')); } catch (x) { /* sigue */ }
    previa.codigo = def.codigo; previa.titulo = def.titulo; previa.definicion = cuerpo; previa.version = version; previa.actualizado = ahora; previa.por = 'admin';
    if (b.foto_id && /^[\w-]{20,}$/.test(String(b.foto_id))) previa.foto_id = String(b.foto_id);
    t.actualizar(previa);
  } else {
    t.agregar({ id: id, codigo: def.codigo, titulo: def.titulo, definicion: cuerpo, version: version, activo: true, creado: ahora, actualizado: ahora, por: 'admin', foto_id: /^[\w-]{20,}$/.test(String(b.foto_id || '')) ? String(b.foto_id) : '' });
  }
  olvidarPlantillas(); cargarPlantillas(true);
  return { plantilla: { id: id, codigo: def.codigo, titulo: def.titulo, version: version, activo: def.activo, definicion: def }, avisos: r.avisos };
}

// 3) Activar / desactivar (nunca se borra)
function plantillaEstado(b) {
  var t = tabla('plantillas'), p = t.filas().filter(function (x) { return x.id === String(b.id || ''); })[0];
  if (!p) throw err('No encontré ese formato', 404);
  p.activo = b.activo === true || b.activo === 'true';
  p.actualizado = new Date().toISOString();
  var def = json(p.definicion, null); if (def) { def.activo = p.activo; p.definicion = JSON.stringify(def); }
  t.actualizar(p);
  olvidarPlantillas(); cargarPlantillas(true);
  return { ok: true, id: p.id, activo: p.activo };
}
