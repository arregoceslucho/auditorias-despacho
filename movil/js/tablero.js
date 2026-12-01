// Tablero y diagnóstico de las auditorías de despacho (funciones puras: las usan la app y la nube).
// registros: [{ id, auditor_id, formato, fecha 'AAAA-MM-DD', metricas: {...}, tarea_id }]
// auditores: [{ id, nombre, sap, nave, turno, activo }]
// tareas: [{ id, auditor_id, formatos: [], estado, vence, creado }]
import { formato } from './formatos.js';

const r1 = (x) => Math.round(x * 10) / 10;
const prom = (l) => (l.length ? r1(l.reduce((s, x) => s + x, 0) / l.length) : null);
const hoyCol = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);

// Nombres cortos de los 5 fijos; los formatos personalizados (p-xxxxxx) se resuelven con su nombre corto.
const NOMBRES_FIJOS = { f1: 'Evaluación mensual', f2: 'Chequeo en muelle', f3: 'Cargue de vehículo', f4: 'Conteo ciego', f5: 'Reclamo de tienda' };
const nombrePersonalizado = (k) => { const f = typeof k === 'string' && /^p-/.test(k) ? formato(k) : null; return f ? f.corto : undefined; };
export const NOMBRES_FORMATO = new Proxy(NOMBRES_FIJOS, {
  get: (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : nombrePersonalizado(k)),
  has: (o, k) => Object.prototype.hasOwnProperty.call(o, k) || !!nombrePersonalizado(k),
});
export const METAS = { nota: 3.5, conformidad: 95, exactitud: 99, aptos: 95, tareas: 90 };

