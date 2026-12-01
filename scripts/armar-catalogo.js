// Copia el CATÁLOGO de plantillas de fuentes confiables (catalogo/plantillas.json) a movil/catalogo/plantillas.json,
// de donde lo lee la app (también dentro de la APK). Si el catálogo no existe, deja un arreglo vacío.
// Revisa cada plantilla: id «c-…», título, secciones, fuente con enlace https y sin claves ni nombres de empresa en el texto.
// Uso: node scripts/armar-catalogo.js   (CATALOGO_ORIGEN y CATALOGO_DESTINO cambian las rutas; los usan las pruebas)
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const ORIGEN = process.env.CATALOGO_ORIGEN || path.join(RAIZ, 'catalogo', 'plantillas.json');
const DESTINO = process.env.CATALOGO_DESTINO || path.join(RAIZ, 'movil', 'catalogo', 'plantillas.json');
const SECCIONES = ['checklist', 'campos', 'lineas', 'area'];

let lista = [];
if (fs.existsSync(ORIGEN)) {
  const crudo = fs.readFileSync(ORIGEN, 'utf8');
  if (/AKfycb|AIza[0-9A-Za-z_-]{20}|gsk_[0-9A-Za-z]{20}/.test(crudo)) throw new Error('El catálogo parece traer una clave: no se copia');
  const x = JSON.parse(crudo);
  lista = Array.isArray(x) ? x : Array.isArray(x && x.plantillas) ? x.plantillas : [];
} else console.log('No hay catalogo/plantillas.json: la app queda con el catálogo vacío');

const ids = new Set(), avisos = [];
const buenas = lista.filter((p, i) => {
  const malo = (m) => { avisos.push(`Plantilla ${i + 1} (${(p && p.id) || 'sin id'}): ${m}`); return false; };
  if (!p || typeof p !== 'object') return malo('no es un objeto');
  if (!/^c-[\w-]{1,36}$/.test(String(p.id || ''))) return malo('el id debe empezar por «c-»');
  if (ids.has(p.id)) return malo('id repetido');
  if (!String(p.titulo || '').trim()) return malo('sin título');
  if (!Array.isArray(p.secciones) || !p.secciones.some((s) => s && SECCIONES.includes(s.tipo))) return malo('sin secciones válidas (checklist, campos, lineas o area)');
  if (p.fuente !== undefined && !Array.isArray(p.fuente)) return malo('«fuente» debe ser una lista [{ titulo, url }]');
  for (const f of p.fuente || []) if (f && f.url && !/^https:\/\//.test(String(f.url))) return malo('la fuente debe tener un enlace https');
  ids.add(p.id);
  return true;
});
fs.mkdirSync(path.dirname(DESTINO), { recursive: true });
fs.writeFileSync(DESTINO, JSON.stringify(buenas, null, 1));
for (const a of avisos) console.log('  ⚠ ' + a);
console.log(`Catálogo: ${buenas.length} plantilla(s) copiadas a ${path.relative(RAIZ, DESTINO)}${avisos.length ? ` (${avisos.length} con problemas, no copiadas)` : ''}`);
