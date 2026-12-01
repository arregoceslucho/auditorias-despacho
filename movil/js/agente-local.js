// Arrego sin internet: busca en la biblioteca que viene dentro de la app (Arrego + THEMENDO).
// Con internet, la app le pregunta a la nube (datos reales + IA). Esto es el respaldo.

let trozos = null;
const VACIAS = new Set('como para que cual cuales donde cuando porque por una uno las los del con sin este esta esto hay hago puedo debo tiene tengo quiero sobre mas muy el la de en se me es un al lo le su'.split(' '));
export function palabras(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !VACIAS.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(ando|iendo|aron|ar|er|ir|as|es|os|a|o|e|s)$/, '').slice(0, 6) : w));
}

export function partir(nombre, contenido) {
  const titulo = ((contenido.match(/^# (.+)$/m) || [])[1] || nombre).replace(/^Biblioteca:\s*/, '').trim();
  const claves = ((contenido.match(/^claves:(.+)$/m) || [])[1] || '');
  const out = [];
  for (const p of contenido.split(/\n(?=#{2,3} )/)) {
    const cab = ((p.match(/^#{1,3} (.+)$/m) || [])[1] || titulo).replace(/^Biblioteca:\s*/, '').trim();
    const cuerpo = p.replace(/^claves:.*$/m, '').replace(/^#{1,3} .+$/m, '').trim();
    if (cuerpo.length < 20) continue;
    out.push({ doc: nombre, titulo, seccion: cab, texto: cuerpo.slice(0, 1800), cab: palabras(`${titulo} ${cab} ${claves}`), cuerpo: palabras(cuerpo) });
  }
  return out;
}

export async function cargarBiblioteca(base = 'biblioteca/') {
  if (trozos) return trozos;
  const ind = await (await fetch(base + 'indice.json')).json();
  const lista = await Promise.all(ind.documentos.map(async (d) => partir(d.nombre, await (await fetch(base + d.nombre)).text())));
  trozos = lista.flat();
  return trozos;
}

export function buscar(consulta, lista = trozos || [], max = 3) {
  const q = palabras(consulta);
  if (!q.length) return [];
  return lista.map((t) => {
    let p = 0;
    const cuenta = {};
    for (const w of t.cuerpo) cuenta[w] = (cuenta[w] || 0) + 1;
    for (const w of q) { if (t.cab.includes(w)) p += 3; if (cuenta[w]) p += 1 + Math.min(2, cuenta[w] - 1) * 0.25; }
    return { ...t, puntos: p };
  }).filter((t) => t.puntos >= 3).sort((a, b) => b.puntos - a.puntos).slice(0, max);
}

export async function responderSinInternet(pregunta) {
  try { await cargarBiblioteca(); } catch { return { texto: 'Sin internet y sin biblioteca cargada. Intenta cuando tengas señal.', fuentes: [] }; }
  const r = buscar(pregunta);
  if (!r.length) return { texto: 'Sin internet no encontré eso en la biblioteca. Cuando tengas señal te respondo con los datos reales y la IA.', fuentes: [] };
  return { texto: `${r[0].titulo} › ${r[0].seccion}:\n${r[0].texto}`, fuentes: r.map((x) => `${x.titulo} › ${x.seccion}`) };
}
