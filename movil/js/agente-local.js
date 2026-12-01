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

// Guías que Arrego sabe de memoria (sirven aunque la biblioteca no tenga ese tema).
// Con internet, la nube arma el plan o la plantilla con los datos reales; sin internet, explica cómo hacerlo.
export const GUIAS = [
  { id: 'plan_seguimiento', re: /plan(es)? de seguimiento|seguimiento (a|de) (las )?auditorias|programa de auditoria|cronograma de auditoria|plan de auditorias/,
    consulta: 'plan seguimiento auditorias frecuencia riesgo calibracion muestreo evaluacion desempeno',
    titulo: 'Cómo hacer un plan de seguimiento de auditorías de despacho', texto: [
      '1. Objetivo: verificar con evidencia que lo despachado llega completo, correcto y en buen estado, y corregir el proceso a tiempo.',
      '2. Alcance: auditores activos, naves (Secos, Fríos, Fruver) y formatos: evaluación mensual, chequeo en muelle, cargue de vehículo, conteo ciego y reclamo de tienda.',
      '3. Clasifica a cada auditor por riesgo con el semáforo del tablero: rojo = alto, amarillo = medio, verde = bajo, gris = sin datos.',
      '4. Frecuencia según riesgo: alto → chequeo en muelle y conteo ciego cada semana, cargue cada 2 semanas; medio → chequeo cada semana, conteo y cargue cada 2 semanas; bajo → chequeo cada 2 semanas, conteo y cargue cada 4; sin datos → chequeo semanal para tomar línea base. Evaluación mensual a todos la última semana del mes.',
      '5. Ajustes: reclamo crítico → conteo ciego semanal; nave de fríos → cargue y temperatura más seguido; hallazgo que se repite → chequeo semanal hasta cerrarlo.',
      '6. Metas: conformidad en muelle ≥ 95 %, exactitud ≥ 99 %, vehículos aptos ≥ 95 %, nota ≥ 3,5, cumplimiento de tareas ≥ 90 %, 0 reclamos críticos.',
      '7. Responsables: el administrador crea las tareas y revisa el tablero cada lunes; el supervisor hace chequeos y retroalimentación; el auditor llena sus formatos a tiempo.',
      '8. Calibración: cada 2 semanas el supervisor repite el chequeo de un pallet ya auditado; si difieren en más de 1 ítem, se calibra ese día.',
      '9. Revisión: cada lunes con el tablero; al cierre del mes se rehace el plan (quien pasa a verde baja frecuencia, quien pasa a rojo la sube).',
      'Con señal, el administrador pide en Arrego «Plan de seguimiento completo» y la app lo arma con los datos reales y el botón «Crear estas tareas».'] },
  { id: 'plantilla', re: /plantilla|lista de (chequeo|verificacion)|checklist|formato nuevo|nuevo formato|crear? (un |una )?formato/,
    consulta: 'lista chequeo items criticos hallazgo evidencia redaccion',
    titulo: 'Cómo crear una plantilla (lista de chequeo)', texto: [
      '1. Define para qué proceso es (ej.: devoluciones, recibo, cadena de frío, 5S en muelles) y quién la llena.',
      '2. Encabezado: fecha, auditor y SAP (la app los pone solos), nave, turno y el dato que identifica lo auditado (ruta, tienda, placa, área).',
      '3. Escribe de 8 a 15 ítems que se respondan Sí / No / N/A, cada uno verificable en piso: «qué se revisa y cómo se ve bien».',
      '4. Marca como CRÍTICOS los que, si fallan, obligan a corregir antes de liberar (cantidades, referencia, vencimiento, temperatura, seguridad). Deben ser al menos 3.',
      '5. Agrega un espacio de «Hallazgos, acciones y compromisos»: todo «No» lleva el hallazgo escrito con evidencia (foto si aplica).',
      '6. Firmas: auditor y supervisor.',
      '7. Prueba la plantilla en piso con 2 o 3 casos y ajusta los ítems que generen dudas.',
      'Con señal, el administrador pide en Arrego «Crear plantilla» y usa el botón «Usar como formato» para que quede lista para asignar y llenar.'] },
];

export function guiaLocal(pregunta) {
  const t = String(pregunta || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return GUIAS.find((g) => g.re.test(t)) || null;
}

export async function responderSinInternet(pregunta) {
  const guia = guiaLocal(pregunta);
  let cargada = true;
  try { await cargarBiblioteca(); } catch { cargada = false; }
  if (guia) {
    const extra = cargada ? buscar(`${pregunta} ${guia.consulta}`, trozos, 2) : [];
    const texto = `${guia.titulo} (sin internet):\n${guia.texto.join('\n')}` + (extra.length ? `\n\nDe la biblioteca (${extra[0].titulo} › ${extra[0].seccion}):\n${extra[0].texto.slice(0, 900)}` : '');
    return { texto, fuentes: ['Guía de Arrego › ' + guia.titulo].concat(extra.map((x) => `${x.titulo} › ${x.seccion}`)) };
  }
  if (!cargada) return { texto: 'Sin internet y sin biblioteca cargada. Intenta cuando tengas señal.', fuentes: [] };
  const r = buscar(pregunta);
  if (!r.length) return { texto: 'Sin internet no encontré eso en la biblioteca. Cuando tengas señal te respondo con los datos reales y la IA.', fuentes: [] };
  return { texto: `${r[0].titulo} › ${r[0].seccion}:\n${r[0].texto}`, fuentes: r.map((x) => `${x.titulo} › ${x.seccion}`) };
}