export function armarTablero({ registros = [], auditores = [], tareas = [] }, { desde = '', hasta = '', nave = '', auditor = '' } = {}) {
  const porId = new Map(auditores.map((a) => [a.id, a]));
  const enRango = (f) => (!desde || f >= desde) && (!hasta || f <= hasta);
  const deNave = (aid) => !nave || (porId.get(aid)?.nave || '') === nave;
  const regs = registros.filter((r) => enRango(String(r.fecha || '').slice(0, 10)) && deNave(r.auditor_id) && (!auditor || r.auditor_id === auditor));
  const tars = tareas.filter((t) => deNave(t.auditor_id) && (!auditor || t.auditor_id === auditor) && (!desde || String(t.creado || '').slice(0, 10) >= desde || t.estado !== 'completa'));
  const hoy = hoyCol();

  // Por formato
  const porFormato = {};
  for (const r of regs) porFormato[r.formato] = (porFormato[r.formato] || 0) + 1;

  // Por auditor
  const filas = new Map();
  const fila = (aid) => {
    if (!filas.has(aid)) {
      const a = porId.get(aid) || { id: aid, nombre: '(sin perfil)', sap: '' };
      filas.set(aid, { id: aid, nombre: a.nombre, sap: a.sap, nave: a.nave || '', turno: a.turno || '', registros: 0, notas: [], conformidades: [], exactitudes: [], aptos: [], reclamos: 0, criticos: 0, reprocesos: 0, pallets: 0, tareasPend: 0, tareasVenc: 0, tareasHechas: 0 });
    }
    return filas.get(aid);
  };
  for (const a of auditores) if (a.activo !== false && deNave(a.id) && (!auditor || a.id === auditor)) fila(a.id);
  const items = {}; // Pareto de hallazgos
  const tiposReclamo = {};
  let pallets = 0, palletsAprob = 0, reprocesos = 0, vehiculos = 0, vehAptos = 0, lineas = 0, lineasMal = 0, reclamos = 0, criticos = 0, abiertos = 0, palletsRutas = 0;
  for (const r of regs) {
    const f = fila(r.auditor_id), m = r.metricas || {};
    f.registros++;
    if (r.formato === 'f1' && m.nota != null) f.notas.push(m.nota);
    if (r.formato === 'f2' && m.revisados) {
      f.conformidades.push(m.conformidad); f.pallets += m.revisados;
      pallets += m.revisados; palletsAprob += m.aprobados || 0;
      if (m.reproceso === 'Sí') { f.reprocesos++; reprocesos++; }
    }
    if (r.formato === 'f3') { vehiculos++; if (m.apto) vehAptos++; f.aptos.push(m.apto ? 100 : 0); }
    if (r.formato === 'f4' && m.lineas) { f.exactitudes.push(m.exactitud); lineas += m.lineas; lineasMal += m.lineasError || 0; }
    if (r.formato === 'f5') {
      reclamos++; f.reclamos++;
      if (m.critico) { criticos++; f.criticos++; }
      if (m.abierta) abiertos++;
      tiposReclamo[m.tipo || 'Otro'] = (tiposReclamo[m.tipo || 'Otro'] || 0) + 1;
      palletsRutas += Number(m.palletsRuta) || 0;
    }
    for (const h of m.hallazgos || []) {
      const clave = (r.formato === 'f2' ? String(h.item).replace(/^Pallet \d+ · /, '') : r.formato === 'f5' ? (m.tipo || 'Reclamo') : h.item).slice(0, 80);
      const k = `${NOMBRES_FORMATO[r.formato] || r.formato} · ${clave}`;
      items[k] = (items[k] || 0) + 1;
    }
  }
  for (const t of tars) {
    const f = fila(t.auditor_id);
    if (t.estado === 'completa') f.tareasHechas++;
    else { f.tareasPend++; if (t.vence && t.vence < hoy) f.tareasVenc++; }
  }
  const auditoresTabla = [...filas.values()].map((f) => {
    const nota = f.notas.length ? f.notas[f.notas.length - 1] : null;
    const conf = prom(f.conformidades), exa = prom(f.exactitudes);
    const alertas = [];
    if (nota !== null && nota < METAS.nota) alertas.push(`nota ${nota}`);
    if (conf !== null && conf < METAS.conformidad) alertas.push(`conformidad ${conf}%`);
    if (exa !== null && exa < METAS.exactitud) alertas.push(`exactitud ${exa}%`);
    if (f.criticos) alertas.push(`${f.criticos} reclamo(s) crítico(s)`);
    if (f.tareasVenc) alertas.push(`${f.tareasVenc} tarea(s) vencida(s)`);
    const semaforo = alertas.length >= 2 || f.criticos >= 2 || (nota !== null && nota < 2.5) ? 'rojo' : alertas.length ? 'amarillo' : f.registros ? 'verde' : 'gris';
    return { id: f.id, nombre: f.nombre, sap: f.sap, nave: f.nave, turno: f.turno, registros: f.registros, nota, conformidad: conf, exactitud: exa, aptos: prom(f.aptos), reclamos: f.reclamos, criticos: f.criticos, reprocesos: f.reprocesos, pallets: f.pallets, tareasPend: f.tareasPend, tareasVenc: f.tareasVenc, tareasHechas: f.tareasHechas, alertas, semaforo };
  }).sort((a, b) => ({ rojo: 0, amarillo: 1, verde: 2, gris: 3 }[a.semaforo] - { rojo: 0, amarillo: 1, verde: 2, gris: 3 }[b.semaforo]) || a.nombre.localeCompare(b.nombre));

  const pareto = Object.entries(items).sort((a, b) => b[1] - a[1]).map(([item, n]) => ({ item, n }));
  const totalHall = pareto.reduce((s, x) => s + x.n, 0);
  let acum = 0;
  for (const p of pareto) { acum += p.n; p.acumulado = totalHall ? r1((acum / totalHall) * 100) : 0; }
  const tareasTot = tars.length, tareasHechas = tars.filter((t) => t.estado === 'completa').length;
  const resumen = {
    registros: regs.length, auditores: auditoresTabla.length, porFormato,
    notaPromedio: prom(auditoresTabla.map((a) => a.nota).filter((x) => x !== null)),
    conformidad: pallets ? r1((palletsAprob / pallets) * 100) : null, pallets, reprocesos,
    vehiculos, vehiculosAptos: vehiculos ? r1((vehAptos / vehiculos) * 100) : null,
    exactitud: lineas ? r1(((lineas - lineasMal) / lineas) * 100) : null, lineas,
    reclamos, criticos, abiertos, tiposReclamo,
    efectividad: palletsRutas ? r1(Math.max(0, (1 - reclamos / palletsRutas) * 100)) : null,
    tareas: tareasTot, tareasHechas, tareasCumplimiento: tareasTot ? r1((tareasHechas / tareasTot) * 100) : null,
    tareasVencidas: auditoresTabla.reduce((s, a) => s + a.tareasVenc, 0),
  };
  return { periodo: { desde, hasta, nave, auditor }, resumen, auditores: auditoresTabla, pareto: pareto.slice(0, 15), diagnostico: diagnosticar(resumen, auditoresTabla, pareto) };
}

