// =====================================================================================
//  HABILIDADES de Arrego · lo que sabe HACER (no solo responder).
//  Cada habilidad tiene: título, descripción, cuándo usarla, el pedido para la IA y una función de
//  REGLAS que arma el resultado con los datos reales y la biblioteca cuando no hay IA (sin llaves,
//  sin cupo o sin tiempo). Algunas devuelven además datos para botones de la app:
//    plan_seguimiento → tareas_propuestas (botón «Crear estas tareas», usa tarea_crear)
//    plantilla        → plantilla JSON con el esquema de FORMATOS (botón «Usar como formato»)
//  Aprendizaje: valoraciones 👍/👎, correcciones del administrador y patrones semanales quedan en la
//  tabla «lecciones» (nada se borra) y agente() las lee antes de responder.
// =====================================================================================

var HABILIDADES = {
  diagnostico: { titulo: 'Diagnóstico del equipo', admin: true, max: 1400, guardar: 'doc',
    descripcion: 'Estado del periodo con cifras: qué va bien, problemas por impacto, causas y plan corto.',
    cuando: '«¿Cómo vamos?», «diagnóstico del equipo», «estado general».',
    pedido: 'Haz el DIAGNÓSTICO del periodo: 1) resumen ejecutivo en 3 líneas; 2) qué está bien; 3) problemas en orden de impacto (con cifras); 4) causas probables; 5) plan de acción de 5 puntos con responsable sugerido y plazo; 6) qué medir la próxima semana.' },
  informe_completo: { titulo: 'Informe completo', admin: true, max: 2000, guardar: 'doc',
    descripcion: 'Informe gerencial del periodo: resumen, indicadores contra meta, auditores, Pareto, reclamos, tendencia, plan de acción y próximos pasos.',
    cuando: '«Informe completo», «informe mensual / semanal / del equipo», «reporte general».',
    pedido: 'Redacta el INFORME COMPLETO del periodo con títulos (#): 1) Resumen ejecutivo (resultado, problema principal, decisión que se pide); 2) Indicadores contra meta (tabla de texto); 3) Auditores en rojo y amarillo con su plan; 4) Pareto de hallazgos y causas; 5) Reclamos de tienda; 6) Tendencia frente al periodo anterior y reincidencias; 7) Plan de acción (Qué · Quién · Cuándo · Cómo se mide); 8) Próximos pasos.' },
  informe_auditor: { titulo: 'Informe de un auditor', admin: true, max: 1400, guardar: 'doc', auditor: true,
    descripcion: 'Desempeño de un auditor con evidencia, fortalezas, oportunidades y plan individual.',
    cuando: '«Informe del auditor Ana», «reporte de SAP 500…».',
    pedido: 'Redacta el INFORME DE DESEMPEÑO del auditor indicado: datos del periodo, fortalezas, oportunidades con evidencia (cifras y hallazgos), compromisos y plan de mejora individual con fechas, y cómo dar la retroalimentación en piso.' },
  plan_accion: { titulo: 'Plan de acción', admin: true, max: 1300, guardar: 'doc',
    descripcion: 'Tabla Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide para los problemas del periodo.',
    cuando: '«Plan de acción», «plan de mejora».',
    pedido: 'Arma un PLAN DE ACCIÓN en tabla de texto (Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide) para los 3 a 6 problemas más importantes del periodo. Cada acción con fecha concreta y un indicador de cierre.' },
  plan_seguimiento: { titulo: 'Plan de seguimiento', admin: true, max: 2000, guardar: 'hoja',
    descripcion: 'Plan completo de seguimiento de auditorías: objetivo, alcance, programa por semanas, qué formato aplica cada auditor y con qué frecuencia según riesgo y desempeño, metas, responsables, calibración y revisión. Devuelve las tareas para crearlas.',
    cuando: '«Plan de seguimiento», «programa de auditorías», «cronograma de auditorías».',
    pedido: 'Redacta el PLAN DE SEGUIMIENTO DE AUDITORÍAS DE DESPACHO con títulos (#): 1) Objetivo; 2) Alcance; 3) Metas; 4) Criterios de frecuencia según riesgo y desempeño; 5) Programa por semanas y por auditor (usa EXACTAMENTE el PROGRAMA CALCULADO que te doy, no inventes otro); 6) Responsables; 7) Calibración entre auditores y supervisor; 8) Revisión y ajuste del plan; 9) Riesgos a vigilar (Pareto y reincidencias).' },
  plantilla: { titulo: 'Plantilla nueva', admin: true, max: 1600, guardar: 'formato',
    descripcion: 'Crea una lista de chequeo nueva (título, encabezado, ítems con críticos) lista para usarse como formato.',
    cuando: '«Crea una plantilla / lista de chequeo / formato nuevo para …».',
    pedido: 'Crea una PLANTILLA_JSON de lista de chequeo para lo que pide el usuario. Responde SOLO con un JSON (sin texto antes ni después) así: {"titulo":"…","descripcion":"…","instrucciones":"…","encabezado":[{"id":"ruta","etiqueta":"Ruta / Área","tipo":"texto|numero|fecha|hora|opciones","opciones":[],"requerido":true}],"items":[{"titulo":"…","texto":"qué se verifica y cómo","critico":true}],"observaciones":"Hallazgos y acciones"}. Entre 8 y 15 ítems verificables (sí/no), al menos 3 críticos, en español de Colombia. No incluyas auditor ni SAP ni fecha en el encabezado: la app los pone sola.' },
  analisis_tendencia: { titulo: 'Análisis de tendencia', admin: true, max: 1500, guardar: 'doc',
    descripcion: 'Compara el periodo con el anterior: indicadores que suben o bajan, hallazgos nuevos o que se repiten y reincidencias por ítem y auditor.',
    cuando: '«Tendencia», «compara con el mes anterior», «reincidencias», «evolución».',
    pedido: 'Haz el ANÁLISIS DE TENDENCIA con la COMPARACIÓN DE PERIODOS que te doy: 1) qué mejoró y qué empeoró (con cifras antes → ahora); 2) hallazgos nuevos y los que se repiten; 3) reincidencias por ítem y por auditor; 4) qué significa para la operación; 5) 3 a 5 acciones con responsable y fecha.' },
  reclamos: { titulo: 'Análisis de reclamos', admin: true, max: 1200, guardar: 'doc',
    descripcion: 'Reclamos de tienda: tipos, críticos, abiertos, causa raíz probable y acciones.',
    cuando: '«Reclamos», «novedades de tienda».',
    pedido: 'Analiza los RECLAMOS DE TIENDA del periodo: tipos, críticos, abiertos, auditores y causas que se repiten; propone causa raíz probable (5 porqués) y acciones para que no se repitan.' },
  retroalimentacion: { titulo: 'Retroalimentación', admin: true, max: 1000, guardar: 'doc', auditor: true,
    descripcion: 'Guion de retroalimentación en piso para un auditor: reconocer, corregir con evidencia, compromisos y verificación.',
    cuando: '«Retroalimentación para Beto», «feedback».',
    pedido: 'Prepara la RETROALIMENTACIÓN EN PISO para el auditor indicado: qué reconocer, qué corregir (con evidencia), compromisos concretos y cuándo se vuelve a verificar. Tono respetuoso y directo.' },
  correo: { titulo: 'Correo', admin: false, max: 1000, guardar: 'doc',
    descripcion: 'Correo profesional listo para Outlook/Office, Gmail, Teams y WhatsApp: asunto, para/CC sugeridos, cuerpo con formato, firma y tono según la plataforma.',
    cuando: '«Redacta un correo», «mensaje para el jefe», «correo para Outlook / Teams / WhatsApp».',
    pedido: 'Redacta un CORREO profesional sobre lo que pide el usuario, con las cifras del periodo. Formato EXACTO: primera línea «Asunto: …» (concreto, máx. 90 caracteres); segunda «Para: …» (rol o correo sugerido); tercera «CC: …» (o «CC: ninguno»); luego línea en blanco y el cuerpo: saludo, primera línea con el mensaje principal, datos en viñetas (-), petición clara con fecha y cierre. Sin firma (la app la pone). Tono formal para Outlook/Office; si el usuario pide Teams o WhatsApp, más corto y directo.' },
  pregunta: { titulo: 'Pregunta', admin: false, max: 900,
    descripcion: 'Responde dudas de auditoría, inventarios, redacción y procesos con la biblioteca.',
    cuando: 'Cualquier otra pregunta.',
    pedido: 'Responde la pregunta del usuario.' },
};

// Lista pública del catálogo (para la app y para que Arrego explique qué sabe hacer)
function habilidadesLista() {
  return Object.keys(HABILIDADES).map(function (k) { var h = HABILIDADES[k]; return { id: k, titulo: h.titulo, descripcion: h.descripcion, cuando: h.cuando, solo_admin: !!h.admin }; });
}

