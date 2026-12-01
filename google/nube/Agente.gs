// =====================================================================================
//  ARREGO · Senior en auditoría de despacho, inventarios, redacción, informes y diagnóstico.
//  Responde con los DATOS REALES de la nube (tablero, auditores, hallazgos, reclamos) y con la
//  biblioteca en Drive (la suya + la de THEMENDO). Con GEMINI_KEY y/o GROQ_KEY redacta con IA;
//  sin llaves igual responde con el diagnóstico por reglas y los trozos de la biblioteca.
//  Tareas complejas: diagnóstico del equipo, informe de un auditor, plan de acción, correo,
//  retroalimentación, análisis de reclamos. Las hace en pasos: junta datos → analiza → redacta.
// =====================================================================================

var INSTRUCCIONES_ARREGO = [
  'Eres ARREGO, auditor senior de despacho de un CEDI (centro de distribución) en Colombia. No menciones nombres de empresas: di «el CEDI».',
  'Eres experto en auditoría de despacho y cargue, inventarios, conteo ciego, FEFO, conformación de pallets, cadena de frío, causa raíz, redacción de informes y correos, diagnóstico con indicadores y planes de acción.',
  'Respondes en español de Colombia, claro, profesional y práctico. Usa viñetas y números cuando ayudan.',
  'Reglas: 1) Usa SOLO los DATOS DE LA NUBE y los FRAGMENTOS DE LA BIBLIOTECA que te dan. Si un número no está, no lo inventes: di qué dato falta.',
  '2) Los procedimientos internos de la compañía mandan; si no están en los datos, no los inventes.',
  '3) Hallazgos con evidencia, sin culpables: se corrige el proceso. Cada acción con responsable y fecha.',
  '4) Propones, no ejecutas: las decisiones las toma el administrador o el supervisor.',
  '5) Si falta un dato clave para la tarea, haz UNA pregunta corta al final.',
  '6) Si usaste la biblioteca, al final pon «Fuente: …» con el documento.',
].join('\n');

var TAREAS_ARREGO = {
  diagnostico: { titulo: 'Diagnóstico del equipo', pedido: 'Haz el DIAGNÓSTICO del periodo: 1) resumen ejecutivo en 3 líneas; 2) qué está bien; 3) problemas en orden de impacto (con cifras); 4) causas probables; 5) plan de acción de 5 puntos con responsable sugerido y plazo; 6) qué medir la próxima semana.', max: 1400 },
  informe_auditor: { titulo: 'Informe de un auditor', pedido: 'Redacta el INFORME DE DESEMPEÑO del auditor indicado: datos del periodo, fortalezas, oportunidades con evidencia (cifras y hallazgos), compromisos y plan de mejora individual con fechas, y cómo dar la retroalimentación en piso.', max: 1400 },
  plan_accion: { titulo: 'Plan de acción', pedido: 'Arma un PLAN DE ACCIÓN en tabla de texto (Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide) para los 3 a 6 problemas más importantes del periodo.', max: 1200 },
  correo: { titulo: 'Correo', pedido: 'Redacta un CORREO profesional (asunto, saludo, primera línea con el mensaje, datos, petición clara con fecha, cierre) sobre lo que pide el usuario, con las cifras del periodo.', max: 900 },
  reclamos: { titulo: 'Análisis de reclamos', pedido: 'Analiza los RECLAMOS DE TIENDA del periodo: tipos, críticos, abiertos, auditores y causas que se repiten; propone causa raíz probable (5 porqués) y acciones para que no se repitan.', max: 1200 },
  retroalimentacion: { titulo: 'Retroalimentación', pedido: 'Prepara la RETROALIMENTACIÓN EN PISO para el auditor indicado: qué reconocer, qué corregir (con evidencia), compromisos concretos y cuándo se vuelve a verificar. Tono respetuoso y directo.', max: 900 },
  pregunta: { titulo: 'Pregunta', pedido: 'Responde la pregunta del usuario.', max: 900 },
};

function detectarTarea(m) {
  var t = String(m || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/diagnost|como vamos|como va el equipo|estado general/.test(t)) return 'diagnostico';
  if (/informe|reporte/.test(t) && /auditor|de [a-z]+ [a-z]+|sap/.test(t)) return 'informe_auditor';
  if (/plan de accion|plan de mejora/.test(t)) return 'plan_accion';
  if (/correo|email|mensaje para/.test(t)) return 'correo';
  if (/reclamo|novedad de tienda/.test(t)) return 'reclamos';
  if (/retroaliment|feedback/.test(t)) return 'retroalimentacion';
  return 'pregunta';
}

