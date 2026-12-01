// Servidor de pruebas: sirve la pantalla (movil/) y una nube simulada en /nube (el mismo Codigo.gs con Google de mentira).
// Uso: node google/pruebas/servidor.js [puerto]   → imprime la clave del administrador.
process.env.SOLO_ENTORNO = '1';
const http = require('http'), fs = require('fs'), path = require('path');
const { ctx, props, post } = require('./simular.js');
require('./google-extra.js')(ctx, require('./simular.js').raiz, require('./simular.js').llamadasIA); // Docs con tablas, Calendar con hora, Gmail de solo lectura (Informes, Reuniones, Cruce)
ctx.inicializar();
const raizWeb = path.join(__dirname, '..', '..', 'movil');
const tipos = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown', '.svg': 'image/svg+xml' };
const puerto = Number(process.argv[2]) || 8790;
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/nube') {
    if (req.method !== 'POST') { res.end('nube de prueba'); return; }
    let cuerpo = '';
    req.on('data', (c) => { cuerpo += c; });
    req.on('end', () => {
      let r;
      try { r = post(JSON.parse(cuerpo)); } catch (e) { r = { error: String(e.message || e) }; }
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r));
    });
    return;
  }
  if (u.pathname === '/__clave') { res.end(props.ADMIN_CLAVE); return; }
  // Solo pruebas: prende o apaga la IA simulada (llaves de mentira)
  if (u.pathname === '/__ia') { if (u.searchParams.get('on') === '1') { props.GEMINI_KEY = 'AQ.prueba'; } else { delete props.GEMINI_KEY; } res.end('ok'); return; }
  const f = path.join(raizWeb, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!f.startsWith(raizWeb) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': (tipos[path.extname(f)] || 'application/octet-stream') + ';charset=utf-8' });
  fs.createReadStream(f).pipe(res);
}).listen(puerto, () => console.log(`Servidor de prueba en http://localhost:${puerto}/  clave admin: ${props.ADMIN_CLAVE}`));
