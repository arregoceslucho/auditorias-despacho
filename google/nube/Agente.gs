// =====================================================================================
//  ARREGO · Senior en auditoría de despacho, inventarios, redacción, informes y diagnóstico.
//  Responde con los DATOS REALES de la nube (tablero, auditores, hallazgos, reclamos), con la
//  biblioteca en Drive (la suya + la de THEMENDO) y con lo que ha APRENDIDO (tabla «lecciones»).
//  Con GEMINI_KEY y/o GROQ_KEY redacta con IA (Gemini → Groq); sin llaves, sin cupo o sin tiempo
//  responde con REGLAS (habilidades de Habilidades.gs).
//  Tareas complejas: un planificador parte el pedido en pasos (máx. 5), ejecuta cada paso con la
//  habilidad adecuada (datos → biblioteca → redacción) y entrega el resultado integrado.
// =====================================================================================

var INSTRUCCIONES_ARREGO = [
  'Eres ARREGO, auditor senior de despacho de un CEDI (centro de distribución) en Colombia. No menciones nombres de empresas: di «el CEDI».',
  'Eres experto en auditoría de despacho y cargue, inventarios, conteo ciego, FEFO, conformación de pallets, cadena de frío, causa raíz, redacción de informes y correos, diagnóstico con indicadores, planes de acción, planes de seguimiento de auditorías y diseño de listas de chequeo.',
  'Respondes en español de Colombia, claro, profesional y práctico. Usa títulos (#), viñetas y números cuando ayudan.',
  'Reglas: 1) Usa SOLO los DATOS DE LA NUBE, el PROGRAMA o la COMPARACIÓN calculados y los FRAGMENTOS DE LA BIBLIOTECA que te dan. Si un número no está, no lo inventes: di qué dato falta.',
  '2) Los procedimientos internos de la compañía mandan; si no están en los datos, no los inventes.',
  '3) Hallazgos con evidencia, sin culpables: se corrige el proceso. Cada acción con responsable y fecha.',
  '4) Propones, no ejecutas: las decisiones las toma el administrador o el supervisor.',
  '5) Si falta un dato clave para la tarea, haz UNA pregunta corta al final.',
  '6) Si usaste la biblioteca, al final pon «Fuente: …» con el documento.',
  '7) Las LECCIONES APRENDIDAS (correcciones del administrador y patrones de los registros) tienen prioridad sobre tu criterio general.',
].join('\n');

// Compatibilidad: el catálogo completo vive en Habilidades.gs (HABILIDADES)
function detectarTarea(m) { return detectarHabilidad(m); }

var LIMITE_AGENTE_MS = 240000; // Apps Script corta a los 6 min: Arrego deja de llamar a la IA a los 4 min