// Diagnóstico con reglas (funciona sin IA; Arrego lo redacta mejor cuando hay IA)
export function diagnosticar(r, auditores, pareto) {
  const d = [];
  const add = (nivel, texto, accion) => d.push({ nivel, texto, accion });
  if (!r.registros) { add('medio', 'No hay formatos registrados en el periodo.', 'Asigna tareas a los auditores y compárteles el enlace por WhatsApp.'); return d; }
  if (r.conformidad !== null) {
    if (r.conformidad < METAS.conformidad) add('alto', `Conformidad en muelle de ${r.conformidad}% (meta ${METAS.conformidad}%) en ${r.pallets} pallets revisados.`, 'Reforzar en piso los ítems del Pareto y repetir el chequeo en 1 semana a los auditores en rojo.');
    else add('bien', `Conformidad en muelle de ${r.conformidad}% en ${r.pallets} pallets.`, 'Mantener el muestreo aleatorio de 3 a 5 pallets por auditor.');
  }
  if (r.exactitud !== null) {
    if (r.exactitud < METAS.exactitud) add('alto', `Exactitud de picking por conteo ciego de ${r.exactitud}% (meta ${METAS.exactitud}%).`, 'Revisar con picking las referencias con más diferencias y separar presentaciones parecidas.');
    else add('bien', `Exactitud por conteo ciego de ${r.exactitud}% en ${r.lineas} líneas.`, 'Seguir con conteos ciegos aleatorios.');
  }
  if (r.criticos) add('alto', `${r.criticos} reclamo(s) crítico(s) de tienda (vencidos, aplastados o mal paletizados); ${r.abiertos} reclamo(s) abiertos.`, 'Cerrar cada reclamo con causa raíz (5 porqués) y acción con fecha; revisar FEFO y conformación del pallet.');
  else if (r.reclamos) add('medio', `${r.reclamos} reclamo(s) de tienda, ninguno crítico; ${r.abiertos} abiertos.`, 'Cerrar los abiertos y revisar si se repite la misma tienda o referencia.');
  if (r.vehiculosAptos !== null && r.vehiculosAptos < METAS.aptos) add('alto', `Solo el ${r.vehiculosAptos}% de los vehículos auditados quedó apto.`, 'Revisar con transporte los ítems que fallan (limpieza, hermeticidad, frío) antes de cargar.');
  if (r.reprocesos) add('medio', `${r.reprocesos} chequeo(s) en muelle pidieron reproceso inmediato.`, 'Verificar que el reproceso se hizo antes del cargue y anotar la causa.');
  if (r.tareasVencidas) add('medio', `${r.tareasVencidas} tarea(s) vencida(s) sin completar.`, 'Recordar por WhatsApp a los auditores con tareas vencidas.');
  if (r.tareasCumplimiento !== null && r.tareasCumplimiento < METAS.tareas) add('medio', `Cumplimiento de tareas asignadas: ${r.tareasCumplimiento}%.`, 'Ajustar la carga de formatos por turno o el plazo.');
  const rojos = auditores.filter((a) => a.semaforo === 'rojo');
  if (rojos.length) add('alto', `Auditores que requieren seguimiento: ${rojos.map((a) => `${a.nombre} (${a.alertas.join(', ')})`).join('; ')}.`, 'Retroalimentación en piso, plan de mejora individual con fecha y nueva evaluación.');
  const top = pareto.filter((p) => p.acumulado <= 80).slice(0, 3);
  if (top.length) add('medio', `El ${top[top.length - 1].acumulado}% de los hallazgos se concentra en: ${top.map((p) => `${p.item} (${p.n})`).join('; ')}.`, 'Atacar primero estas causas (Pareto 80/20).');
  if (r.notaPromedio !== null) add(r.notaPromedio >= METAS.nota ? 'bien' : 'medio', `Nota promedio de la evaluación mensual: ${r.notaPromedio} de 5.`, r.notaPromedio >= METAS.nota ? 'Reconocer a los auditores sobresalientes.' : 'Plan de formación del equipo en los KPIs más bajos.');
  return d;
}