function sinTildes(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

// ¿Qué habilidad pide este texto? (el orden importa: lo más específico primero)
function detectarHabilidad(m) {
  var t = sinTildes(m);
  if (/plantilla/.test(t)) return 'plantilla';
  if (/plan (completo )?de seguimiento|seguimiento (completo )?(a|de) (las )?auditorias|programa de auditoria|cronograma|plan de auditorias/.test(t)) return 'plan_seguimiento';
  if (/(crea|crear|arma|armar|haz|hazme|disena|disenar|elabora|genera|nueva|nuevo|propon).{0,30}(lista de (chequeo|verificacion)|checklist|formato)|formato nuevo/.test(t)) return 'plantilla';
  if (/tendencia|reincidenc|evolucion|compar(a|ar|acion|e)\b.*(periodo|mes|semana)|(mes|semana|periodo) anterior/.test(t)) return 'analisis_tendencia';
  if (/(informe|reporte) (completo|general|gerencial|mensual|semanal|del equipo|del periodo|del mes)/.test(t)) return 'informe_completo';
  if (/diagnost|como vamos|como va el equipo|estado general/.test(t)) return 'diagnostico';
  if (/informe|reporte/.test(t) && /auditor|de [a-z]+ [a-z]+|sap/.test(t)) return 'informe_auditor';
  if (/plan de accion|plan de mejora/.test(t)) return 'plan_accion';
  if (/correo|email|mensaje para/.test(t)) return 'correo';
  if (/reclamo|novedad(es)? de tienda/.test(t)) return 'reclamos';
  if (/retroaliment|feedback/.test(t)) return 'retroalimentacion';
  return 'pregunta';
}

// ---------------------------------------------------------------- planificador de tareas complejas
// Parte el pedido en pasos (máx. 5) cuando trae varias cosas: «haz el diagnóstico y luego un plan de acción
// y redacta el correo». Si todo es una sola habilidad, es un solo paso.
var MAX_PASOS = 5;
function planificar(mensaje, forzada) {
  if (forzada && HABILIDADES[forzada]) return [{ habilidad: forzada, pedido: mensaje }];
  var partes = String(mensaje || '')
    .split(/\n+|;|\s*(?:^|\s)\d[.)]\s+|\s+(?:y luego|luego|despu[eé]s|adem[aá]s|tambi[eé]n|y por [uú]ltimo|por [uú]ltimo|y finalmente|finalmente)[\s,:]+/i)
    .map(function (p) { return String(p || '').trim(); }).filter(function (p) { return p.length >= 4; });
  var finas = [];
  partes.forEach(function (p) {
    p.split(/,?\s+y\s+(?=(?:haz|hazme|has|arma|armar|crea|crear|redacta|redactar|prepara|preparar|genera|generar|elabora|analiza|compara|escribe|propon|prop[oó]n|dame|saca|env[ií]a|un |una |el |la )\b)/i)
      .forEach(function (x) { if (x.trim().length >= 4) finas.push(x.trim()); });
  });
  var pasos = [];
  finas.forEach(function (p) {
    var h = detectarHabilidad(p);
    var ultimo = pasos[pasos.length - 1];
    if (ultimo && (ultimo.habilidad === h || h === 'pregunta')) { ultimo.pedido += ' · ' + p; return; }
    pasos.push({ habilidad: h, pedido: p });
  });
  var utiles = pasos.filter(function (p) { return p.habilidad !== 'pregunta'; });
  if (utiles.length <= 1) return [{ habilidad: utiles.length ? utiles[0].habilidad : detectarHabilidad(mensaje), pedido: mensaje }];
  return pasos.slice(0, MAX_PASOS);
}