function agente(q, b) {
  var inicio = Date.now();
  var mensaje = String(b.mensaje || '').trim().slice(0, 1500);
  if (mensaje.length < 2) throw err('Escribe la pregunta o la tarea', 400);
  limitarAgente(q);
  var plan = q.admin ? planificar(mensaje, b.tarea) : [{ habilidad: b.tarea === 'correo' || detectarHabilidad(mensaje) === 'correo' ? 'correo' : 'pregunta', pedido: mensaje }];
  plan.forEach(function (p) { if (!HABILIDADES[p.habilidad] || (!q.admin && HABILIDADES[p.habilidad].admin)) p.habilidad = 'pregunta'; }); // el auditor no ve datos del equipo
  var tipo = plan[0].habilidad, pasos = [];

  // Paso 1: juntar los datos (una sola vez para todos los pasos)
  var ctx = { q: q, b: b, d: null, tablero: null, hechos: '', aud: '', desde: '', hasta: texto(b.hasta, 10), nave: texto(b.nave, 20) };
  if (q.admin) {
    ctx.d = datosTablero();
    ctx.desde = /^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || '')) ? b.desde : Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
    ctx.aud = b.auditor_id ? String(b.auditor_id) : buscarAuditorEn(mensaje, ctx.d.auditores);
    var enfocar = plan.some(function (p) { return HABILIDADES[p.habilidad].auditor; }) ? ctx.aud : '';
    ctx.tablero = armarTablero(ctx.d, { desde: ctx.desde, hasta: ctx.hasta, nave: ctx.nave, auditor: enfocar });
    ctx.hechos = hechosDe(ctx.tablero, ctx.d, ctx.aud);
    pasos.push('Datos: ' + ctx.tablero.resumen.registros + ' formatos y ' + ctx.tablero.auditores.length + ' auditores del ' + ctx.desde + ' a hoy' + (enfocar ? ' (enfocado en un auditor)' : ''));
  } else if (q.auditor) {
    var mios = registrosDe(q.auditor.id, 40);
    var t2 = armarTablero({ registros: mios, auditores: [q.auditor], tareas: tareasLista({ auditor_id: q.auditor.id }) }, {});
    ctx.hechos = 'Auditor: ' + q.auditor.nombre + ' (SAP ' + q.auditor.sap + ')\n' + hechosDe(t2, { registros: mios, auditores: [q.auditor] }, q.auditor.id);
    pasos.push('Tus datos: ' + mios.length + ' formatos');
  }

  // Lo aprendido (correcciones, patrones y respuestas útiles) que tenga que ver con el pedido
  if (q.admin) aprenderSiToca();
  var lecciones = leccionesRelevantes(mensaje, 4);
  if (lecciones.length) pasos.push('Lecciones: ' + lecciones.length + ' (' + lecciones.map(function (x) { return x.tipo; }).join(', ') + ')');

  // Pasos 2 y 3 por cada parte del plan: biblioteca → redacción (IA) o reglas
  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  var historial = (Array.isArray(b.historial) ? b.historial.slice(-8) : []).map(function (m) { return { de: m && m.de === 'agente' ? 'agente' : 'yo', texto: String((m && m.texto) || '').slice(0, 800) }; });
  var resultados = [], fuentes = [], modelos = [], extra = { tareas_propuestas: null, plantilla: null, tendencia: null, programa: null };
  var varios = plan.length > 1;
  if (varios) pasos.push('Plan: ' + plan.length + ' pasos → ' + plan.map(function (p, i) { return (i + 1) + ') ' + HABILIDADES[p.habilidad].titulo; }).join(' · '));

  plan.forEach(function (p, i) {
    var h = HABILIDADES[p.habilidad], pedido = varios ? p.pedido : mensaje;
    var trozos = buscarBiblioteca(pedido + ' ' + (p.habilidad === 'pregunta' ? '' : h.titulo + ' auditoría despacho'), p.habilidad === 'pregunta' ? 3 : 4);
    var ex = prepararHabilidad(p.habilidad, ctx, pedido);
    var anteriores = resultados.map(function (r) { return '[' + r.titulo + ']\n' + r.texto.slice(0, 1500); }).join('\n\n');
    var contexto = 'TAREA: ' + h.pedido + (varios ? '\n(Este es el paso ' + (i + 1) + ' de ' + plan.length + ' de un pedido más grande: «' + mensaje + '»)' : '') +
      '\n\nDATOS DE LA NUBE (reales):\n' + (ctx.hechos || '(sin datos)') +
      (ex.paraIA ? '\n\n' + ex.paraIA : '') +
      (lecciones.length ? '\n\nLECCIONES APRENDIDAS:\n' + leccionesTexto(lecciones) : '') +
      (anteriores ? '\n\nRESULTADOS DE LOS PASOS ANTERIORES:\n' + anteriores : '') +
      '\n\nFRAGMENTOS DE LA BIBLIOTECA:\n' + (trozos.length ? trozos.map(function (t) { return '[' + t.titulo + ' › ' + t.seccion + ']\n' + t.texto; }).join('\n\n') : '(ninguno)');
    var errores = [], txt = '', modelo = '';
    var hayTiempo = Date.now() - inicio < LIMITE_AGENTE_MS - 60000;
    var hayCupo = true;
    if (i > 0 && (gk || qk) && hayTiempo) { try { limitarAgente(q); } catch (x) { hayCupo = false; errores.push(x.message); } }
    if (hayTiempo && hayCupo) {
      if (gk) { try { txt = llamarGemini(gk, pr.getProperty('GEMINI_MODELO'), contexto, i === 0 ? historial : [], pedido, h.max); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
      if (!txt && qk) { try { txt = llamarGroq(qk, pr.getProperty('GROQ_MODELO'), contexto, i === 0 ? historial : [], pedido, h.max); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
    } else if (!hayTiempo) errores.push('sin tiempo para la IA');
    // La plantilla de la IA tiene que ser un JSON válido; si no, se usa la de reglas
    if (p.habilidad === 'plantilla') {
      ex.plantilla = txt ? normalizarPlantilla(jsonDeTexto(txt), pedido) : null;
      if (!ex.plantilla) { if (txt) errores.push('la IA no devolvió una plantilla válida'); ex.plantilla = ex.base; txt = ''; }
      else txt = plantillaTexto(ex.plantilla);
    }
    if (!txt) {
      txt = reglasHabilidad(p.habilidad, ctx, ex, trozos, pedido);
      modelo = gk || qk ? 'reglas (' + (/plantilla válida|sin tiempo/.test(errores.join()) ? '' : 'la IA no respondió: ') + errores.join(' · ').slice(0, 120) + ')' : 'reglas (sin llaves de IA en la nube)';
    } else if (ex.programa) {
      txt += '\n\n## Tareas propuestas (se crean con el botón «Crear estas tareas»)\n' + ex.programa.tareas.map(function (t) { return '- ' + t.vence + ' · ' + t.auditor + ': ' + nombresFormatos(t.formatos); }).join('\n');
    }
    if (ex.programa) { extra.tareas_propuestas = ex.programa.tareas; extra.programa = { inicio: ex.programa.inicio, fin: ex.programa.fin, semanas: ex.programa.semanas, auditores: ex.programa.auditores.map(function (a) { return { auditor: a.auditor, riesgo: a.riesgo, motivo: a.motivo }; }) }; }
    if (ex.plantilla) extra.plantilla = ex.plantilla;
    if (ex.tendencia) extra.tendencia = { actual: ex.tendencia.actual, previo: ex.tendencia.previo, cambios: ex.tendencia.cambios, reincidencias: ex.tendencia.reincidencias };
    trozos.forEach(function (t) { var f = t.titulo + ' › ' + t.seccion; if (fuentes.indexOf(f) < 0) fuentes.push(f); });
    if (modelos.indexOf(modelo.split(' (')[0]) < 0) modelos.push(modelo.split(' (')[0]);
    resultados.push({ habilidad: p.habilidad, titulo: h.titulo, pedido: p.pedido, texto: txt, modelo: modelo });
    pasos.push((varios ? 'Paso ' + (i + 1) + ' · ' + h.titulo + ': ' : 'Biblioteca: ' + (trozos.length ? trozos.map(function (x) { return x.titulo; }).filter(function (v, k, l) { return l.indexOf(v) === k; }).join(' · ') : 'sin fragmentos pertinentes') + ' · Redacción: ') + modelo);
  });

  var texto2 = varios
    ? '# Resultado integrado (' + resultados.length + ' pasos)\n' + resultados.map(function (r, i) { return (i + 1) + '. ' + r.titulo; }).join('\n') + '\n\n' +
      resultados.map(function (r, i) { return '## Paso ' + (i + 1) + ' · ' + r.titulo + '\n' + r.texto.replace(/^# .*\n?/, ''); }).join('\n\n')
    : resultados[0].texto;
  var acciones = [];
  if (q.admin) {
    if (extra.tareas_propuestas && extra.tareas_propuestas.length) acciones.push('tareas', 'hoja');
    if (extra.plantilla) acciones.push('formato');
    if (texto2.length > 80) acciones.push('doc');
  }
  var id = guardarLeccion(q, mensaje, texto2);
  return { texto: texto2, tarea: tipo, habilidad: tipo, titulo: varios ? 'Tarea de ' + resultados.length + ' pasos' : HABILIDADES[tipo].titulo, pasos: pasos,
    plan: resultados.map(function (r, i) { return { n: i + 1, habilidad: r.habilidad, titulo: r.titulo, pedido: r.pedido, modelo: r.modelo }; }),
    modelo: modelos.join(' + '), fuentes: fuentes, diagnostico: ctx.tablero ? ctx.tablero.diagnostico : null, id: id, acciones: acciones,
    tareas_propuestas: extra.tareas_propuestas, plantilla: extra.plantilla, programa: extra.programa, tendencia: extra.tendencia,
    lecciones: lecciones.length, segundos: Math.round((Date.now() - inicio) / 100) / 10,
    correo: correoDeResultado(resultados, ctx, mensaje) }; // correo listo para Outlook, Gmail, Teams y WhatsApp (Correos.gs)
}

function buscarAuditorEn(m, auditores) {
  var t = String(m || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  var sap = (t.match(/\b\d{4,10}\b/) || [])[0];
  var a = auditores.filter(function (x) { return (sap && String(x.sap) === sap) || (x.nombre && t.indexOf(String(x.nombre).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(' ')[0]) >= 0 && String(x.nombre).length > 2); })[0];
  return a ? a.id : '';
}

function hechosDe(t, d, aid) {
  var r = t.resumen, l = [];
  l.push('Periodo: ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || 'hoy') + (t.periodo.nave ? ' · nave ' + t.periodo.nave : ''));
  l.push('Formatos registrados: ' + r.registros + ' (' + Object.keys(r.porFormato).map(function (k) { return (NOMBRES_FORMATO[k] || k) + ' ' + r.porFormato[k]; }).join(', ') + ')');
  if (r.notaPromedio !== null) l.push('Nota promedio evaluación mensual: ' + r.notaPromedio + ' / 5');
  if (r.conformidad !== null) l.push('Conformidad en muelle: ' + r.conformidad + '% en ' + r.pallets + ' pallets; reprocesos: ' + r.reprocesos);
  if (r.exactitud !== null) l.push('Exactitud por conteo ciego: ' + r.exactitud + '% en ' + r.lineas + ' líneas');
  if (r.vehiculosAptos !== null) l.push('Vehículos aptos: ' + r.vehiculosAptos + '% de ' + r.vehiculos);
  l.push('Reclamos de tienda: ' + r.reclamos + ' (críticos ' + r.criticos + ', abiertos ' + r.abiertos + ')' + (Object.keys(r.tiposReclamo).length ? ' · tipos: ' + Object.keys(r.tiposReclamo).map(function (k) { return k + ' ' + r.tiposReclamo[k]; }).join(', ') : ''));
  if (r.tareas) l.push('Tareas asignadas: ' + r.tareas + ', cumplimiento ' + r.tareasCumplimiento + '%, vencidas ' + r.tareasVencidas);
  l.push('Auditores:');
  t.auditores.slice(0, 25).forEach(function (a) {
    l.push('- ' + a.nombre + ' (SAP ' + a.sap + ', ' + (a.nave || 'sin nave') + '): ' + a.registros + ' formatos; nota ' + (a.nota === null ? '—' : a.nota) + '; conformidad ' + (a.conformidad === null ? '—' : a.conformidad + '%') +
      '; exactitud ' + (a.exactitud === null ? '—' : a.exactitud + '%') + '; reclamos ' + a.reclamos + ' (críticos ' + a.criticos + '); tareas pendientes ' + a.tareasPend + '; semáforo ' + a.semaforo + (a.alertas.length ? ' (' + a.alertas.join(', ') + ')' : ''));
  });
  if (t.pareto.length) l.push('Pareto de hallazgos: ' + t.pareto.slice(0, 8).map(function (p) { return p.item + ' ' + p.n; }).join('; '));
  if (aid) {
    var mios = (d.registros || []).filter(function (x) { return x.auditor_id === aid; }).slice(0, 12);
    if (mios.length) {
      l.push('Últimos formatos del auditor:');
      mios.forEach(function (x) { l.push('- ' + x.fecha + ' ' + (NOMBRES_FORMATO[x.formato] || x.formato) + ': ' + x.resumen + ((x.metricas.hallazgos || []).length ? ' · hallazgos: ' + x.metricas.hallazgos.slice(0, 3).map(function (h) { return h.item + (h.texto ? ' (' + h.texto + ')' : ''); }).join('; ') : '')); });
    }
  }
  l.push('Diagnóstico por reglas: ' + t.diagnostico.map(function (x) { return '[' + x.nivel + '] ' + x.texto; }).join(' | '));
  return l.join('\n').slice(0, 9000);
}

function sinIA(tipo, t, trozos, mensaje) {
  var l = [];
  if (t && tipo !== 'pregunta' && tipo !== 'correo') {
    l.push(((HABILIDADES[tipo] || {}).titulo || 'Resultado') + ' (por reglas, sin IA):');
    t.diagnostico.forEach(function (x, i) { l.push((i + 1) + '. ' + x.texto + '\n   Acción: ' + x.accion); });
  }
  if (trozos.length) {
    l.push((l.length ? '\n' : '') + 'De la biblioteca (' + trozos[0].titulo + ' › ' + trozos[0].seccion + '):');
    l.push(trozos[0].texto);
  }
  if (!l.length) l.push('No encontré información sobre eso en la biblioteca. Si la administración pega las llaves de IA (Gemini o Groq) en la nube, puedo redactar respuestas completas.');
  return l.join('\n');
}

function limitarAgente(q) {
  var c = CacheService.getScriptCache(), quien = q.admin ? 'admin' : (q.auditor ? q.auditor.id : 'x');
  var k = 'ia_' + quien + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd'), n = Number(c.get(k) || 0);
  var tope = q.admin ? 200 : 40;
  if (n >= tope) throw err('Se acabó el cupo de hoy para el agente (' + tope + ' consultas). Mañana se renueva.', 429);
  c.put(k, String(n + 1), 86400);
}

// Cada respuesta queda en «lecciones» (util vacío); su fecha es el id para valorarla con 👍/👎.
function guardarLeccion(q, pregunta, respuesta) {
  var fecha = new Date().toISOString();
  try { tabla('lecciones').agregar({ fecha: fecha, quien: q.admin ? 'admin' : (q.auditor ? q.auditor.sap : ''), pregunta: texto(pregunta, 500), respuesta: texto(respuesta, 2000), util: '' }); } catch (x) { return ''; /* no frena la respuesta */ }
  return fecha;
}

// ---------------------------------------------------------------- proveedores de IA
function modeloGemini(clave, fijo) {
  if (fijo) return fijo;
  var c = CacheService.getScriptCache(), m = c.get('gemini_modelo');
  if (m) return m;
  m = 'gemini-2.5-flash';
  try {
    var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': clave }, muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      var lista = (JSON.parse(r.getContentText()).models || []).map(function (x) { return String(x.name || '').replace('models/', ''); })
        .filter(function (n) { return /^gemini-\d+(\.\d+)?-flash$/.test(n); });
      lista.sort(function (a, b) { return parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]); });
      if (lista.length) m = lista[0];
    }
  } catch (x) { /* se queda con el de siempre */ }
  c.put('gemini_modelo', m, 86400);
  return m;
}

function llamarGemini(clave, fijo, contexto, historial, pregunta, max) {
  var contenidos = historial.map(function (m) { return { role: m.de === 'agente' ? 'model' : 'user', parts: [{ text: m.texto }] }; });
  contenidos.push({ role: 'user', parts: [{ text: contexto + '\n\nPEDIDO DEL USUARIO: ' + pregunta }] });
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modeloGemini(clave, fijo) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': clave },
    payload: JSON.stringify({ systemInstruction: { parts: [{ text: INSTRUCCIONES_ARREGO }] }, contents: contenidos, generationConfig: { temperature: 0.3, maxOutputTokens: max || 900 } }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Gemini agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var c = (JSON.parse(r.getContentText()).candidates || [])[0];
  var t = c && c.content && (c.content.parts || []).map(function (p) { return p.text || ''; }).join('').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

function llamarGroq(clave, fijo, contexto, historial, pregunta, max) {
  var msgs = [{ role: 'system', content: INSTRUCCIONES_ARREGO }].concat(historial.map(function (m) { return { role: m.de === 'agente' ? 'assistant' : 'user', content: m.texto }; }));
  msgs.push({ role: 'user', content: contexto + '\n\nPEDIDO DEL USUARIO: ' + pregunta });
  var r = UrlFetchApp.fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + clave },
    payload: JSON.stringify({ model: fijo || 'llama-3.3-70b-versatile', messages: msgs, temperature: 0.3, max_tokens: max || 900 }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Groq agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var m = ((JSON.parse(r.getContentText()).choices || [])[0] || {}).message;
  var t = m && String(m.content || '').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

// Diagnóstico para ejecutar desde el editor de Apps Script (Ejecutar › probarArrego):
// le pide a Arrego una respuesta corta y escribe en el registro qué IA contestó. No guarda nada en las hojas.
function probarArrego() {
  cargarPlantillas();
  var r = agente({ admin: true, nombre: 'Prueba desde el editor' }, { mensaje: '¿Cuántos pallets reviso en el chequeo de muelle y qué ítems son críticos? Responde en 5 líneas.', tarea: 'pregunta' });
  Logger.log('IA que respondió: ' + (r.modelo || 'reglas sin IA'));
  Logger.log('Pasos: ' + (r.pasos || []).join(' · '));
  Logger.log('Respuesta: ' + String(r.texto || '').slice(0, 1200));
  return r.modelo;
}
