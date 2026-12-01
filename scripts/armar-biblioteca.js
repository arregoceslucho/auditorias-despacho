// Copia la biblioteca de Arrego (biblioteca/*.md) y la de THEMENDO (biblioteca/themendo/*.md) a movil/biblioteca/
// con su indice.json. La app la usa sin internet y el administrador la sube a Drive para la nube.
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), DEST = path.join(RAIZ, 'movil', 'biblioteca');
fs.mkdirSync(DEST, { recursive: true });
const docs = [];
for (const [dir, origen] of [['biblioteca', 'Arrego'], ['biblioteca/themendo', 'THEMENDO']]) {
  for (const f of fs.readdirSync(path.join(RAIZ, dir)).filter((x) => x.endsWith('.md')).sort()) {
    const t = fs.readFileSync(path.join(RAIZ, dir, f), 'utf8');
    if (/AKfycb|AIza[0-9A-Za-z_-]{20}|gsk_[0-9A-Za-z]{20}/.test(t)) throw new Error(f + ' parece traer una clave');
    if (docs.some((d) => d.nombre === f)) throw new Error('Documento repetido: ' + f);
    fs.writeFileSync(path.join(DEST, f), t);
    const titulo = ((t.match(/^# (.+)$/m) || [])[1] || f).replace(/^Biblioteca:\s*/, '').trim();
    docs.push({ nombre: f, titulo, origen, largo: t.length });
  }
}
fs.writeFileSync(path.join(DEST, 'indice.json'), JSON.stringify({ version: 1, documentos: docs }, null, 1));
console.log(`${docs.length} documentos (${docs.filter((d) => d.origen === 'Arrego').length} de Arrego, ${docs.filter((d) => d.origen === 'THEMENDO').length} de THEMENDO)`);