// ---------------------------------------------------------------- fechas (texto AAAA-MM-DD)
function sumarDias(f, n) { var d = new Date(String(f).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function diaSemana(f) { return new Date(String(f).slice(0, 10) + 'T12:00:00Z').getUTCDay(); }
function diasEntre(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }
function proximoLunes(f) { var d = diaSemana(f); return sumarDias(f, d === 1 ? 7 : (8 - d) % 7 || 7); }

// ---------------------------------------------------------------- análisis que comparten las habilidades
function claveHallazgo(r, h) {
  var m = r.metricas || {};
  var c = r.formato === 'f2' ? String(h.item).replace(/^Pallet \d+ · /, '') : r.formato === 'f5' ? (m.tipo || 'Reclamo') : String(h.item || '');
  return (NOMBRES_FORMATO[r.formato] || r.formato) + ' · ' + c.slice(0, 80);
}

// Hallazgos que el MISMO auditor repite (2 o más veces) en el rango
function reincidencias(registros, auditores, desde, hasta) {
  var nombres = {}; (auditores || []).forEach(function (a) { nombres[a.id] = a.nombre; });
  var cuenta = {};
  (registros || []).forEach(function (r) {
    var f = String(r.fecha || '').slice(0, 10);
    if ((desde && f < desde) || (hasta && f > hasta)) return;
    ((r.metricas || {}).hallazgos || []).forEach(function (h) {
      var k = r.auditor_id + '|' + claveHallazgo(r, h);
      cuenta[k] = cuenta[k] || { auditor_id: r.auditor_id, auditor: nombres[r.auditor_id] || '(sin perfil)', item: claveHallazgo(r, h), n: 0, criticos: 0, ultima: '' };
      cuenta[k].n++; if (h.critico) cuenta[k].criticos++; if (f > cuenta[k].ultima) cuenta[k].ultima = f;
    });
  });
  return Object.keys(cuenta).map(function (k) { return cuenta[k]; }).filter(function (x) { return x.n >= 2; })
    .sort(function (a, b) { return b.n - a.n || b.criticos - a.criticos; }).slice(0, 15);
}

// Periodo actual contra el anterior de igual duración
var INDICADORES_TENDENCIA = [
  ['registros', 'Formatos registrados', 1, ''], ['notaPromedio', 'Nota mensual promedio', 1, ' / 5'], ['conformidad', 'Conformidad en muelle', 1, '%'],
  ['exactitud', 'Exactitud por conteo ciego', 1, '%'], ['vehiculosAptos', 'Vehículos aptos', 1, '%'], ['reclamos', 'Reclamos de tienda', -1, ''],
  ['criticos', 'Reclamos críticos', -1, ''], ['reprocesos', 'Reprocesos en muelle', -1, ''], ['tareasCumplimiento', 'Cumplimiento de tareas', 1, '%'],
];
function compararPeriodos(d, desde, hasta, nave) {
  var fin = hasta || hoyCol(), largo = Math.max(1, diasEntre(desde, fin) + 1);
  var pDesde = sumarDias(desde, -largo), pHasta = sumarDias(desde, -1);
  var ahora = armarTablero(d, { desde: desde, hasta: hasta || '', nave: nave || '' });
  var antes = armarTablero({ registros: d.registros, auditores: d.auditores, tareas: [] }, { desde: pDesde, hasta: pHasta, nave: nave || '' });
  var cambios = INDICADORES_TENDENCIA.map(function (x) {
    var a = antes.resumen[x[0]], b = ahora.resumen[x[0]];
    if (a === null || a === undefined || b === null || b === undefined) return { id: x[0], indicador: x[1], antes: a === undefined ? null : a, ahora: b === undefined ? null : b, delta: null, estado: 'sin dato', unidad: x[3] };
    var delta = Math.round((b - a) * 10) / 10;
    return { id: x[0], indicador: x[1], antes: a, ahora: b, delta: delta, unidad: x[3], estado: delta === 0 ? 'igual' : (delta * x[2] > 0 ? 'mejora' : 'empeora') };
  });
  var pa = {}, pb = {};
  antes.pareto.forEach(function (p) { pa[p.item] = p.n; });
  ahora.pareto.forEach(function (p) { pb[p.item] = p.n; });
  var items = Object.keys(pb).concat(Object.keys(pa).filter(function (k) { return !(k in pb); }));
  var pareto = items.map(function (k) { var a = pa[k] || 0, b = pb[k] || 0; return { item: k, antes: a, ahora: b, estado: !a ? 'nuevo' : !b ? 'desapareció' : b > a ? 'sube' : b < a ? 'baja' : 'se repite' }; })
    .sort(function (x, y) { return y.ahora - x.ahora || y.antes - x.antes; }).slice(0, 12);
  var porId = {}; antes.auditores.forEach(function (a) { porId[a.id] = a; });
  var auds = ahora.auditores.map(function (a) { var p = porId[a.id] || {}; return { nombre: a.nombre, semaforoAntes: p.semaforo || 'gris', semaforo: a.semaforo, confAntes: p.conformidad === undefined ? null : p.conformidad, conf: a.conformidad, notaAntes: p.nota === undefined ? null : p.nota, nota: a.nota, reclamos: a.reclamos, reclamosAntes: p.reclamos || 0 }; });
  return { actual: { desde: desde, hasta: fin, resumen: ahora.resumen }, previo: { desde: pDesde, hasta: pHasta, resumen: antes.resumen }, cambios: cambios, pareto: pareto, auditores: auds,
    reincidencias: reincidencias(d.registros, d.auditores, pDesde, fin), tablero: ahora };
}
function tendenciaTexto(c) {
  var l = ['COMPARACIÓN DE PERIODOS: ahora ' + c.actual.desde + ' a ' + c.actual.hasta + ' · antes ' + c.previo.desde + ' a ' + c.previo.hasta];
  c.cambios.forEach(function (x) { l.push('- ' + x.indicador + ': ' + (x.antes === null ? '—' : x.antes + x.unidad) + ' → ' + (x.ahora === null ? '—' : x.ahora + x.unidad) + (x.delta === null ? '' : ' (' + (x.delta > 0 ? '+' : '') + x.delta + ', ' + x.estado + ')')); });
  if (c.pareto.length) l.push('Hallazgos (antes → ahora): ' + c.pareto.map(function (p) { return p.item + ' ' + p.antes + '→' + p.ahora + ' (' + p.estado + ')'; }).join('; '));
  if (c.reincidencias.length) l.push('Reincidencias (mismo auditor y mismo ítem): ' + c.reincidencias.map(function (r) { return r.auditor + ' · ' + r.item + ' ×' + r.n; }).join('; '));
  var cambiaron = c.auditores.filter(function (a) { return a.semaforo !== a.semaforoAntes; });
  if (cambiaron.length) l.push('Auditores que cambiaron de semáforo: ' + cambiaron.map(function (a) { return a.nombre + ' ' + a.semaforoAntes + '→' + a.semaforo; }).join('; '));
  return l.join('\n');
}

// ---------------------------------------------------------------- plan de seguimiento (programa y tareas)
var FESTIVOS_FIJOS = ['01-01', '05-01', '07-20', '08-07', '12-08', '12-25']; // festivos de fecha fija en Colombia
var RIESGO_DE = { rojo: 'alto', amarillo: 'medio', verde: 'bajo', gris: 'sin datos' };
// Cada cuántas semanas aplica cada formato según el riesgo (0 = no se programa; f5 es reactivo)
var FRECUENCIAS = {
  alto: { f2: 1, f4: 1, f3: 2 },
  medio: { f2: 1, f4: 2, f3: 2 },
  bajo: { f2: 2, f4: 4, f3: 4 },
  'sin datos': { f2: 1, f4: 2, f3: 4 },
};
function semanasDe(texto, def) {
  var t = sinTildes(texto), m = t.match(/(\d{1,2})\s*semanas?/), mm = t.match(/(\d{1,2})\s*mes(es)?/);
  var n = m ? Number(m[1]) : mm ? Number(mm[1]) * 4 : /trimestr/.test(t) ? 12 : /\bmes\b|mensual/.test(t) ? 4 : (def || 4);
  return Math.max(1, Math.min(12, n));
}
function programaSeguimiento(t, d, opciones) {
  var semanas = opciones.semanas || 4, inicio = opciones.inicio || proximoLunes(hoyCol());
  var activos = {}; (d.auditores || []).forEach(function (a) { if (a.activo !== false) activos[a.id] = a; });
  var reinc = reincidencias(d.registros, d.auditores, sumarDias(hoyCol(), -60), '');
  var auds = t.auditores.filter(function (a) { return activos[a.id]; });
  var existe = function (f) { try { return !!formato(f); } catch (x) { return false; } };
  var porAuditor = [], tareas = [];
  auds.forEach(function (a, idx) {
    var riesgo = RIESGO_DE[a.semaforo] || 'sin datos', fr = JSON.parse(JSON.stringify(FRECUENCIAS[riesgo]));
    var motivos = a.alertas.slice();
    if (a.criticos) { fr.f4 = 1; motivos.push('reclamos críticos: conteo ciego cada semana'); }
    if (/fr[ií]o/i.test(a.nave || '')) { fr.f3 = Math.min(fr.f3, riesgo === 'alto' ? 1 : 2); motivos.push('nave de fríos: cargue y temperatura más seguido'); }
    var rein = reinc.filter(function (r) { return r.auditor_id === a.id; });
    if (rein.length) { fr.f2 = 1; motivos.push('reincide en: ' + rein.slice(0, 2).map(function (r) { return r.item; }).join(', ')); }
    if (!a.registros) motivos.push('sin formatos: se toma línea base');
    var plan = { auditor_id: a.id, auditor: a.nombre, sap: a.sap, nave: a.nave, riesgo: riesgo, semaforo: a.semaforo, frecuencia: fr, motivo: motivos.join('; ') || 'desempeño dentro de meta', semanas: [] };
    for (var s = 0; s < semanas; s++) {
      var lunes = sumarDias(inicio, s * 7), viernes = sumarDias(lunes, 4), fs = [];
      if (FESTIVOS_FIJOS.indexOf(viernes.slice(5)) >= 0) viernes = sumarDias(viernes, -1); // festivo: vence el jueves
      ['f2', 'f4', 'f3'].forEach(function (f) { var c = fr[f]; if (c && (s + idx) % c === 0 && existe(f)) fs.push(f); });
      if (sumarDias(lunes, 11).slice(0, 7) !== sumarDias(lunes, 4).slice(0, 7) && existe('f1')) fs.unshift('f1'); // último viernes del mes: evaluación mensual
      if (!fs.length) continue;
      plan.semanas.push({ semana: s + 1, vence: viernes, formatos: fs });
      tareas.push({ auditor_id: a.id, auditor: a.nombre, sap: a.sap, nave: a.nave || '', riesgo: riesgo, semana: s + 1, vence: viernes, formatos: fs,
        titulo: 'Seguimiento S' + (s + 1) + ' (' + lunes.slice(5) + ' a ' + viernes.slice(5) + ')', nota: 'Plan de seguimiento · riesgo ' + riesgo + '. ' + (plan.motivo || '') });
    }
    porAuditor.push(plan);
  });
  return { inicio: inicio, fin: sumarDias(inicio, semanas * 7 - 3), semanas: semanas, auditores: porAuditor, tareas: tareas.slice(0, 80), reincidencias: reinc };
}
function nombresFormatos(fs) { return (fs || []).map(function (f) { return NOMBRES_FORMATO[f] || f; }).join(', '); }
function programaTexto(p) {
  var l = ['PROGRAMA CALCULADO: ' + p.semanas + ' semana(s), del ' + p.inicio + ' al ' + p.fin + ' · ' + p.tareas.length + ' tareas'];
  p.auditores.forEach(function (a) {
    l.push('- ' + a.auditor + ' (SAP ' + a.sap + ', ' + (a.nave || 'sin nave') + ') · riesgo ' + a.riesgo + ' · ' + a.motivo);
    a.semanas.forEach(function (s) { l.push('   S' + s.semana + ' (vence ' + s.vence + '): ' + nombresFormatos(s.formatos)); });
  });
  return l.join('\n');
}

// ---------------------------------------------------------------- plantillas (esquema de FORMATOS)
var BANCOS_PLANTILLA = [
  { re: /devoluc|averia|retorno|logistica inversa/, tema: 'Devoluciones y averías', items: [
    ['Documento de devolución', 'La devolución llega con soporte (remisión o acta) firmado por la tienda y el transportador.', true],
    ['Cantidades contra soporte', 'Las unidades recibidas coinciden con el soporte; las diferencias quedan anotadas.', true],
    ['Clasificación', 'Se separa lo apto para reingreso, lo averiado y lo vencido en zonas marcadas.', true],
    ['Producto vencido o próximo a vencer', 'Se identifica y bloquea en el sistema; no vuelve a picking.', true],
    ['Estado de empaques', 'Se registran cajas rotas, húmedas o aplastadas con foto.', false],
    ['Causa de la devolución', 'Se anota la causa (faltante, trocado, avería, vencido, pedido errado).', false],
    ['Registro en sistema', 'La devolución queda registrada el mismo día.', false],
    ['Orden y señalización', 'La zona de devoluciones está ordenada y señalizada.', false] ] },
  { re: /recib|recepcion|proveedor|descargue/, tema: 'Recibo de mercancía', items: [
    ['Cita y documentos', 'El vehículo llega con cita, orden de compra y factura o remisión.', false],
    ['Estado del vehículo', 'Carrocería limpia, sin olores ni plagas; precinto íntegro y coincide con el documento.', true],
    ['Conteo ciego', 'Se cuenta sin ver la orden y luego se compara; diferencias anotadas.', true],
    ['Fechas de vencimiento', 'Vida útil mínima de recibo cumplida (FEFO).', true],
    ['Temperatura (fríos)', 'Producto refrigerado o congelado dentro de rango al abrir.', true],
    ['Empaques e integridad', 'Sin cajas rotas, húmedas o aplastadas; averías con foto.', false],
    ['Rotulado y lote', 'Cada pallet queda rotulado con lote y vencimiento.', false],
    ['Registro en sistema', 'El recibo se cierra en el sistema con las cantidades reales.', false] ] },
  { re: /frio|temperatura|refriger|congel|cadena de frio/, tema: 'Cadena de frío', items: [
    ['Preenfriado del vehículo', 'Unidad de frío encendida y en rango antes de cargar.', true],
    ['Temperatura de producto', 'Muestra de producto dentro del rango de la ficha técnica.', true],
    ['Tiempo fuera de frío', 'El producto no supera el tiempo máximo en muelle.', true],
    ['Puertas y cortinas', 'Puertas cerradas entre maniobras; cortinas en buen estado.', false],
    ['Registro de temperatura', 'Se anota la temperatura del vehículo y del producto con hora.', false],
    ['Separación', 'Congelados y refrigerados separados según ruta.', false],
    ['Termómetro', 'Termómetro calibrado y limpio.', false],
    ['Precinto', 'Precinto puesto y anotado antes de salir.', true] ] },
  { re: /cargue|vehicul|camion|precinto|transport/, tema: 'Cargue de vehículo', fuente: 'ITEMS_VEHICULO' },
  { re: /pallet|muelle|estiba|paletiz|liberacion|despacho/, tema: 'Verificación de pallets en muelle', fuente: 'ITEMS_PALLET' },
  { re: /5s|orden|aseo|limpieza|seguridad|sst|epp|montacarga/, tema: 'Orden, aseo y seguridad (5S y SST)', items: [
    ['Uso de EPP', 'Todo el personal usa botas, chaleco y guantes según la tarea.', true],
    ['Equipos de manejo', 'Montacargas y estibadoras con prealistamiento del día y operador autorizado.', true],
    ['Pasillos despejados', 'Pasillos y salidas de emergencia libres.', true],
    ['Orden en precargue', 'Pallets en su zona, sin invadir pasillos.', false],
    ['Aseo', 'Sin derrames, plástico ni residuos en el piso.', false],
    ['Señalización', 'Zonas y muelles señalizados y visibles.', false],
    ['Extintores y botiquín', 'Accesibles, cargados y con inspección al día.', false],
    ['Disposición de residuos', 'Vinipel, cartón y madera en sus puntos.', false] ] },
  { re: /inventario|conteo|picking|ubicacion|exactitud/, tema: 'Conteo e inventario', items: [
    ['Conteo ciego', 'Se cuenta sin ver la cantidad del sistema.', true],
    ['Referencia correcta', 'El código del producto coincide con la ubicación y la etiqueta.', true],
    ['Diferencias anotadas', 'Toda diferencia queda con faltante/sobrante/trocado y causa.', true],
    ['Presentaciones parecidas', 'Se verifica sabor, tamaño y gramaje en referencias parecidas.', false],
    ['Vencimientos', 'Se revisa FEFO en la ubicación contada.', false],
    ['Ubicación ordenada', 'Una referencia por ubicación, sin mezcla de lotes.', false],
    ['Registro inmediato', 'El ajuste o novedad se reporta el mismo turno.', false],
    ['Firma del responsable', 'El conteo queda firmado por quien contó y quien verificó.', false] ] },
];
function slugPlantilla(t) { return sinTildes(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'plantilla'; }
function temaDe(mensaje) {
  var t = sinTildes(mensaje), m = t.match(/(?:plantilla|lista de (?:chequeo|verificacion)|checklist|formato)(?: nuevo| nueva)?(?: de (?:chequeo|verificacion))?\s+(?:para|de|sobre|del|de la|en)\s+(.{3,80})/);
  var tema = m ? m[1].replace(/[.?!].*$/, '').trim() : '';
  return tema ? tema.charAt(0).toUpperCase() + tema.slice(1) : '';
}
function plantillaPorReglas(mensaje) {
  // Se elige el banco de ítems con más palabras del pedido (a igualdad, el primero de la lista)
  var t = sinTildes(mensaje), b = BANCOS_PLANTILLA[4], mejor = 0;
  BANCOS_PLANTILLA.forEach(function (x) { var n = (t.match(new RegExp(x.re.source, 'g')) || []).length; if (n > mejor) { mejor = n; b = x; } });
  var items = b.fuente === 'ITEMS_VEHICULO' ? ITEMS_VEHICULO.map(function (i) { return [i.titulo, i.texto, i.critico]; })
    : b.fuente === 'ITEMS_PALLET' ? ITEMS_PALLET.map(function (i) { return [i.titulo, i.texto, i.critico]; }) : b.items;
  var tema = temaDe(mensaje) || b.tema;
  return normalizarPlantilla({ titulo: 'Lista de chequeo – ' + tema, descripcion: 'Lista de chequeo de ' + b.tema.charAt(0).toLowerCase() + b.tema.slice(1) + ' en el CEDI (creada por Arrego).',
    instrucciones: 'Marque Sí / No / N/A en cada ítem. Todo «No» lleva el hallazgo escrito y, si es crítico, se corrige antes de liberar.',
    items: items.map(function (i) { return { titulo: i[0], texto: i[1], critico: i[2] }; }), observaciones: 'Hallazgos, acciones y compromisos' }, mensaje);
}
var TIPOS_CAMPO = ['texto', 'numero', 'fecha', 'hora', 'mes', 'opciones', 'area'];
// Lleva lo que venga (de la IA o de reglas) al esquema de FORMATOS. Devuelve null si no hay ítems.
function normalizarPlantilla(p, mensaje) {
  if (!p || typeof p !== 'object') return null;
  var cl = (p.secciones || []).filter(function (s) { return s && s.tipo === 'checklist'; })[0];
  var crudos = Array.isArray(p.items) ? p.items : cl ? cl.items : [];
  var items = (crudos || []).filter(function (i) { return i && (i.titulo || i.texto); }).slice(0, 30).map(function (i, k) {
    return { n: k + 1, titulo: texto(i.titulo || i.texto, 80).trim(), texto: texto(i.texto || i.titulo, 220).trim(), critico: i.critico === true || i.critico === 'true' || i.critico === 'si' };
  });
  if (items.length < 3) return null;
  if (!items.some(function (i) { return i.critico; })) items[0].critico = true;
  var titulo = texto(p.titulo || ('Lista de chequeo – ' + (temaDe(mensaje) || 'despacho')), 90).trim();
  var usados = { fecha: 1, auditor: 1, sap: 1, nave: 1, turno: 1 };
  var extra = (Array.isArray(p.encabezado) ? p.encabezado : []).filter(function (c) { return c && (c.etiqueta || c.id); }).map(function (c) {
    var id = slugPlantilla(c.id || c.etiqueta).replace(/-/g, '_').slice(0, 24), tipo = TIPOS_CAMPO.indexOf(c.tipo) >= 0 ? c.tipo : 'texto';
    var o = { id: id, etiqueta: texto(c.etiqueta || c.id, 60), tipo: tipo };
    if (tipo === 'opciones') { o.opciones = (Array.isArray(c.opciones) ? c.opciones : []).map(function (x) { return texto(x, 40); }).filter(String).slice(0, 12); if (o.opciones.length < 2) { o.tipo = 'texto'; delete o.opciones; } }
    if (c.requerido) o.requerido = true;
    return o;
  }).filter(function (c) { if (usados[c.id]) return false; usados[c.id] = 1; return true; }).slice(0, 6);
  if (!extra.length) extra.push({ id: 'ruta', etiqueta: 'Ruta / Área auditada', tipo: 'texto', requerido: true });
  var corto = titulo.replace(/^lista de chequeo\s*[–-]\s*/i, '').slice(0, 40);
  return {
    id: 'p-' + slugPlantilla(corto), codigo: 'PLANTILLA', titulo: titulo.toUpperCase(), subtitulo: 'LISTA DE CHEQUEO', corto: corto.charAt(0).toUpperCase() + corto.slice(1),
    descripcion: texto(p.descripcion || 'Lista de chequeo creada por Arrego.', 200), instrucciones: texto(p.instrucciones || 'Marque Sí / No / N/A; todo «No» lleva el hallazgo escrito.', 300),
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'auditor', etiqueta: 'Auditor', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'nave', etiqueta: 'Nave', tipo: 'opciones', opciones: NAVES, de: 'nave' },
      { id: 'turno', etiqueta: 'Turno', tipo: 'opciones', opciones: TURNOS, de: 'turno' },
    ].concat(extra),
    secciones: [
      { tipo: 'checklist', id: 'items', titulo: texto(p.titulo_items || 'Ítems a verificar', 80), escala: 'sino', items: items },
      { tipo: 'area', id: 'observaciones', etiqueta: texto(p.observaciones || 'Hallazgos, acciones y compromisos', 80) },
    ],
    firmas: [{ id: 'firma_auditor', etiqueta: 'Firma del Auditor', pie: 'Nombre y SAP' }, { id: 'firma_supervisor', etiqueta: 'Firma del Supervisor', pie: 'Nombre y Cargo' }],
    personalizado: true, creado_por: 'Arrego',
  };
}
// Revisión del esquema (la usan las pruebas y la nube antes de devolver la plantilla)
function validarPlantilla(p) {
  var e = [];
  if (!p || typeof p !== 'object') return ['no es un objeto'];
  ['id', 'codigo', 'titulo', 'corto'].forEach(function (k) { if (!p[k] || typeof p[k] !== 'string') e.push('falta ' + k); });
  if (!Array.isArray(p.encabezado) || !p.encabezado.length) e.push('falta encabezado');
  (p.encabezado || []).forEach(function (c) { if (!c.id || !c.etiqueta || ['auto'].concat(TIPOS_CAMPO).indexOf(c.tipo) < 0) e.push('campo inválido ' + c.id); if (c.tipo === 'opciones' && !(c.opciones || []).length) e.push('opciones vacías ' + c.id); });
  if (!(p.encabezado || []).some(function (c) { return c.tipo === 'auto' && c.de === 'nombre'; })) e.push('sin auditor automático');
  var cl = (p.secciones || []).filter(function (s) { return s.tipo === 'checklist'; });
  if (!cl.length) e.push('sin sección checklist');
  cl.forEach(function (s) {
    if (!s.id || !s.titulo) e.push('checklist sin id o título');
    (s.items || []).forEach(function (i, k) { if (i.n !== k + 1 || !i.titulo || !i.texto || typeof i.critico !== 'boolean') e.push('ítem inválido ' + (k + 1)); });
    if ((s.items || []).length < 3) e.push('menos de 3 ítems');
  });
  (p.secciones || []).forEach(function (s) { if (['checklist', 'area', 'campos'].indexOf(s.tipo) < 0) e.push('sección desconocida ' + s.tipo); if (s.tipo === 'area' && (!s.id || !s.etiqueta)) e.push('área sin id o etiqueta'); });
  return e;
}
function plantillaTexto(p) {
  var l = ['# ' + p.titulo, p.descripcion, '', 'Encabezado: ' + p.encabezado.map(function (c) { return c.etiqueta + (c.tipo === 'auto' ? ' (automático)' : ''); }).join(' · '), '', '## Ítems (Sí / No / N/A)'];
  p.secciones.forEach(function (s) {
    if (s.tipo === 'checklist') s.items.forEach(function (i) { l.push(i.n + '. ' + i.titulo + (i.critico ? ' [CRÍTICO]' : '') + ': ' + i.texto); });
    if (s.tipo === 'area') l.push('', '## ' + s.etiqueta);
  });
  l.push('', 'Instrucciones: ' + p.instrucciones, 'Críticos: ' + p.secciones[0].items.filter(function (i) { return i.critico; }).length + ' de ' + p.secciones[0].items.length + '. Con el botón «Usar como formato» queda disponible para llenar en la app.');
  return l.join('\n');
}

// ---------------------------------------------------------------- preparar (datos extra por habilidad, antes de la IA)
function prepararHabilidad(h, ctx, pedido) {
  var ex = {};
  if (h === 'plan_seguimiento' && ctx.tablero) {
    ex.programa = programaSeguimiento(ctx.tablero, ctx.d, { semanas: semanasDe(pedido, 4) });
    ex.paraIA = programaTexto(ex.programa);
  }
  if ((h === 'analisis_tendencia' || h === 'informe_completo') && ctx.d) {
    ex.tendencia = compararPeriodos(ctx.d, ctx.desde, ctx.hasta, ctx.nave);
    ex.paraIA = tendenciaTexto(ex.tendencia);
  }
  if (h === 'plantilla') ex.base = plantillaPorReglas(pedido);
  return ex;
}

// ---------------------------------------------------------------- resultados por REGLAS (sin IA)
var QUIEN_ACCION = [[/picking|referenc|exactitud/i, 'Líder de picking'], [/transporte|vehicul|frio/i, 'Coordinador de transporte'], [/reclamo|FEFO|causa raiz|causa raíz/i, 'Analista de calidad y supervisor'],
  [/tarea|WhatsApp|carga de formatos/i, 'Administrador de la app'], [/auditor|retroaliment|evaluaci/i, 'Supervisor de auditoría']];
function quienPara(t) { for (var i = 0; i < QUIEN_ACCION.length; i++) if (QUIEN_ACCION[i][0].test(t)) return QUIEN_ACCION[i][1]; return 'Supervisor de despacho'; }
function medidaPara(t) {
  if (/conformidad/i.test(t)) return 'Conformidad en muelle ≥ ' + METAS.conformidad + '%';
  if (/exactitud/i.test(t)) return 'Exactitud por conteo ciego ≥ ' + METAS.exactitud + '%';
  if (/reclamo/i.test(t)) return '0 reclamos críticos y abiertos cerrados';
  if (/veh[ií]culo/i.test(t)) return 'Vehículos aptos ≥ ' + METAS.aptos + '%';
  if (/tarea/i.test(t)) return 'Cumplimiento de tareas ≥ ' + METAS.tareas + '%';
  if (/auditor/i.test(t)) return 'Semáforo del auditor en verde y nota ≥ ' + METAS.nota;
  return 'Hallazgo cerrado y verificado en piso';
}
function filasPlanAccion(t) {
  var hoy = hoyCol();
  return (t ? t.diagnostico : []).filter(function (x) { return x.nivel !== 'bien'; }).slice(0, 6).map(function (x) {
    return { que: x.accion, porque: x.texto, quien: quienPara(x.texto + ' ' + x.accion), cuando: sumarDias(hoy, x.nivel === 'alto' ? 7 : 14), medida: medidaPara(x.texto) };
  });
}
function resumenCifras(r) {
  var l = ['Formatos registrados: ' + r.registros];
  if (r.notaPromedio !== null) l.push('Nota mensual promedio: ' + r.notaPromedio + ' / 5 (meta ' + METAS.nota + ')');
  if (r.conformidad !== null) l.push('Conformidad en muelle: ' + r.conformidad + '% en ' + r.pallets + ' pallets (meta ' + METAS.conformidad + '%)');
  if (r.exactitud !== null) l.push('Exactitud por conteo ciego: ' + r.exactitud + '% (meta ' + METAS.exactitud + '%)');
  if (r.vehiculosAptos !== null) l.push('Vehículos aptos: ' + r.vehiculosAptos + '% de ' + r.vehiculos + ' (meta ' + METAS.aptos + '%)');
  l.push('Reclamos de tienda: ' + r.reclamos + ' (críticos ' + r.criticos + ', abiertos ' + r.abiertos + ')');
  if (r.tareas) l.push('Cumplimiento de tareas: ' + r.tareasCumplimiento + '% (vencidas ' + r.tareasVencidas + ')');
  return l;
}
function auditorEnfocado(ctx) { return ctx.tablero && ctx.aud ? ctx.tablero.auditores.filter(function (a) { return a.id === ctx.aud; })[0] : null; }

function reglasHabilidad(h, ctx, ex, trozos, pedido) {
  var t = ctx.tablero, l = [], hoy = hoyCol();
  var pie = function () { if (trozos.length) l.push('', 'Fuente: ' + trozos[0].titulo + ' › ' + trozos[0].seccion); };
  if (h === 'plantilla') { return plantillaTexto(ex.plantilla || ex.base); }
  if (h === 'correo' && !t) { // auditor o sin datos: correo con el pedido (la app lo deja listo para cada plataforma)
    var tema = String(pedido || '').replace(/^\s*(redacta(me)?|escribe|haz|prepara)\s+(un\s+)?(correo|mensaje|email)\s*(para|a|sobre|de)?\s*:?\s*/i, '').trim() || 'auditorías de despacho';
    return ['Asunto: ' + tema.charAt(0).toUpperCase() + tema.slice(1, 85), 'Para: supervisor de auditoría', 'CC: ninguno', '', 'Buen día,', '', 'Le escribo sobre: ' + tema + '.', '',
      '- Situación: (describa lo que pasó, con fecha, ruta o tienda y pallet)', '- Evidencia: (formato, foto o PDF)', '- Lo que solicito: (acción concreta)', '', 'Agradezco su respuesta a más tardar el ' + sumarDias(hoy, 2) + '.', '', 'Quedo atento.'].join('\n');
  }
  if (!t || h === 'pregunta') return sinIA(h, t, trozos, pedido);

  if (h === 'diagnostico') {
    l.push('# Diagnóstico del equipo (por reglas, sin IA)', 'Periodo: ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || 'hoy'), '');
    l.push('## Cifras'); resumenCifras(t.resumen).forEach(function (x) { l.push('- ' + x); });
    var bien = t.diagnostico.filter(function (x) { return x.nivel === 'bien'; }), mal = t.diagnostico.filter(function (x) { return x.nivel !== 'bien'; });
    if (bien.length) { l.push('', '## Qué está bien'); bien.forEach(function (x) { l.push('- ' + x.texto); }); }
    l.push('', '## Problemas en orden de impacto'); (mal.length ? mal : [{ texto: 'Sin alertas en el periodo.', accion: 'Mantener el muestreo.' }]).forEach(function (x, i) { l.push((i + 1) + '. ' + x.texto + '\n   Acción: ' + x.accion); });
    l.push('', '## Qué medir la próxima semana', '- Conformidad en muelle y exactitud por auditor en rojo.', '- Reclamos críticos y cierre de abiertos.', '- Cumplimiento de tareas asignadas.');
  } else if (h === 'plan_accion') {
    l.push('# Plan de acción (por reglas, sin IA)', '', 'Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide');
    var fl = filasPlanAccion(t);
    (fl.length ? fl : [{ que: 'Mantener el muestreo aleatorio de 3 a 5 pallets por auditor', porque: 'Sin alertas en el periodo', quien: 'Supervisor de auditoría', cuando: sumarDias(hoy, 14), medida: 'Conformidad ≥ ' + METAS.conformidad + '%' }])
      .forEach(function (f, i) { l.push((i + 1) + '. ' + f.que + ' · ' + f.porque + ' · ' + f.quien + ' · ' + f.cuando + ' · ' + f.medida); });
  } else if (h === 'plan_seguimiento') {
    var p = ex.programa, r = t.resumen;
    l.push('# Plan de seguimiento de auditorías de despacho', 'Del ' + p.inicio + ' al ' + p.fin + ' (' + p.semanas + ' semanas). Base: ' + r.registros + ' formatos y ' + t.auditores.length + ' auditores desde ' + (t.periodo.desde || 'el inicio') + '.', '');
    l.push('## 1. Objetivo', 'Asegurar que lo que sale del CEDI llegue completo, correcto y en buen estado a cada tienda, verificando el trabajo de los auditores de despacho con evidencia y corrigiendo el proceso a tiempo.', '');
    l.push('## 2. Alcance', 'Auditores de despacho activos (' + p.auditores.length + '), naves ' + (NAVES || []).join(', ') + ', formatos: ' + nombresFormatos(['f1', 'f2', 'f3', 'f4', 'f5']) + '. El reclamo de tienda (Formato 5) se registra cada vez que llega uno.', '');
    l.push('## 3. Metas', '- Conformidad en muelle ≥ ' + METAS.conformidad + '% · exactitud por conteo ciego ≥ ' + METAS.exactitud + '% · vehículos aptos ≥ ' + METAS.aptos + '%', '- Nota mensual ≥ ' + METAS.nota + ' · cumplimiento de tareas ≥ ' + METAS.tareas + '% · 0 reclamos críticos', '');
    l.push('## 4. Frecuencia según riesgo y desempeño', '- Riesgo alto (semáforo rojo): chequeo en muelle y conteo ciego cada semana; cargue cada 2 semanas.', '- Riesgo medio (amarillo): chequeo en muelle cada semana; conteo ciego y cargue cada 2 semanas.', '- Riesgo bajo (verde): chequeo en muelle cada 2 semanas; conteo ciego y cargue cada 4 semanas.', '- Sin datos: chequeo en muelle cada semana para tomar línea base.', '- Ajustes: reclamos críticos → conteo ciego semanal; nave de fríos → cargue y temperatura más seguido; reincidencia → chequeo semanal.', '- Evaluación mensual (Formato 1): la semana del último viernes del mes, a todos.', '');
    l.push('## 5. Programa por auditor');
    p.auditores.forEach(function (a) { l.push('- ' + a.auditor + ' (SAP ' + a.sap + ') · riesgo ' + a.riesgo + ' · ' + a.motivo); a.semanas.forEach(function (s) { l.push('   S' + s.semana + ' (vence ' + s.vence + '): ' + nombresFormatos(s.formatos)); }); });
    if (!p.auditores.length) l.push('- No hay auditores activos: créalos en la pestaña Auditores.');
    l.push('', '## 6. Programa por semana');
    for (var s = 1; s <= p.semanas; s++) { var ts = p.tareas.filter(function (x) { return x.semana === s; }); if (ts.length) l.push('- Semana ' + s + ' (vence ' + ts[0].vence + '): ' + ts.length + ' tareas · ' + ts.reduce(function (n, x) { return n + x.formatos.length; }, 0) + ' formatos'); }
    l.push('', '## 7. Responsables', '- Administrador: crea las tareas (botón «Crear estas tareas»), comparte los enlaces y revisa el tablero cada lunes.', '- Supervisor de auditoría: hace los chequeos en muelle, la retroalimentación en piso y la evaluación mensual.', '- Auditor: llena sus formatos en el plazo y cierra sus hallazgos.', '- Líder de picking y transporte: cierran las acciones que les toquen.', '');
    l.push('## 8. Calibración', '- Cada 2 semanas el supervisor repite el chequeo de 1 pallet ya auditado por cada auditor; si difieren en más de 1 ítem, se hace calibración ese mismo día.', '- Una vez al mes, 2 auditores cuentan a ciegas el mismo pallet y se comparan los resultados.', '');
    l.push('## 9. Revisión y ajuste', '- Cada lunes: tablero de la semana (resumen automático) y tareas vencidas.', '- Al cierre de cada mes: evaluación mensual y nuevo plan; quien pase a verde baja la frecuencia, quien pase a rojo la sube.', '');
    l.push('## 10. Riesgos a vigilar');
    if (t.pareto.length) l.push('- Hallazgos que más se repiten: ' + t.pareto.slice(0, 3).map(function (x) { return x.item + ' (' + x.n + ')'; }).join('; '));
    if (p.reincidencias.length) l.push('- Reincidencias: ' + p.reincidencias.slice(0, 4).map(function (x) { return x.auditor + ' · ' + x.item + ' ×' + x.n; }).join('; '));
    t.diagnostico.filter(function (x) { return x.nivel === 'alto'; }).slice(0, 3).forEach(function (x) { l.push('- ' + x.texto); });
  } else if (h === 'analisis_tendencia') {
    var c = ex.tendencia;
    l.push('# Análisis de tendencia (por reglas, sin IA)', 'Ahora: ' + c.actual.desde + ' a ' + c.actual.hasta + ' · antes: ' + c.previo.desde + ' a ' + c.previo.hasta, '');
    var mej = c.cambios.filter(function (x) { return x.estado === 'mejora'; }), emp = c.cambios.filter(function (x) { return x.estado === 'empeora'; });
    var lin = function (x) { return '- ' + x.indicador + ': ' + x.antes + x.unidad + ' → ' + x.ahora + x.unidad + ' (' + (x.delta > 0 ? '+' : '') + x.delta + ')'; };
    l.push('## Mejoró'); l.push.apply(l, mej.length ? mej.map(lin) : ['- Nada medible mejoró (o no hay datos del periodo anterior).']);
    l.push('', '## Empeoró'); l.push.apply(l, emp.length ? emp.map(lin) : ['- Ningún indicador empeoró.']);
    var sin = c.cambios.filter(function (x) { return x.estado === 'sin dato'; }).map(function (x) { return x.indicador; });
    if (sin.length) l.push('', 'Sin dato para comparar: ' + sin.join(', ') + '.');
    l.push('', '## Hallazgos');
    var nuevos = c.pareto.filter(function (x) { return x.estado === 'nuevo'; }), rep = c.pareto.filter(function (x) { return x.antes && x.ahora; });
    l.push('- Nuevos: ' + (nuevos.length ? nuevos.slice(0, 5).map(function (x) { return x.item + ' (' + x.ahora + ')'; }).join('; ') : 'ninguno'));
    l.push('- Se repiten de un periodo a otro: ' + (rep.length ? rep.slice(0, 5).map(function (x) { return x.item + ' ' + x.antes + '→' + x.ahora; }).join('; ') : 'ninguno'));
    l.push('', '## Reincidencias por ítem y auditor');
    l.push.apply(l, c.reincidencias.length ? c.reincidencias.slice(0, 8).map(function (x) { return '- ' + x.auditor + ' · ' + x.item + ': ' + x.n + ' veces' + (x.criticos ? ' (' + x.criticos + ' críticas)' : '') + ', última ' + x.ultima; }) : ['- Ningún auditor repite el mismo hallazgo.']);
    var camb = c.auditores.filter(function (a) { return a.semaforo !== a.semaforoAntes; });
    if (camb.length) { l.push('', '## Auditores que cambiaron de semáforo'); camb.forEach(function (a) { l.push('- ' + a.nombre + ': ' + a.semaforoAntes + ' → ' + a.semaforo); }); }
    l.push('', '## Acciones');
    var acc = [];
    if (c.reincidencias.length) acc.push('Retroalimentación en piso a ' + c.reincidencias[0].auditor + ' sobre «' + c.reincidencias[0].item + '» y chequeo semanal hasta cerrar (' + sumarDias(hoy, 7) + ').');
    emp.slice(0, 3).forEach(function (x) { acc.push('Revisar la causa de la baja en ' + x.indicador.toLowerCase() + ' (' + quienPara(x.indicador) + ', ' + sumarDias(hoy, 7) + ').'); });
    if (nuevos.length) acc.push('Explicar en la charla de inicio de turno el hallazgo nuevo «' + nuevos[0].item + '».');
    if (!acc.length) acc.push('Mantener la frecuencia actual y repetir el análisis en 2 semanas (' + sumarDias(hoy, 14) + ').');
    acc.forEach(function (x, i) { l.push((i + 1) + '. ' + x); });
  } else if (h === 'informe_completo') {
    var c2 = ex.tendencia, r2 = t.resumen;
    l.push('# Informe completo de auditorías de despacho', 'Periodo: ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || hoy) + ' · ' + hoy, '');
    var alto = t.diagnostico.filter(function (x) { return x.nivel === 'alto'; });
    l.push('## 1. Resumen ejecutivo', '- Resultado: ' + r2.registros + ' formatos de ' + t.auditores.length + ' auditores' + (r2.conformidad !== null ? '; conformidad en muelle ' + r2.conformidad + '%' : '') + '.', '- Problema principal: ' + (alto[0] ? alto[0].texto : 'sin alertas altas.'), '- Decisión que se pide: ' + (alto[0] ? alto[0].accion : 'mantener el plan de seguimiento.'), '');
    l.push('## 2. Indicadores contra meta'); resumenCifras(r2).forEach(function (x) { l.push('- ' + x); });
    l.push('', '## 3. Auditores');
    var foco = t.auditores.filter(function (a) { return a.semaforo === 'rojo' || a.semaforo === 'amarillo'; });
    l.push.apply(l, foco.length ? foco.map(function (a) { return '- ' + a.nombre + ' (' + a.semaforo + '): ' + a.alertas.join(', ') + '. Plan: retroalimentación en piso y chequeo ' + (a.semaforo === 'rojo' ? 'semanal' : 'cada 2 semanas') + '.'; }) : ['- Todos los auditores con datos están en verde.']);
    l.push('', '## 4. Pareto de hallazgos');
    l.push.apply(l, t.pareto.length ? t.pareto.slice(0, 5).map(function (p2) { return '- ' + p2.item + ': ' + p2.n + ' (' + p2.acumulado + '% acumulado)'; }) : ['- Sin hallazgos.']);
    l.push('', '## 5. Reclamos de tienda', '- ' + r2.reclamos + ' reclamos, ' + r2.criticos + ' críticos, ' + r2.abiertos + ' abiertos' + (Object.keys(r2.tiposReclamo).length ? ' · tipos: ' + Object.keys(r2.tiposReclamo).map(function (k) { return k + ' ' + r2.tiposReclamo[k]; }).join(', ') : ''));
    l.push('', '## 6. Tendencia y reincidencias');
    c2.cambios.filter(function (x) { return x.delta !== null && x.delta !== 0; }).forEach(function (x) { l.push('- ' + x.indicador + ': ' + x.antes + x.unidad + ' → ' + x.ahora + x.unidad + ' (' + x.estado + ')'); });
    c2.reincidencias.slice(0, 4).forEach(function (x) { l.push('- Reincide: ' + x.auditor + ' · ' + x.item + ' ×' + x.n); });
    l.push('', '## 7. Plan de acción (Qué · Quién · Cuándo · Cómo se mide)');
    filasPlanAccion(t).forEach(function (f, i) { l.push((i + 1) + '. ' + f.que + ' · ' + f.quien + ' · ' + f.cuando + ' · ' + f.medida); });
    l.push('', '## 8. Próximos pasos', '- Revisar el tablero el próximo lunes.', '- Actualizar el plan de seguimiento según el semáforo.', '- Cerrar los reclamos abiertos con causa raíz.');
  } else if (h === 'retroalimentacion' || h === 'informe_auditor') {
    var a = auditorEnfocado(ctx);
    if (!a) return sinIA(h, t, trozos, pedido) + '\n\n¿De qué auditor? Escribe el nombre o el SAP.';
    var mios = (ctx.d.registros || []).filter(function (x) { return x.auditor_id === a.id; });
    var hall = {}; mios.forEach(function (r) { ((r.metricas || {}).hallazgos || []).forEach(function (hh) { var k = claveHallazgo(r, hh); hall[k] = (hall[k] || 0) + 1; }); });
    var top = Object.keys(hall).sort(function (x, y) { return hall[y] - hall[x]; }).slice(0, 3);
    var fuertes = [];
    if (a.conformidad !== null && a.conformidad >= METAS.conformidad) fuertes.push('conformidad en muelle de ' + a.conformidad + '%');
    if (a.exactitud !== null && a.exactitud >= METAS.exactitud) fuertes.push('exactitud de ' + a.exactitud + '%');
    if (a.nota !== null && a.nota >= METAS.nota) fuertes.push('nota mensual ' + a.nota);
    if (a.registros) fuertes.push(a.registros + ' formatos registrados');
    l.push('# ' + (h === 'retroalimentacion' ? 'Retroalimentación en piso' : 'Informe de desempeño') + ': ' + a.nombre + ' (SAP ' + a.sap + ') — por reglas', 'Semáforo: ' + a.semaforo, '');
    l.push('## Reconocer'); l.push('- ' + (fuertes.length ? fuertes.join('; ') : 'su disposición; aún no hay cifras suficientes del periodo') + '.');
    l.push('', '## Corregir (con evidencia)');
    l.push.apply(l, a.alertas.length || top.length ? a.alertas.map(function (x) { return '- ' + x; }).concat(top.map(function (k) { return '- Hallazgo repetido: ' + k + ' (' + hall[k] + ' veces)'; })) : ['- Sin alertas en el periodo.']);
    l.push('', '## Compromisos', '- Revisar en piso los ítems con hallazgo antes de liberar cada pallet.', '- Registrar cada novedad el mismo turno.', '', '## Verificación', '- Nuevo chequeo en muelle el ' + sumarDias(hoy, 7) + ' y revisión con el supervisor el ' + sumarDias(hoy, 14) + '.');
  } else if (h === 'correo') {
    l.push('Asunto: Seguimiento de auditorías de despacho – ' + hoy, 'Para: jefe de despacho', 'CC: supervisor de auditoría', '', 'Buen día,', '', 'Comparto el estado de las auditorías de despacho del periodo:');
    resumenCifras(t.resumen).forEach(function (x) { l.push('- ' + x); });
    var al = t.diagnostico.filter(function (x) { return x.nivel === 'alto'; })[0];
    l.push('', al ? 'Punto principal: ' + al.texto + ' Propuesta: ' + al.accion : 'No hay alertas altas en el periodo.', '', 'Solicito su apoyo para revisar estos puntos a más tardar el ' + sumarDias(hoy, 3) + '.', '', 'Quedo atento.', 'Saludos,');
  } else return sinIA(h, t, trozos, pedido);
  pie();
  return l.join('\n');
}

// ---------------------------------------------------------------- Google Sheets: cronograma del plan
// Escribe una hoja NUEVA (nunca borra otra) en el libro de datos con las tareas del plan.
function cronogramaHoja(b) {
  var tareas = (Array.isArray(b.tareas) ? b.tareas : []).slice(0, 300), lineas = String(b.texto || '').split('\n').slice(0, 300);
  if (!tareas.length && lineas.join('').length < 10) throw err('No hay cronograma ni texto para guardar', 400);
  var l = libro(), base = texto(b.titulo, 60).replace(/[\[\]\*\?\/\\:]+/g, ' ').trim() || ('Cronograma ' + hoyCol()), nombre = base, i = 2;
  while (l.getSheetByName(nombre)) nombre = base + ' (' + (i++) + ')';
  var h = l.insertSheet(nombre), filas = [['Semana', 'Vence', 'Auditor', 'SAP', 'Nave', 'Riesgo', 'Formatos', 'Título', 'Nota', 'Estado']];
  tareas.forEach(function (t) { filas.push([t.semana || '', texto(t.vence, 10), texto(t.auditor, 80), texto(t.sap, 20), texto(t.nave, 20), texto(t.riesgo, 20), nombresFormatos(Array.isArray(t.formatos) ? t.formatos : []), texto(t.titulo, 100), texto(t.nota, 300), 'por crear']); });
  h.getRange(1, 1, filas.length, 10).setValues(filas);
  h.getRange(1, 1, 1, 10).setFontWeight('bold').setBackground('#16324f').setFontColor('#ffffff');
  h.setFrozenRows(1);
  var txt = lineas.filter(function (x) { return x.trim(); }).map(function (x) { return [texto(x.replace(/\*\*/g, ''), 5000), '', '', '', '', '', '', '', '', '']; });
  if (txt.length) h.getRange(filas.length + 2, 1, txt.length, 10).setValues(txt);
  try { h.autoResizeColumns(1, 10); } catch (x) { /* no es grave */ }
  return { url: l.getUrl() + '#gid=' + h.getSheetId(), hoja: nombre, filas: tareas.length };
}

// ---------------------------------------------------------------- APRENDIZAJE
// Tipos en la columna «util» de la tabla lecciones:  '' respuesta normal · 'si' / 'no' valoración ·
// 'leccion' corrección del administrador · 'patron' lo que aprendió solo de los registros.
function leccionesTodas() { try { return tabla('lecciones').filas(); } catch (x) { return []; } }

function leccionesRelevantes(consulta, max) {
  var q = palabrasBib(consulta);
  if (!q.length) return [];
  var filas = leccionesTodas().slice(-800), res = [];
  filas.forEach(function (f) {
    var tipo = String(f.util || '');
    if (['leccion', 'patron', 'si'].indexOf(tipo) < 0) return;
    var ws = palabrasBib(f.pregunta + ' ' + String(f.respuesta || '').slice(0, 400)), p = 0;
    q.forEach(function (w) { if (ws.indexOf(w) >= 0) p++; });
    if (p < 2) return;
    res.push({ tipo: tipo, puntos: p * (tipo === 'leccion' ? 3 : tipo === 'patron' ? 2 : 1), fecha: f.fecha, pregunta: String(f.pregunta || '').slice(0, 200), respuesta: String(f.respuesta || '').slice(0, tipo === 'si' ? 300 : 600) });
  });
  res.sort(function (a, b) { return b.puntos - a.puntos || String(b.fecha).localeCompare(String(a.fecha)); });
  return res.slice(0, max || 4);
}
function leccionesTexto(ls) {
  return ls.map(function (x) {
    return x.tipo === 'leccion' ? '- CORRECCIÓN del administrador a «' + x.pregunta + '»: ' + x.respuesta
      : x.tipo === 'patron' ? '- PATRÓN de los registros (' + x.pregunta + '): ' + x.respuesta
        : '- Respuesta que el administrador marcó como útil para «' + x.pregunta + '»: ' + x.respuesta;
  }).join('\n');
}

function mismaFecha(a, b) { var x = new Date(a).getTime(), y = new Date(b).getTime(); return String(a) === String(b) || (isFinite(x) && isFinite(y) && Math.abs(x - y) < 1500); }

// 👍 / 👎 de una respuesta; con corrección del administrador queda una lección nueva.
function agenteValorar(q, b) {
  var valor = b.valor === 'si' || b.valor === true || b.valor === 'up' ? 'si' : b.valor === 'no' || b.valor === false || b.valor === 'down' ? 'no' : '';
  if (!valor) throw err('Valoración inválida (si / no)', 400);
  var quien = q.admin ? 'admin' : (q.auditor ? q.auditor.sap : '');
  // Se busca la respuesta por su fecha exacta; si la hoja la guardó como fecha, la más cercana (< 1,5 s)
  var t = tabla('lecciones'), cand = t.filas().filter(function (f) { return mismaFecha(f.fecha, b.id) && String(f.quien) === String(quien) && ['', 'si', 'no'].indexOf(String(f.util || '')) >= 0; });
  var dist = function (f) { return String(f.fecha) === String(b.id) ? -1 : Math.abs(new Date(f.fecha).getTime() - new Date(b.id).getTime()); };
  var fila = cand.sort(function (x, y) { return dist(x) - dist(y); })[0];
  if (fila) { fila.util = valor; t.actualizar(fila); }
  var correccion = String(b.correccion || '').trim().slice(0, 1500), leccion = false;
  if (correccion.length >= 5 && q.admin) {
    t.agregar({ fecha: new Date().toISOString(), quien: 'correccion', pregunta: texto((fila && fila.pregunta) || b.pregunta || '', 500), respuesta: correccion, util: 'leccion' });
    leccion = true;
  }
  return { ok: true, valorada: !!fila, leccion: leccion, mensaje: leccion ? 'Gracias: la corrección quedó como lección y Arrego la usará.' : 'Gracias: quedó anotado.' };
}

// Revisa los registros de las últimas 4 semanas y guarda los patrones como lecciones (corre cada lunes).
function aprenderSemanal() {
  PropertiesService.getScriptProperties().setProperty('ARREGO_APRENDIO', hoyCol());
  var d = datosTablero(), hoy = hoyCol(), desde = sumarDias(hoy, -28);
  var c = compararPeriodos(d, desde, '', '');
  var t = c.tablero, pats = [];
  t.pareto.filter(function (p) { return p.n >= 2; }).slice(0, 3).forEach(function (p) {
    var antes = (c.pareto.filter(function (x) { return x.item === p.item; })[0] || {}).antes || 0;
    pats.push(['hallazgo repetido ' + p.item, 'En las últimas 4 semanas «' + p.item + '» salió ' + p.n + ' veces (antes ' + antes + '). Sugerencia: reforzarlo en la charla de turno y revisarlo primero en el chequeo en muelle.']);
  });
  c.reincidencias.slice(0, 3).forEach(function (r) { pats.push(['reincidencia ' + r.auditor + ' ' + r.item, r.auditor + ' repite «' + r.item + '» ' + r.n + ' veces (última ' + r.ultima + '). Sugerencia: retroalimentación en piso y chequeo semanal hasta cerrar.']); });
  t.auditores.filter(function (a) { return a.semaforo === 'rojo' || a.semaforo === 'amarillo'; }).slice(0, 5).forEach(function (a) {
    pats.push(['auditor con alertas ' + a.nombre, a.nombre + ' (SAP ' + a.sap + ') está en ' + a.semaforo + ': ' + a.alertas.join(', ') + '. Sugerencia: plan de seguimiento con frecuencia ' + (a.semaforo === 'rojo' ? 'semanal' : 'quincenal') + '.']);
  });
  var r = t.resumen;
  if (r.reclamos) pats.push(['reclamos de tienda', r.reclamos + ' reclamos en 4 semanas (críticos ' + r.criticos + ', abiertos ' + r.abiertos + ')' + (Object.keys(r.tiposReclamo).length ? '; tipos: ' + Object.keys(r.tiposReclamo).map(function (k) { return k + ' ' + r.tiposReclamo[k]; }).join(', ') : '') + '. Sugerencia: causa raíz con 5 porqués para cada crítico.']);
  c.cambios.filter(function (x) { return x.estado === 'empeora'; }).forEach(function (x) { pats.push(['indicador que empeora ' + x.indicador, x.indicador + ' pasó de ' + x.antes + x.unidad + ' a ' + x.ahora + x.unidad + '. Sugerencia: buscar la causa con el Pareto y el auditor que más pesa.']); });
  var vals = leccionesTodas().filter(function (f) { return f.util === 'no' && String(f.fecha).slice(0, 10) >= desde; });
  if (vals.length) pats.push(['respuestas que no sirvieron', 'Al administrador no le sirvieron ' + vals.length + ' respuesta(s) sobre: ' + vals.slice(-5).map(function (f) { return '«' + String(f.pregunta).slice(0, 60) + '»'; }).join(', ') + '. Sugerencia: ser más concreto, con cifras y responsables.']);
  var t2 = tabla('lecciones'), ya = {}, guardadas = 0;
  leccionesTodas().forEach(function (f) { if (f.util === 'patron') ya[f.pregunta] = 1; });
  pats.forEach(function (p) {
    var preg = 'Semana ' + hoy + ' · ' + p[0];
    if (ya[preg]) return;
    t2.agregar({ fecha: new Date().toISOString(), quien: 'aprendizaje', pregunta: texto(preg, 500), respuesta: texto(p[1], 2000), util: 'patron' });
    ya[preg] = 1; guardadas++;
  });
  return { guardadas: guardadas, patrones: pats.map(function (p) { return p[1]; }) };
}

// Aprendizaje autónomo sin activador propio: la primera consulta del administrador de cada semana
// corre aprenderSemanal() (si el lunes ya lo corrió el resumen semanal, no se repite).
function aprenderSiToca() {
  var pr = PropertiesService.getScriptProperties(), ult = pr.getProperty('ARREGO_APRENDIO') || '';
  if (ult && diasEntre(ult, hoyCol()) < 7) return null;
  pr.setProperty('ARREGO_APRENDIO', hoyCol());
  try { return aprenderSemanal(); } catch (x) { return null; /* aprender no frena la respuesta */ }
}

// ---------------------------------------------------------------- acciones «agente_…» (una línea en el despachador)
function agenteAccion(q, a, b) {
  if (a === 'agente_valorar') return conCandado(function () { return agenteValorar(q, b); });
  if (a === 'agente_habilidades') return { habilidades: habilidadesLista().filter(function (h) { return q.admin || !h.solo_admin; }) };
  if (!q.admin) throw err('Solo el administrador puede hacer esto', 403);
  if (a === 'agente_aprender') return conCandado(aprenderSemanal);
  if (a === 'agente_hoja') return cronogramaHoja(b);
  if (a === 'agente_lecciones') return { lecciones: leccionesTodas().filter(function (f) { return ['leccion', 'patron'].indexOf(String(f.util)) >= 0; }).slice(-50).reverse().map(function (f) { return { fecha: f.fecha, tipo: f.util, pregunta: f.pregunta, respuesta: f.respuesta }; }) };
  throw err('Acción desconocida: ' + a, 400);
}
