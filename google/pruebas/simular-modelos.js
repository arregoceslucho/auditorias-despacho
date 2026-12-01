// Prueba la elección de modelos vivos (Modelos.gs): lista de modelos, 503/404 → siguiente modelo, Groq sin llama-3.3.
process.env.SOLO_ENTORNO = '1';
const { ctx, props } = require('./simular.js');
let total = 0, fallas = 0;
const ok = (c, m) => { total++; if (c) console.log('  ✓', m); else { fallas++; console.log('  ✗', m); } };
ctx.inicializar();
const resp = (code, obj) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(obj) });
const llamadas = [];
ctx.UrlFetchApp.fetch = (url, op = {}) => {
  const cuerpo = op.payload ? JSON.parse(op.payload) : null;
  llamadas.push({ url, cuerpo });
  if (/generativelanguage.*\/models\?/.test(url)) return resp(200, { models: [
    { name: 'models/gemini-9.9-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-9.9-flash-lite', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-9.9-pro', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-embedding-9', supportedGenerationMethods: ['embedContent'] }] });
  if (/gemini-9\.9-flash:generateContent/.test(url)) return resp(503, { error: 'sobrecargado' });
  if (/gemini-9\.9-flash-lite:generateContent/.test(url)) return resp(200, { candidates: [{ content: { parts: [{ text: 'pensando…', thought: true }, { text: 'Respuesta de Gemini lite.' }] } }] });
  if (/api\.groq\.com\/openai\/v1\/models/.test(url)) return resp(200, { data: [{ id: 'openai/gpt-oss-120b' }, { id: 'whisper-large-v3' }, { id: 'qwen/qwen3.8-27b' }, { id: 'meta-llama/llama-prompt-guard-2-22m' }] });
  if (/api\.groq\.com.*chat\/completions/.test(url)) {
    if (cuerpo.model === 'openai/gpt-oss-120b' && cuerpo.include_reasoning === false) return resp(200, { choices: [{ message: { content: 'Respuesta de gpt-oss.' } }] });
    return resp(404, { error: 'model_not_found' });
  }
  return resp(404, {});
};
props.GEMINI_KEY = 'AQ.prueba'; props.GROQ_KEY = 'gsk_prueba';
const lg = ctx.listaGemini('AQ.prueba', '');
ok(lg[0] === 'gemini-9.9-flash' && lg[1] === 'gemini-9.9-flash-lite' && !lg.includes('gemini-9.9-pro'), 'lista de Gemini: flash más nuevo primero, sin pro ni embeddings');
const t = ctx.llamarGemini('AQ.prueba', '', 'contexto', [], 'hola', 300);
ok(t === 'Respuesta de Gemini lite.', 'si el primer Gemini da 503, responde el siguiente (y sin el texto «pensando»)');
ok(ctx.listaGemini('AQ.prueba', '')[0] === 'gemini-9.9-flash-lite', 'recuerda el modelo que funcionó');
const lq = ctx.listaGroq('gsk_prueba', '', false);
ok(lq[0] === 'openai/gpt-oss-120b' && !lq.some((x) => /whisper|guard/.test(x)), 'Groq: gpt-oss-120b primero, sin modelos de voz ni de seguridad');
ok(ctx.llamarGroq('gsk_prueba', '', 'contexto', [], 'hola', 300) === 'Respuesta de gpt-oss.', 'Groq responde con gpt-oss sin mostrar su razonamiento');
ok(ctx.listaGroq('gsk_prueba', 'mi-modelo', false)[0] === 'mi-modelo', 'GROQ_MODELO en Propiedades va primero');
const lv = ctx.listaGroq('gsk_prueba', '', true);
ok(lv[0] === 'qwen/qwen3.8-27b', 'visión en Groq: busca un modelo que acepte imágenes en la lista viva');
// todo falla → error claro
ctx.UrlFetchApp.fetch = (url) => (/models/.test(url) && !/generateContent|chat/.test(url) ? resp(500, {}) : resp(404, {}));
ctx.CacheService.getScriptCache().remove('gemini_lista'); ctx.CacheService.getScriptCache().remove('gemini_ok');
let msg = ''; try { ctx.llamarGemini('AQ.prueba', '', 'c', [], 'h', 100); } catch (e) { msg = e.message; }
ok(/gemini-2\.5-flash respuesta 404/.test(msg), 'sin lista usa los de respaldo y explica qué falló');
const m = ctx.modelosIA();
ok(m && m.gemini && m.groq, 'modelosIA() muestra qué modelos ve la nube');
// biblioteca desde GitHub
const fs = require('fs'), path = require('path');
const dirBib = path.join(__dirname, '..', '..', 'movil', 'biblioteca');
ctx.UrlFetchApp.fetch = (url) => (/indice\.json$/.test(url) ? resp(200, JSON.parse(fs.readFileSync(path.join(dirBib, 'indice.json'), 'utf8'))) : resp(404, {}));
ctx.UrlFetchApp.fetchAll = (pedidos) => pedidos.map((p) => { const n = decodeURIComponent(p.url.split('/').pop()); const f = path.join(dirBib, n); return fs.existsSync(f) ? { getResponseCode: () => 200, getContentText: () => fs.readFileSync(f, 'utf8') } : { getResponseCode: () => 404, getContentText: () => '' }; });
const bib = ctx.bibliotecaDesdeGithub();
const totalBib = JSON.parse(fs.readFileSync(path.join(dirBib, 'indice.json'), 'utf8')).documentos.length;
ok(bib.guardados === totalBib && bib.fallas.length === 0, `biblioteca desde GitHub: ${bib.guardados} de ${totalBib} documentos a Drive`);
ok(ctx.buscarBiblioteca('pallets chequeo muelle críticos', 3).length > 0, 'después Arrego encuentra fragmentos de la biblioteca');
console.log(`\n${total - fallas} de ${total} pruebas bien`);
process.exit(fallas ? 1 : 0);
