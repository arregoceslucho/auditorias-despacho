// Arma google/publicar/Codigo.gs (un solo archivo para pegar en Apps Script):
//   formatos.js y tablero.js de la app (encerrados para que sus ayudas internas no choquen) + google/nube/*.gs
// Uso: node google/publicar/armar.js
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..');
function modulo(rel, nombre) {
  let s = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
  s = s.replace(/^import .*$/gm, '');
  const nombres = [...s.matchAll(/^export (?:const|function|let) (\w+)/gm)].map((m) => m[1]);
  s = s.replace(/^export (const|function|let) /gm, '$1 ');
  if (/\bexport\b\s*[{*]/.test(s)) throw new Error(rel + ': export que el armador no entiende');
  return `// ---- ${rel} (compartido con la app) ----\nvar ${nombre} = (function () {\n${s}\nreturn { ${nombres.join(', ')} };\n})();\n` +
    nombres.map((n) => `var ${n} = ${nombre}.${n};`).join('\n') + '\n';
}
const partes = [
  '// Archivo armado automáticamente por google/publicar/armar.js — no lo edites a mano.\n// Pega TODO este contenido en el archivo Código.gs del proyecto de Apps Script.\n',
  modulo('movil/js/formatos.js', '__formatos'),
  modulo('movil/js/tablero.js', '__tablero'),
  modulo('movil/js/correo.js', '__correo'),
  ...fs.readdirSync(path.join(RAIZ, 'google/nube')).filter((f) => f.endsWith('.gs')).sort((a, b) => (a === 'Codigo.gs' ? -1 : b === 'Codigo.gs' ? 1 : a.localeCompare(b)))
    .map((f) => `// ---- google/nube/${f} ----\n` + fs.readFileSync(path.join(RAIZ, 'google/nube', f), 'utf8')),
];
const salida = partes.join('\n');
fs.writeFileSync(path.join(__dirname, 'Codigo.gs'), salida);
fs.copyFileSync(path.join(RAIZ, 'google/nube/appsscript.json'), path.join(__dirname, 'appsscript.json'));
console.log(`Codigo.gs: ${salida.length} caracteres`);