function agente(q, b) {
  var mensaje = String(b.mensaje || '').trim().slice(0, 1500);
  if (mensaje.length < 2) throw err('Escribe la pregunta o la tarea', 400);
  limitarAgente(q);
  var tipo = TAREAS_ARREGO[b.tarea] ? b.tarea : detectarTarea(mensaje);
  if (!q.admin && tipo !== 'pregunta' && tipo !== 'correo') tipo = 'pregunta'; // el auditor no ve datos del equipo
  var pasos = [];

  // Paso 1: juntar los datos
  var hechos = '', tablero = null;
  if (q.admin) {
    var d = datosTablero();
    var desde = /^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || '')) ? b.desde : Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
    var aud = b.auditor_id ? String(b.auditor_id) : buscarAuditorEn(mensaje, d.auditores);
    tablero = armarTablero(d, { desde: desde, hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: (tipo === 'informe_auditor' || tipo === 'retroalimentacion') ? aud : '' });
    hechos = hechosDe(tablero, d, aud);
    pasos.push('Datos: ' + tablero.resumen.registros + ' formatos y ' + tablero.auditores.length + ' auditores del ' + desde + ' a hoy' + (aud ? ' (enfocado en un auditor)' : ''));
  } else if (q.auditor) {
    var mios = registrosDe(q.auditor.id, 40);
    var t2 = armarTablero({ registros: mios, auditores: [q.auditor], tareas: tareasLista({ auditor_id: q.auditor.id }) }, {});
    hechos = 'Auditor: ' + q.auditor.nombre + ' (SAP ' + q.auditor.sap + ')\n' + hechosDe(t2, { registros: mios, auditores: [q.auditor] }, q.auditor.id);
    pasos.push('Tus datos: ' + mios.length + ' formatos');
  }

  // Paso 2: buscar en la biblioteca
  var consulta = mensaje + ' ' + (tipo === 'pregunta' ? '' : TAREAS_ARREGO[tipo].titulo + ' auditoría despacho');
  var trozos = buscarBiblioteca(consulta, tipo === 'pregunta' ? 3 : 4);
  pasos.push('Biblioteca: ' + (trozos.length ? trozos.map(function (x) { return x.titulo; }).filter(function (v, i, l) { return l.indexOf(v) === i; }).join(' · ') : 'sin fragmentos pertinentes'));

  // Paso 3: redactar (IA) o responder con reglas
  var historial = (Array.isArray(b.historial) ? b.historial.slice(-8) : []).map(function (m) { return { de: m && m.de === 'agente' ? 'agente' : 'yo', texto: String((m && m.texto) || '').slice(0, 800) }; });
  var contexto = 'TAREA: ' + TAREAS_ARREGO[tipo].pedido + '\n\nDATOS DE LA NUBE (reales):\n' + (hechos || '(sin datos)') +
    '\n\nFRAGMENTOS DE LA BIBLIOTECA:\n' + (trozos.length ? trozos.map(function (t) { return '[' + t.titulo + ' › ' + t.seccion + ']\n' + t.texto; }).join('\n\n') : '(ninguno)');
  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  var errores = [], texto2 = '', modelo = '';
  if (gk) { try { texto2 = llamarGemini(gk, pr.getProperty('GEMINI_MODELO'), contexto, historial, mensaje, TAREAS_ARREGO[tipo].max); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
  if (!texto2 && qk) { try { texto2 = llamarGroq(qk, pr.getProperty('GROQ_MODELO'), contexto, historial, mensaje, TAREAS_ARREGO[tipo].max); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
  if (!texto2) {
    texto2 = sinIA(tipo, tablero, trozos, mensaje);
    modelo = gk || qk ? 'reglas (la IA no respondió: ' + errores.join(' · ').slice(0, 120) + ')' : 'reglas (sin llaves de IA en la nube)';
  }
  pasos.push('Redacción: ' + modelo);
  guardarLeccion(q, mensaje, texto2);
  return { texto: texto2, tarea: tipo, titulo: TAREAS_ARREGO[tipo].titulo, pasos: pasos, modelo: modelo, fuentes: trozos.map(function (t) { return t.titulo + ' › ' + t.seccion; }),
    diagnostico: tablero ? tablero.diagnostico : null };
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
    l.push(TAREAS_ARREGO[tipo].titulo + ' (por reglas, sin IA):');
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

function guardarLeccion(q, pregunta, respuesta) {
  try { tabla('lecciones').agregar({ fecha: new Date().toISOString(), quien: q.admin ? 'admin' : (q.auditor ? q.auditor.sap : ''), pregunta: texto(pregunta, 500), respuesta: texto(respuesta, 2000), util: '' }); } catch (x) { /* no frena la respuesta */ }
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