// Filas para Excel (hojas: Tablero, Auditores, Pareto, Registros, Hallazgos)
export function hojasExcel(t, registros = [], auditores = []) {
  const porId = new Map(auditores.map((a) => [a.id, a]));
  const r = t.resumen;
  const tablero = [['Indicador', 'Valor'],
    ['Periodo', `${t.periodo.desde || 'inicio'} a ${t.periodo.hasta || 'hoy'}${t.periodo.nave ? ' · ' + t.periodo.nave : ''}`],
    ['Formatos registrados', r.registros], ['Nota promedio (evaluación mensual)', r.notaPromedio ?? ''],
    ['Conformidad en muelle (%)', r.conformidad ?? ''], ['Pallets revisados', r.pallets], ['Reprocesos', r.reprocesos],
    ['Vehículos aptos (%)', r.vehiculosAptos ?? ''], ['Exactitud conteo ciego (%)', r.exactitud ?? ''],
    ['Reclamos de tienda', r.reclamos], ['Reclamos críticos', r.criticos], ['Reclamos abiertos', r.abiertos],
    ['Efectividad de detección estimada (%)', r.efectividad ?? ''], ['Tareas asignadas', r.tareas], ['Cumplimiento de tareas (%)', r.tareasCumplimiento ?? ''],
    [], ['Diagnóstico', 'Acción'], ...t.diagnostico.map((x) => [`[${x.nivel.toUpperCase()}] ${x.texto}`, x.accion])];
  const aud = [['Auditor', 'SAP', 'Nave', 'Turno', 'Formatos', 'Nota mensual', 'Conformidad muelle %', 'Exactitud conteo %', 'Vehículos aptos %', 'Reclamos', 'Críticos', 'Reprocesos', 'Tareas pendientes', 'Tareas vencidas', 'Semáforo', 'Alertas'],
    ...t.auditores.map((a) => [a.nombre, a.sap, a.nave, a.turno, a.registros, a.nota ?? '', a.conformidad ?? '', a.exactitud ?? '', a.aptos ?? '', a.reclamos, a.criticos, a.reprocesos, a.tareasPend, a.tareasVenc, a.semaforo, a.alertas.join('; ')])];
  const par = [['Hallazgo', 'Veces', '% acumulado'], ...t.pareto.map((p) => [p.item, p.n, p.acumulado])];
  const regs = [['Registro', 'Fecha', 'Formato', 'Auditor', 'SAP', 'Resumen', 'Nota', 'Conformidad %', 'Exactitud %', 'PDF'],
    ...registros.map((x) => { const a = porId.get(x.auditor_id) || {}; const m = x.metricas || {}; return [x.id, x.fecha, NOMBRES_FORMATO[x.formato] || x.formato, a.nombre || '', a.sap || '', m.resumen || '', m.nota ?? '', m.conformidad ?? '', m.exactitud ?? '', x.pdf_url || '']; })];
  const hall = [['Registro', 'Fecha', 'Formato', 'Auditor', 'SAP', 'Hallazgo', 'Detalle', 'Crítico'],
    ...registros.flatMap((x) => { const a = porId.get(x.auditor_id) || {}; return ((x.metricas || {}).hallazgos || []).map((h) => [x.id, x.fecha, NOMBRES_FORMATO[x.formato] || x.formato, a.nombre || '', a.sap || '', h.item, h.texto, h.critico ? 'Sí' : 'No']); })];
  return { Tablero: tablero, Auditores: aud, Pareto: par, Registros: regs, Hallazgos: hall };
}

