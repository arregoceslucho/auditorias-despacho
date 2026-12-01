// Escáner: la foto de un formato en papel (ya "virtualizada" por la app: recortada a 1600 px, gris y con contraste)
// se guarda en Drive y la IA la lee (Gemini con imagen; si falla, Groq con un modelo de visión).
// La app muestra lo leído para que la persona lo revise antes de enviar. Nunca se guarda un registro solo con la IA.

var MAX_ESCANEO = 2500000; // 2,5 MB
var MODELO_VISION_GROQ = 'meta-llama/llama-4-scout-17b-16e-instruct';

function escanear(q, b) {
  var b64 = String(b.base64 || '').replace(/^data:[^,]+,/, '');
  if (b64.length < 2000) throw err('Falta la foto del formato', 400);
  var bytes = Utilities.base64Decode(b64);
  if (bytes.length > MAX_ESCANEO) throw err('La foto es muy grande (máx. 2,5 MB)', 413);
  limitarAgente(q);
  var fid = formato(String(b.formato || '')) ? String(b.formato) : '';

  // 1) Guardar la imagen en Drive (carpeta del auditor › mes › Escaneos, o Escaneos general)
  var carpeta = q.auditor ? subcarpeta(subcarpeta(carpetaAuditor(q.auditor), mesDe(hoyCol())), 'Escaneos') : subcarpeta(carpetaRaiz(), 'Escaneos');
  var nombre = 'Escaneo ' + (fid || 'formato') + ' ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmmss') + '.jpg';
  var archivo = carpeta.createFile(Utilities.newBlob(bytes, 'image/jpeg', nombre));

  // 2) Leer con IA
  var instrucciones = [
    'Eres Arrego, auditor senior de despacho de un CEDI (centro de distribución) en Colombia.',
    'Te paso la FOTO de un formato de auditoría en papel, llenado a mano o impreso. Tu trabajo es transcribirlo a JSON, sin inventar.',
    fid ? 'El formato es "' + fid + '".' : 'Primero identifica cuál de los formatos es (por su título y código, p. ej. "FORMATO 1..5" o el código de un formato propio del CEDI, o por su contenido).',
    'Reglas:',
    '- Copia exactamente lo que está escrito. Si algo no se lee o está vacío, NO lo pongas.',
    '- Casillas: una X, chulo o marca en la columna "Cumple"/"Sí" = "si"; en "No" = "no"; en "N/A" = "na".',
    '- Fechas en formato AAAA-MM-DD (en Colombia se escribe día/mes/año).',
    '- Números sin unidades (99,6 % → 99.6).',
    '- No incluyas nombre del auditor, SAP ni firmas: eso lo pone la app.',
    '- En "dudas" anota lo que no se lee bien o es ambiguo, para que la persona lo revise.',
    'Devuelve SOLO este JSON: {"formato": ' + (fid ? '"' + fid + '"' : 'el id del formato ("f1".."f5" o "p-…")') + ', "confianza": número de 0 a 1, "datos": { ...campos del formato... }, "dudas": ["..."]}',
    '',
    'CAMPOS DE CADA FORMATO:',
    esquemaEscaneo(fid),
  ].join('\n');

  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  if (!gk && !qk) return { foto_id: archivo.getId(), formato: fid, datos: {}, cambios: 0, dudas: ['La nube no tiene llaves de IA: la foto quedó adjunta, pero hay que llenar el formato a mano.'], modelo: 'sin IA' };
  var errores = [], crudo = '', modelo = '';
  if (gk) { try { crudo = visionGemini(gk, pr.getProperty('GEMINI_MODELO'), b64, instrucciones); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
  if (!crudo && qk) { try { crudo = visionGroq(qk, pr.getProperty('GROQ_VISION') || MODELO_VISION_GROQ, b64, instrucciones); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
  if (!crudo) return { foto_id: archivo.getId(), formato: fid, datos: {}, cambios: 0, dudas: ['La IA no pudo leer la foto ahora (' + errores.join(' · ').slice(0, 160) + '). La foto quedó adjunta.'], modelo: 'sin respuesta' };

  var r = jsonDeTexto(crudo);
  var fLeido = fid || (formato(String(r.formato || '')) ? String(r.formato) : '');
  if (!fLeido) return { foto_id: archivo.getId(), formato: '', datos: {}, cambios: 0, dudas: ['No reconocí qué formato es. Elige el formato y vuelve a escanear.'], modelo: modelo };
  // Se valida todo lo leído con las mismas reglas de la app
  var base = datosIniciales(fLeido, q.auditor || {});
  var ap = aplicarEscaneo(fLeido, base, r.datos || {});
  var dudas = (Array.isArray(r.dudas) ? r.dudas : []).map(function (x) { return texto(x, 200); }).slice(0, 12);
  return { foto_id: archivo.getId(), formato: fLeido, leido: r.datos || {}, cambios: ap.cambios, campos: ap.campos, dudas: dudas,
    confianza: Math.max(0, Math.min(1, Number(r.confianza) || 0)), modelo: modelo };
}

function jsonDeTexto(t) {
  var s = String(t || '').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(s); } catch (x) { /* se busca el objeto */ }
  var i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i >= 0 && j > i) { try { return JSON.parse(s.slice(i, j + 1)); } catch (x) { /* nada */ } }
  return {};
}

function visionGemini(clave, fijo, b64, instrucciones) {
  var cuerpo = { contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: instrucciones }] }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 8192, responseMimeType: 'application/json' } };
  return conModelos(listaGemini(clave, fijo), 'gemini_ok', function (m) { return pedirGemini(clave, m, cuerpo); });
}

function visionGroq(clave, modelo, b64, instrucciones) {
  var fijo = modelo && modelo !== MODELO_VISION_GROQ ? modelo : PropertiesService.getScriptProperties().getProperty('GROQ_VISION');
  var base = { temperature: 0.1, max_tokens: 4096, response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: [{ type: 'text', text: instrucciones }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b64 } }] }] };
  return conModelos(listaGroq(clave, fijo, true), 'groq_vision_ok', function (m) { return pedirGroq(clave, m, base); });
}
