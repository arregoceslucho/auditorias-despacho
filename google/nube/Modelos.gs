// Elige los modelos de IA que están VIVOS hoy y, si uno falla, prueba el siguiente.
// Google y Groq retiran modelos cada pocos meses (ej.: Groq apagó llama-3.3-70b-versatile y llama-4-scout en 2026);
// por eso la nube consulta la lista de modelos de cada servicio (se guarda 6 horas) en vez de tener uno fijo.
// Si en Propiedades del script se pone GEMINI_MODELO, GROQ_MODELO o GROQ_VISION, se usa ese primero.

var REINTENTAR_CON_OTRO = [404, 408, 429, 500, 502, 503, 504];
var GEMINI_RESPALDO = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
var GROQ_TEXTO_PREFERIDOS = [/^openai\/gpt-oss-120b$/, /^qwen\/qwen3\.\d+-\d+b$/, /^moonshotai\/kimi/, /^openai\/gpt-oss-20b$/, /^llama-3\.3-70b/, /^meta-llama\/llama-4/, /^llama-3\.1-8b/];
var GROQ_TEXTO_RESPALDO = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile'];
var GROQ_VISION_PREFERIDOS = [/llama-4-(scout|maverick)/, /vision/, /(-|\/)vl(-|$)/, /qwen3\.\d+-\d+b/, /muse-spark/];

function listaGemini(clave, fijo) {
  var c = CacheService.getScriptCache(), guardada = c.get('gemini_lista');
  var lista = guardada ? JSON.parse(guardada) : null;
  if (!lista) {
    lista = [];
    try {
      var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': clave }, muteHttpExceptions: true });
      if (r.getResponseCode() === 200) {
        var vistos = (JSON.parse(r.getContentText()).models || []).filter(function (x) { return (x.supportedGenerationMethods || []).indexOf('generateContent') >= 0; })
          .map(function (x) { return String(x.name || '').replace('models/', ''); })
          .filter(function (n) { return /^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(n); });
        vistos.sort(function (a, b) {
          var va = parseFloat(a.split('-')[1]), vb = parseFloat(b.split('-')[1]);
          if (vb !== va) return vb - va;
          return (/-lite$/.test(a) ? 1 : 0) - (/-lite$/.test(b) ? 1 : 0); // flash antes que flash-lite
        });
        lista = vistos;
      }
    } catch (x) { /* sin lista: se usan los de respaldo */ }
    GEMINI_RESPALDO.forEach(function (m) { if (lista.indexOf(m) < 0) lista.push(m); });
    c.put('gemini_lista', JSON.stringify(lista), 21600);
  }
  return ordenarConPreferido(lista, fijo, c.get('gemini_ok'));
}

function listaGroq(clave, fijo, vision) {
  var c = CacheService.getScriptCache(), guardada = c.get('groq_ids');
  var ids = guardada ? JSON.parse(guardada) : null;
  if (!ids) {
    ids = [];
    try {
      var r = UrlFetchApp.fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + clave }, muteHttpExceptions: true });
      if (r.getResponseCode() === 200) ids = (JSON.parse(r.getContentText()).data || []).filter(function (x) { return x.active !== false; }).map(function (x) { return String(x.id || ''); });
    } catch (x) { /* sin lista */ }
    ids = ids.filter(function (id) { return id && !/whisper|guard|orpheus|tts|playai|distil|compound/i.test(id); });
    c.put('groq_ids', JSON.stringify(ids), 21600);
  }
  var prefs = vision ? GROQ_VISION_PREFERIDOS : GROQ_TEXTO_PREFERIDOS, lista = [];
  prefs.forEach(function (re) { ids.forEach(function (id) { if (re.test(id) && lista.indexOf(id) < 0) lista.push(id); }); });
  if (!ids.length) lista = vision ? [MODELO_VISION_GROQ] : GROQ_TEXTO_RESPALDO.slice();
  return ordenarConPreferido(lista, fijo, c.get(vision ? 'groq_vision_ok' : 'groq_ok'));
}

function ordenarConPreferido(lista, fijo, ultimoBueno) {
  var l = lista.slice();
  [ultimoBueno, fijo].forEach(function (m) { if (m) { l = l.filter(function (x) { return x !== m; }); l.unshift(m); } });
  return l.slice(0, 4);
}

// Prueba los modelos en orden; si uno no existe, está saturado o sin cupo, sigue con el próximo.
function conModelos(lista, claveCache, llamar) {
  var errores = [];
  for (var i = 0; i < lista.length; i++) {
    try {
      var t = llamar(lista[i]);
      CacheService.getScriptCache().put(claveCache, lista[i], 21600);
      return t;
    } catch (x) {
      errores.push(lista[i] + ' ' + x.message);
      if (REINTENTAR_CON_OTRO.indexOf(x.estado) < 0) break;
    }
  }
  var e = err(errores.join(' · ') || 'sin modelos', 502);
  if (errores.length && errores.every(function (m) { return /cupo/.test(m); })) e.estado = 429;
  throw e;
}

function respuestaIA(r, servicio) {
  var code = r.getResponseCode();
  if (code === 200) return JSON.parse(r.getContentText());
  throw err(code === 429 ? 'cupo de ' + servicio + ' agotado por ahora' : 'respuesta ' + code, code);
}

// Parámetros para que los modelos «que piensan» no gasten todo el espacio pensando
function extrasGroq(modelo) {
  if (/gpt-oss/.test(modelo)) return { reasoning_effort: 'low', include_reasoning: false };
  if (/qwen3/.test(modelo)) return { reasoning_format: 'hidden' };
  return {};
}
function payloadGroq(modelo, base) {
  var p = JSON.parse(JSON.stringify(base)), ex = extrasGroq(modelo);
  p.model = modelo;
  for (var k in ex) p[k] = ex[k];
  return p;
}
function pedirGroq(clave, modelo, base) {
  var op = { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + clave } };
  op.payload = JSON.stringify(payloadGroq(modelo, base));
  var r = UrlFetchApp.fetch('https://api.groq.com/openai/v1/chat/completions', op);
  if (r.getResponseCode() === 400 && Object.keys(extrasGroq(modelo)).length) { // el modelo no acepta los extras: se repite sin ellos
    var simple = JSON.parse(JSON.stringify(base)); simple.model = modelo; op.payload = JSON.stringify(simple);
    r = UrlFetchApp.fetch('https://api.groq.com/openai/v1/chat/completions', op);
  }
  var j = respuestaIA(r, 'Groq');
  var m = ((j.choices || [])[0] || {}).message;
  var t = m && String(m.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}
function pedirGemini(clave, modelo, cuerpo) {
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modelo + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': clave }, payload: JSON.stringify(cuerpo),
  });
  var c = (respuestaIA(r, 'Gemini').candidates || [])[0];
  var t = c && c.content && (c.content.parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

// Para revisar desde el editor qué modelos ve la nube hoy (Ejecutar › modelosIA)
function modelosIA() {
  var pr = PropertiesService.getScriptProperties(), c = CacheService.getScriptCache();
  ['gemini_lista', 'groq_ids'].forEach(function (k) { c.remove(k); });
  var out = {};
  if (pr.getProperty('GEMINI_KEY')) out.gemini = listaGemini(pr.getProperty('GEMINI_KEY'), pr.getProperty('GEMINI_MODELO'));
  var qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  if (qk) { out.groq = listaGroq(qk, pr.getProperty('GROQ_MODELO'), false); out.groq_vision = listaGroq(qk, pr.getProperty('GROQ_VISION'), true); }
  Logger.log(JSON.stringify(out, null, 1));
  return out;
}