// Hoja imprimible del tablero (para PDF desde la nube o la app)
export function htmlTablero(t, titulo = 'Tablero de auditorías de despacho') {
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r = t.resumen;
  const cifra = (n, v, u = '') => `<td><div class="n">${v === null || v === undefined || v === '' ? '—' : esc(v) + u}</div><div>${esc(n)}</div></td>`;
  const color = { rojo: '#d62828', amarillo: '#e0a100', verde: '#1f9d55', gris: '#999' };
  const barras = t.pareto.slice(0, 8).map((p) => `<tr><td>${esc(p.item)}</td><td><div style="background:#2f6fdd;height:10px;width:${Math.max(4, Math.round((p.n / (t.pareto[0]?.n || 1)) * 220))}px"></div></td><td>${p.n}</td><td>${p.acumulado}%</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>
body{font-family:Arial,sans-serif;font-size:11px;margin:18px;color:#111}h1{font-size:16px;margin:0}h2{font-size:12px;background:#16324f;color:#fff;padding:4px 8px;margin:12px 0 6px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:4px}th{background:#e9eef4}.k td{text-align:center}.n{font-size:17px;font-weight:bold;color:#16324f}
.alto{color:#b42318}.medio{color:#a05a00}.bien{color:#1f7a44}</style></head><body>
<h1>${esc(titulo)}</h1><div>CEDI: ______________________ · Periodo: ${esc(t.periodo.desde || 'inicio')} a ${esc(t.periodo.hasta || 'hoy')}${t.periodo.nave ? ' · ' + esc(t.periodo.nave) : ''}</div>
<h2>Indicadores</h2><table class="k"><tr>${cifra('Formatos', r.registros)}${cifra('Nota mensual promedio', r.notaPromedio)}${cifra('Conformidad muelle', r.conformidad, '%')}${cifra('Exactitud conteo ciego', r.exactitud, '%')}</tr>
<tr>${cifra('Vehículos aptos', r.vehiculosAptos, '%')}${cifra('Reclamos (críticos)', `${r.reclamos} (${r.criticos})`)}${cifra('Reprocesos', r.reprocesos)}${cifra('Cumplimiento de tareas', r.tareasCumplimiento, '%')}</tr></table>
<h2>Diagnóstico</h2><ol>${t.diagnostico.map((x) => `<li class="${x.nivel}"><b>${esc(x.texto)}</b><br>Acción: ${esc(x.accion)}</li>`).join('')}</ol>
<h2>Auditores</h2><table><tr><th></th><th>Auditor</th><th>SAP</th><th>Nave</th><th>Formatos</th><th>Nota</th><th>Conf. %</th><th>Exact. %</th><th>Reclamos</th><th>Tareas pend.</th><th>Alertas</th></tr>
${t.auditores.map((a) => `<tr><td><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${color[a.semaforo]}"></span></td><td>${esc(a.nombre)}</td><td>${esc(a.sap)}</td><td>${esc(a.nave)}</td><td>${a.registros}</td><td>${a.nota ?? ''}</td><td>${a.conformidad ?? ''}</td><td>${a.exactitud ?? ''}</td><td>${a.reclamos}${a.criticos ? ` (${a.criticos} crít.)` : ''}</td><td>${a.tareasPend}${a.tareasVenc ? ` (${a.tareasVenc} venc.)` : ''}</td><td>${esc(a.alertas.join('; '))}</td></tr>`).join('')}</table>
<h2>Pareto de hallazgos</h2><table><tr><th>Hallazgo</th><th></th><th>Veces</th><th>% acum.</th></tr>${barras || '<tr><td colspan="4">Sin hallazgos</td></tr>'}</table>
</body></html>`;
}
