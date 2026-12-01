// =====================================================================================
//  INFORMES PROFESIONALES (pestaña «Informes» del administrador)
//    semanal (semana ISO) · por auditor (auditor y periodo) · histórico anual (por mes y contra el año anterior)
//  Cada informe: portada, resumen ejecutivo (Arrego con IA si hay llaves; si no, por reglas), indicadores
//  con meta y semáforo, comparación con el periodo anterior, gráficos (SVG en el HTML/PDF; nativos en
//  Sheets), Pareto, hallazgos críticos, reclamos, tareas, plan de acción y conclusiones.
//  Salidas: PDF en Drive › Informes, Google Docs (tablas reales), Google Sheets (gráficos nativos),
//  Excel (lo arma la app con SheetJS desde «hojas») y Gmail. Historial en la tabla «informes».
//  Nada se borra: cada salida es un archivo nuevo y el historial solo agrega o actualiza su fila.
// =====================================================================================

TABLAS.informes = ['id', 'tipo', 'titulo', 'desde', 'hasta', 'auditor_id', 'parametros', 'resumen', 'modelo', 'pdf_url', 'doc_url', 'hoja_url', 'enviado_a', 'creado', 'por', 'actualizado'];

var COLOR_SERIE = ['#257de0', '#f47230', '#00b894', '#6a4ce2'];
var COLOR_SEMAFORO = { verde: '#1f9d55', amarillo: '#e0a100', rojo: '#d62828', gris: '#9aa3ad' };
var TEXTO_SEMAFORO = { verde: 'En meta', amarillo: 'Cerca de la meta', rojo: 'Fuera de meta', gris: 'Sin meta / sin dato' };
var MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
var MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// ---------------------------------------------------------------- IA (la usan Informes, Reuniones y Cruce)
// Devuelve { texto, modelo } o null si no hay llaves, cupo o respuesta (entonces se usan las reglas).
function iaRedactar(q, tarea, datos, max) {
  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  if (!gk && !qk) return null;
  try { limitarAgente(q); } catch (x) { return null; }
  var contexto = 'TAREA: ' + tarea + '\n\nDATOS DE LA NUBE (reales):\n' + String(datos || '').slice(0, 12000);
  if (gk) { try { return { texto: llamarGemini(gk, pr.getProperty('GEMINI_MODELO'), contexto, [], tarea.slice(0, 300), max || 900), modelo: 'Gemini' }; } catch (x) { /* sigue con Groq */ } }
  if (qk) { try { return { texto: llamarGroq(qk, pr.getProperty('GROQ_MODELO'), contexto, [], tarea.slice(0, 300), max || 900), modelo: 'Groq' }; } catch (x) { /* reglas */ } }
  return null;
}

// ---------------------------------------------------------------- semanas ISO y meses
function dosDig(n) { return (n < 10 ? '0' : '') + n; }
function semanaISO(t) {
  var m = String(t || '').match(/^(\d{4})-W(\d{1,2})$/);
  if (!m) throw err('Elige la semana (AAAA-Wnn)', 400);
  var anio = Number(m[1]), n = Number(m[2]);
  if (n < 1 || n > 53) throw err('Semana inválida', 400);
  var ene4 = anio + '-01-04', lunes1 = sumarDias(ene4, -((diaSemana(ene4) + 6) % 7));
  var desde = sumarDias(lunes1, (n - 1) * 7);
  return { anio: anio, n: n, desde: desde, hasta: sumarDias(desde, 6), etiqueta: anio + '-W' + dosDig(n) };
}
function semanaDe(f) {
  var jueves = sumarDias(f, 3 - ((diaSemana(f) + 6) % 7)), anio = Number(jueves.slice(0, 4));
  return anio + '-W' + dosDig(Math.floor(diasEntre(anio + '-01-01', jueves) / 7) + 1);
}
function ultimoDiaMes(anio, mes) { var sig = mes === 12 ? (anio + 1) + '-01-01' : anio + '-' + dosDig(mes + 1) + '-01'; return sumarDias(sig, -1); }

// ---------------------------------------------------------------- parámetros del informe
function informeParametros(b) {
  var tipo = ['semanal', 'auditor', 'anual'].indexOf(b.tipo) >= 0 ? b.tipo : 'semanal', hoy = hoyCol(), p = { tipo: tipo };
  if (tipo === 'semanal') {
    var s = semanaISO(b.semana || semanaDe(hoy));
    p.semana = s.etiqueta; p.desde = s.desde; p.hasta = s.hasta; p.antes = { desde: sumarDias(s.desde, -7), hasta: sumarDias(s.hasta, -7) };
    p.etiqueta = 'Semana ' + s.n + ' de ' + s.anio + ' (' + s.desde + ' a ' + s.hasta + ')';
    p.titulo = 'Informe semanal de auditorías de despacho · Semana ' + s.n + ' de ' + s.anio;
  } else if (tipo === 'auditor') {
    var a = auditorPorId(String(b.auditor_id || ''));
    if (!a) throw err('Elige el auditor', 400);
    p.auditor = publico(a); p.auditor_id = a.id;
    p.hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(b.hasta || '')) ? b.hasta : hoy;
    p.desde = /^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || '')) ? b.desde : sumarDias(p.hasta, -29);
    if (p.desde > p.hasta) throw err('La fecha «desde» es mayor que «hasta»', 400);
    var largo = diasEntre(p.desde, p.hasta) + 1;
    p.antes = { desde: sumarDias(p.desde, -largo), hasta: sumarDias(p.desde, -1) };
    p.etiqueta = p.desde + ' a ' + p.hasta;
    p.titulo = 'Informe de desempeño del auditor · ' + a.nombre + ' (SAP ' + a.sap + ')';
  } else {
    var anio = Number(b.anio) || Number(hoy.slice(0, 4));
    if (anio < 2000 || anio > 2100) throw err('Año inválido', 400);
    p.anio = anio; p.desde = anio + '-01-01'; p.hasta = anio + '-12-31';
    var corte = String(anio) === hoy.slice(0, 4) ? hoy : p.hasta; // año en curso: se compara contra el mismo corte del año anterior
    p.corte = corte;
    p.antes = { desde: (anio - 1) + '-01-01', hasta: (anio - 1) + corte.slice(4) };
    if (p.antes.hasta === (anio - 1) + '-02-29' && !esBisiesto(anio - 1)) p.antes.hasta = (anio - 1) + '-02-28';
    p.etiqueta = 'Año ' + anio + (corte !== p.hasta ? ' (enero 1 a ' + corte + ')' : '');
    p.titulo = 'Informe histórico anual de auditorías de despacho · ' + anio;
  }
  return p;
}
function esBisiesto(a) { return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; }

// ---------------------------------------------------------------- indicadores con meta y semáforo
var IND_INFORME = [
  // id, nombre, unidad, meta, sentido (1 = más es mejor; -1 = menos es mejor), decimales
  ['conformidad', 'Conformidad en muelle', '%', function () { return METAS.conformidad; }, 1],
  ['exactitud', 'Exactitud por conteo ciego', '%', function () { return METAS.exactitud; }, 1],
  ['vehiculosAptos', 'Vehículos aptos', '%', function () { return METAS.aptos; }, 1],
  ['notaPromedio', 'Nota mensual promedio', ' / 5', function () { return METAS.nota; }, 1],
  ['tareasCumplimiento', 'Cumplimiento de tareas', '%', function () { return METAS.tareas; }, 1],
  ['criticos', 'Reclamos críticos de tienda', '', function () { return 0; }, -1],
  ['reclamos', 'Reclamos de tienda (formato 5)', '', function () { return null; }, -1],
  ['reprocesos', 'Reprocesos en muelle', '', function () { return null; }, -1],
  ['registros', 'Formatos registrados', '', function () { return null; }, 1],
];
function semaforoInd(v, meta, sentido, unidad) {
  if (v === null || v === undefined || v === '' || meta === null || meta === undefined) return 'gris';
  if (sentido > 0) { if (v >= meta) return 'verde'; return v >= meta - (unidad === '%' ? 5 : 0.5) ? 'amarillo' : 'rojo'; }
  if (v <= meta) return 'verde';
  return v <= meta + 1 ? 'amarillo' : 'rojo';
}
function indicadoresDe(rAhora, rAntes) {
  return IND_INFORME.map(function (x) {
    var v = rAhora[x[0]], a = rAntes ? rAntes[x[0]] : null, meta = x[3]();
    v = v === undefined ? null : v; a = a === undefined ? null : a;
    var delta = v !== null && a !== null ? Math.round((v - a) * 10) / 10 : null;
    return { id: x[0], nombre: x[1], unidad: x[2], meta: meta, sentido: x[4], valor: v, anterior: a, delta: delta,
      estado: delta === null ? 'sin dato' : delta === 0 ? 'igual' : (delta * x[4] > 0 ? 'mejora' : 'empeora'), semaforo: semaforoInd(v, meta, x[4], x[2]) };
  });
}
function valorTxt(v, u) { return v === null || v === undefined || v === '' ? '—' : String(Math.round(Number(v) * 10) / 10).replace('.', ',') + (u || ''); }

// ---------------------------------------------------------------- construir el informe (datos)
function informeConstruir(q, b) {
  var p = informeParametros(b), d = datosTablero(), aid = p.auditor_id || '';
  var nombres = {}; d.auditores.forEach(function (a) { nombres[a.id] = a.nombre; });
  var t = armarTablero(d, { desde: p.desde, hasta: p.tipo === 'anual' ? p.corte : p.hasta, auditor: aid });
  var tA = armarTablero({ registros: d.registros, auditores: d.auditores, tareas: [] }, { desde: p.antes.desde, hasta: p.antes.hasta, auditor: aid });
  var enRango = function (f) { f = String(f || '').slice(0, 10); return f >= p.desde && f <= p.hasta; };
  var regs = d.registros.filter(function (r) { return enRango(r.fecha) && (!aid || r.auditor_id === aid); });
  var inf = { id: '', tipo: p.tipo, titulo: p.titulo, periodo: { desde: p.desde, hasta: p.hasta, etiqueta: p.etiqueta, semana: p.semana || '', anio: p.anio || '' }, anterior: p.antes,
    auditor: p.auditor || null, generado: hoyCol(), elaborado_por: texto(b.elaborado_por, 80) || 'Administrador de auditorías de despacho', cedi: texto(b.cedi, 80) || '______________________',
    indicadores: indicadoresDe(t.resumen, tA.resumen), resumen: t.resumen, diagnostico: t.diagnostico, series: [], tablas: [] };

  // Comparación con el periodo anterior
  inf.tablas.push({ id: 'comparacion', titulo: 'Comparación con el periodo anterior (' + p.antes.desde + ' a ' + p.antes.hasta + ')', columnas: ['Indicador', 'Anterior', 'Actual', 'Cambio', 'Lectura'],
    filas: inf.indicadores.map(function (x) { return [x.nombre, valorTxt(x.anterior, x.unidad), valorTxt(x.valor, x.unidad), x.delta === null ? '—' : (x.delta > 0 ? '+' : '') + valorTxt(x.delta), x.estado]; }) });

  // Auditores (o registros del auditor)
  if (p.tipo !== 'auditor') {
    inf.tablas.push({ id: 'auditores', titulo: 'Desempeño por auditor', columnas: ['Auditor', 'SAP', 'Nave', 'Formatos', 'Nota', 'Conformidad %', 'Exactitud %', 'Vehículos aptos %', 'Reclamos (críticos)', 'Tareas pend. (venc.)', 'Semáforo', 'Alertas'],
      filas: t.auditores.map(function (a) { return [a.nombre, a.sap, a.nave, a.registros, valorTxt(a.nota), valorTxt(a.conformidad), valorTxt(a.exactitud), valorTxt(a.aptos), a.reclamos + ' (' + a.criticos + ')', a.tareasPend + ' (' + a.tareasVenc + ')', a.semaforo, a.alertas.join('; ')]; }) });
    var conAud = t.auditores.filter(function (a) { return a.registros; }).slice(0, 14);
    if (conAud.length) inf.series.push({ id: 'conf_auditor', tipo: 'barras', titulo: 'Conformidad en muelle por auditor (%)', unidad: '%', meta: METAS.conformidad, etiquetas: conAud.map(function (a) { return a.nombre.split(' ').slice(0, 2).join(' '); }),
      series: [{ nombre: 'Conformidad %', valores: conAud.map(function (a) { return a.conformidad; }) }] });
    if (conAud.length) inf.series.push({ id: 'formatos_auditor', tipo: 'barras', titulo: 'Formatos registrados por auditor', unidad: '', etiquetas: conAud.map(function (a) { return a.nombre.split(' ').slice(0, 2).join(' '); }),
      series: [{ nombre: 'Formatos', valores: conAud.map(function (a) { return a.registros; }) }] });
  } else {
    inf.tablas.push({ id: 'registros', titulo: 'Formatos del auditor en el periodo', columnas: ['Fecha', 'Formato', 'Resumen', 'Hallazgos', 'PDF'],
      filas: regs.slice(0, 120).map(function (r) { return [r.fecha, NOMBRES_FORMATO[r.formato] || r.formato, r.resumen, ((r.metricas || {}).hallazgos || []).length, r.pdf_url || '']; }) });
  }

  // Series de tiempo
  if (p.tipo === 'semanal') {
    var dias = [], cuenta = [], hall = [];
    for (var i = 0; i < 7; i++) { var f = sumarDias(p.desde, i); dias.push(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][i] + ' ' + f.slice(8)); var del = regs.filter(function (r) { return r.fecha === f; }); cuenta.push(del.length); hall.push(del.reduce(function (s, r) { return s + ((r.metricas || {}).hallazgos || []).length; }, 0)); }
    inf.series.push({ id: 'dias', tipo: 'barras', titulo: 'Formatos y hallazgos por día', unidad: '', etiquetas: dias, series: [{ nombre: 'Formatos', valores: cuenta }, { nombre: 'Hallazgos', valores: hall }] });
  } else if (p.tipo === 'auditor') {
    var semanas = [], sDesde = sumarDias(p.desde, -((diaSemana(p.desde) + 6) % 7));
    for (var s = sDesde; s <= p.hasta && semanas.length < 16; s = sumarDias(s, 7)) semanas.push(s);
    var porSem = semanas.map(function (s0) { var s1 = sumarDias(s0, 6), tt = armarTablero({ registros: regs, auditores: d.auditores, tareas: [] }, { desde: s0, hasta: s1, auditor: aid }); return { etiqueta: s0.slice(5), formatos: tt.resumen.registros, conformidad: tt.resumen.conformidad }; });
    inf.series.push({ id: 'semanas', tipo: 'barras', titulo: 'Formatos por semana', unidad: '', etiquetas: porSem.map(function (x) { return x.etiqueta; }), series: [{ nombre: 'Formatos', valores: porSem.map(function (x) { return x.formatos; }) }] });
    if (porSem.some(function (x) { return x.conformidad !== null; })) inf.series.push({ id: 'conf_semanas', tipo: 'linea', titulo: 'Conformidad en muelle por semana (%)', unidad: '%', meta: METAS.conformidad, etiquetas: porSem.map(function (x) { return x.etiqueta; }), series: [{ nombre: 'Conformidad %', valores: porSem.map(function (x) { return x.conformidad; }) }] });
  } else {
    var meses = [], antes = [];
    var corteMes = Number(p.corte.slice(5, 7));
    for (var m = 1; m <= 12; m++) {
      var r0 = m <= corteMes ? armarTablero({ registros: d.registros, auditores: d.auditores, tareas: d.tareas }, { desde: p.anio + '-' + dosDig(m) + '-01', hasta: m === corteMes ? p.corte : ultimoDiaMes(p.anio, m) }).resumen : null;
      var r1 = armarTablero({ registros: d.registros, auditores: d.auditores, tareas: [] }, { desde: (p.anio - 1) + '-' + dosDig(m) + '-01', hasta: ultimoDiaMes(p.anio - 1, m) }).resumen;
      meses.push(r0); antes.push(r1);
    }
    var col = function (l, k) { return l.map(function (r) { return r ? r[k] : null; }); };
    inf.mensual = MESES.map(function (n, k) { var r = meses[k], a = antes[k]; return { mes: n, actual: r, anterior: a }; });
    inf.tablas.push({ id: 'mensual', titulo: 'Resultados por mes (' + p.anio + ' frente a ' + (p.anio - 1) + ')', columnas: ['Mes', 'Formatos', 'Formatos año ant.', 'Conformidad %', 'Conformidad año ant. %', 'Exactitud %', 'Vehículos aptos %', 'Nota', 'Reclamos', 'Reclamos año ant.', 'Críticos'],
      filas: MESES.map(function (n, k) { var r = meses[k] || {}, a = antes[k] || {}; return [n, r.registros === undefined ? '—' : r.registros, a.registros || 0, valorTxt(r.conformidad), valorTxt(a.conformidad), valorTxt(r.exactitud), valorTxt(r.vehiculosAptos), valorTxt(r.notaPromedio), r.reclamos === undefined ? '—' : r.reclamos, a.reclamos || 0, r.criticos === undefined ? '—' : r.criticos]; }) });
    inf.series.push({ id: 'conf_mes', tipo: 'linea', titulo: 'Conformidad en muelle por mes (%)', unidad: '%', meta: METAS.conformidad, etiquetas: MESES, series: [{ nombre: String(p.anio), valores: col(meses, 'conformidad') }, { nombre: String(p.anio - 1), valores: col(antes, 'conformidad') }] });
    inf.series.push({ id: 'formatos_mes', tipo: 'barras', titulo: 'Formatos registrados por mes', unidad: '', etiquetas: MESES, series: [{ nombre: String(p.anio), valores: col(meses, 'registros') }, { nombre: String(p.anio - 1), valores: col(antes, 'registros') }] });
    inf.series.push({ id: 'reclamos_mes', tipo: 'barras', titulo: 'Reclamos de tienda por mes', unidad: '', etiquetas: MESES, series: [{ nombre: String(p.anio), valores: col(meses, 'reclamos') }, { nombre: String(p.anio - 1), valores: col(antes, 'reclamos') }] });
    // Tendencias: mejor y peor mes y dirección de la conformidad
    var conf = meses.map(function (r, k) { return r && r.conformidad !== null ? { k: k, v: r.conformidad } : null; }).filter(Boolean);
    inf.tendencias = [];
    if (conf.length) {
      var mejor = conf.slice().sort(function (x, y) { return y.v - x.v; })[0], peor = conf.slice().sort(function (x, y) { return x.v - y.v; })[0];
      inf.tendencias.push('Mejor mes en conformidad: ' + MESES_LARGO[mejor.k] + ' (' + valorTxt(mejor.v, '%') + '); peor mes: ' + MESES_LARGO[peor.k] + ' (' + valorTxt(peor.v, '%') + ').');
      if (conf.length >= 3) { var pend = pendiente(conf.map(function (x) { return [x.k, x.v]; })); inf.tendencias.push('Tendencia de la conformidad: ' + (Math.abs(pend) < 0.3 ? 'estable' : pend > 0 ? 'al alza' : 'a la baja') + ' (' + (pend > 0 ? '+' : '') + valorTxt(pend) + ' puntos por mes).'); }
    }
    var regAnt = antes.reduce(function (s, r) { return s + (r.registros || 0); }, 0);
    inf.tendencias = (inf.tendencias || []).concat(['Formatos del año: ' + t.resumen.registros + ' frente a ' + regAnt + ' del año anterior en el mismo corte.']);
  }

  // Pareto
  inf.pareto = t.pareto.slice(0, 12);
  if (inf.pareto.length) inf.series.push({ id: 'pareto', tipo: 'pareto', titulo: 'Pareto de hallazgos', etiquetas: inf.pareto.map(function (x) { return x.item; }), series: [{ nombre: 'Veces', valores: inf.pareto.map(function (x) { return x.n; }) }], acumulado: inf.pareto.map(function (x) { return x.acumulado; }) });

  // Hallazgos críticos
  inf.criticos = [];
  regs.forEach(function (r) { ((r.metricas || {}).hallazgos || []).forEach(function (h) { if (h.critico) inf.criticos.push({ fecha: r.fecha, auditor: nombres[r.auditor_id] || '', formato: NOMBRES_FORMATO[r.formato] || r.formato, item: h.item, texto: h.texto, pdf_url: r.pdf_url || '' }); }); });
  inf.criticos = inf.criticos.slice(0, 60);
  inf.tablas.push({ id: 'criticos', titulo: 'Hallazgos críticos', columnas: ['Fecha', 'Auditor', 'Formato', 'Ítem', 'Detalle', 'PDF'], filas: inf.criticos.map(function (h) { return [h.fecha, h.auditor, h.formato, h.item, h.texto, h.pdf_url]; }) });

  // Reclamos: formato 5 y reclamaciones cargadas en «Cruce»
  var f5 = regs.filter(function (r) { return r.formato === 'f5'; });
  var recl = reclamacionesLista({ desde: p.desde, hasta: p.hasta }).filter(function (x) { return !aid || true; });
  var cruce = recl.length ? cruzar(d, recl, { ventana: 3 }) : null;
  if (aid && cruce) { cruce.filas = cruce.filas.filter(function (f) { return f.auditor_id === aid; }); }
  inf.reclamos = { formato5: f5.length, criticos: t.resumen.criticos, abiertos: t.resumen.abiertos, tipos: t.resumen.tiposReclamo, reclamaciones: aid && cruce ? cruce.filas.length : recl.length, cruce: cruce ? cruce.resumen : null };
  inf.tablas.push({ id: 'reclamos', titulo: 'Reclamos de tienda registrados (formato 5)', columnas: ['Fecha', 'Auditor', 'Resumen', 'Crítico', 'PDF'],
    filas: f5.slice(0, 60).map(function (r) { return [r.fecha, nombres[r.auditor_id] || '', r.resumen, (r.metricas || {}).critico ? 'Sí' : 'No', r.pdf_url || '']; }) });
  if (cruce && cruce.filas.length) inf.tablas.push({ id: 'cruce', titulo: 'Reclamaciones de tiendas frente a las auditorías', columnas: ['Fecha', 'Tienda', 'Ruta', 'SAP', 'Tipo', 'Resultado del cruce', 'Auditor', 'PDF'],
    filas: cruce.filas.slice(0, 80).map(function (f) { return [f.fecha, f.tienda, f.ruta, f.sap, f.tipo, f.clase_txt, f.auditor || '', f.pdf_url || '']; }) });

  // Tareas
  var tars = d.tareas.filter(function (x) { var c = String(x.creado || '').slice(0, 10), v = String(x.vence || ''); return (!aid || x.auditor_id === aid) && ((c >= p.desde && c <= p.hasta) || (v >= p.desde && v <= p.hasta)); });
  inf.tareas = { total: tars.length, completas: tars.filter(function (x) { return x.estado === 'completa'; }).length, vencidas: tars.filter(function (x) { return x.vence && x.vence < hoyCol() && ['completa', 'cerrada'].indexOf(x.estado) < 0; }).length };
  inf.tareas.cumplimiento = inf.tareas.total ? Math.round((inf.tareas.completas / inf.tareas.total) * 1000) / 10 : null;
  inf.tablas.push({ id: 'tareas', titulo: 'Tareas asignadas', columnas: ['Tarea', 'Auditor', 'Formatos', 'Plazo', 'Estado'],
    filas: tars.slice(0, 80).map(function (x) { return [x.titulo, nombres[x.auditor_id] || '', (x.formatos || []).map(function (f) { return NOMBRES_FORMATO[f] || f; }).join(', '), x.vence || '', x.estado]; }) });

  // Acciones y conclusiones (reglas)
  inf.acciones = filasPlanAccion(t);
  inf.tablas.push({ id: 'acciones', titulo: 'Plan de acción', columnas: ['Qué', 'Por qué (dato)', 'Quién', 'Cuándo', 'Cómo se mide'], filas: inf.acciones.map(function (f) { return [f.que, f.porque, f.quien, f.cuando, f.medida]; }) });
  inf.conclusiones = conclusionesInforme(inf);
  var reglas = resumenEjecutivoReglas(inf);
  var resumen = String(b.resumen || '').trim();
  if (resumen.length >= 20) { inf.resumen_ejecutivo = resumen.slice(0, 6000); inf.resumen_modelo = texto(b.resumen_modelo, 40) || 'editado'; }
  else if (b.ia) {
    var ia = iaRedactar(q, 'Redacta el RESUMEN EJECUTIVO de este ' + (p.tipo === 'semanal' ? 'informe semanal' : p.tipo === 'auditor' ? 'informe de desempeño del auditor' : 'informe histórico anual') + ' de auditorías de despacho: máximo 10 líneas en 2 o 3 párrafos, con las cifras clave contra la meta, lo que mejoró o empeoró frente al periodo anterior, el problema principal y la decisión que se pide. Sin títulos ni viñetas. No inventes cifras.', informeDatosTexto(inf), 700);
    inf.resumen_ejecutivo = ia ? ia.texto : reglas; inf.resumen_modelo = ia ? ia.modelo : 'reglas (la IA no respondió o no hay llaves)';
  } else { inf.resumen_ejecutivo = reglas; inf.resumen_modelo = 'reglas'; }
  return inf;
}

function pendiente(puntos) { // mínimos cuadrados
  var n = puntos.length, sx = 0, sy = 0, sxy = 0, sxx = 0;
  puntos.forEach(function (p) { sx += p[0]; sy += p[1]; sxy += p[0] * p[1]; sxx += p[0] * p[0]; });
  var den = n * sxx - sx * sx; return den ? Math.round(((n * sxy - sx * sy) / den) * 10) / 10 : 0;
}

function resumenEjecutivoReglas(inf) {
  var r = inf.resumen, l = [], ind = inf.indicadores;
  var conMeta = ind.filter(function (x) { return x.meta !== null && x.valor !== null; }), enMeta = conMeta.filter(function (x) { return x.semaforo === 'verde'; });
  var antes = ind.filter(function (x) { return x.id === 'registros'; })[0];
  l.push((inf.tipo === 'auditor' ? inf.auditor.nombre + ' registró ' : 'En el periodo ' + inf.periodo.etiqueta + ' se registraron ') + r.registros + ' formatos' + (inf.tipo === 'auditor' ? ' en el periodo ' + inf.periodo.etiqueta : ' de ' + r.auditores + ' auditores') + (antes && antes.anterior !== null ? ' (periodo anterior: ' + antes.anterior + ').' : '.'));
  if (conMeta.length) {
    var rojos = conMeta.filter(function (x) { return x.semaforo === 'rojo'; });
    l.push(enMeta.length + ' de ' + conMeta.length + ' indicadores con meta están en meta.' + (rojos.length ? ' Fuera de meta: ' + rojos.map(function (x) { return x.nombre.toLowerCase() + ' ' + valorTxt(x.valor, x.unidad) + ' (meta ' + valorTxt(x.meta, x.unidad) + ')'; }).join('; ') + '.' : ''));
  } else l.push('No hay datos suficientes para medir los indicadores contra la meta.');
  var mej = ind.filter(function (x) { return x.estado === 'mejora' && x.id !== 'registros'; }), emp = ind.filter(function (x) { return x.estado === 'empeora' && x.id !== 'registros'; });
  if (mej.length || emp.length) l.push('Frente al periodo anterior ' + (mej.length ? 'mejoraron ' + mej.map(function (x) { return x.nombre.toLowerCase(); }).join(', ') : 'no mejoró ningún indicador') + (emp.length ? ' y empeoraron ' + emp.map(function (x) { return x.nombre.toLowerCase() + ' (' + valorTxt(x.anterior, x.unidad) + ' → ' + valorTxt(x.valor, x.unidad) + ')'; }).join(', ') : '') + '.');
  if (inf.pareto.length) l.push('El hallazgo que más se repite es «' + inf.pareto[0].item + '» (' + inf.pareto[0].n + ' veces, ' + valorTxt(inf.pareto[0].acumulado, '%') + ' del total).');
  if (r.reclamos || inf.reclamos.reclamaciones) l.push('Reclamos de tienda: ' + r.reclamos + ' registrados en el formato 5 (' + r.criticos + ' críticos)' + (inf.reclamos.cruce ? '; de ' + inf.reclamos.cruce.total + ' reclamaciones cargadas, ' + valorTxt(inf.reclamos.cruce.tasa_auditados, '%') + ' tenían auditoría y ' + inf.reclamos.cruce.no_detectados + ' no fueron detectadas por la auditoría.' : '.'));
  var alto = inf.diagnostico.filter(function (x) { return x.nivel === 'alto'; })[0];
  l.push(alto ? 'Decisión que se pide: ' + alto.accion : 'Decisión que se pide: mantener el plan de seguimiento y el muestreo actual.');
  return l.join(' ');
}

function conclusionesInforme(inf) {
  var c = [], ind = inf.indicadores;
  var rojos = ind.filter(function (x) { return x.semaforo === 'rojo'; }), verdes = ind.filter(function (x) { return x.semaforo === 'verde'; });
  if (verdes.length) c.push('Se cumple la meta en: ' + verdes.map(function (x) { return x.nombre.toLowerCase(); }).join(', ') + '.');
  if (rojos.length) c.push('Prioridad: llevar a meta ' + rojos.map(function (x) { return x.nombre.toLowerCase(); }).join(', ') + ' con las acciones del plan.');
  var emp = ind.filter(function (x) { return x.estado === 'empeora' && x.id !== 'registros'; });
  if (emp.length) c.push('Vigilar lo que empeoró frente al periodo anterior: ' + emp.map(function (x) { return x.nombre.toLowerCase(); }).join(', ') + '.');
  var vital = inf.pareto.filter(function (p) { return p.acumulado <= 80; });
  if (vital.length) c.push('Atacar primero ' + vital.length + ' causa(s) que suman el ' + valorTxt(vital[vital.length - 1].acumulado, '%') + ' de los hallazgos (Pareto 80/20).');
  if (inf.criticos.length) c.push(inf.criticos.length + ' hallazgo(s) crítico(s): cada uno debe cerrarse con causa raíz y verificación en piso.');
  if (inf.reclamos.cruce && inf.reclamos.cruce.no_detectados) c.push(inf.reclamos.cruce.no_detectados + ' reclamo(s) de tienda pasaron la auditoría como conformes: revisar el muestreo y la calibración de los auditores.');
  (inf.tendencias || []).forEach(function (x) { c.push(x); });
  if (!c.length) c.push('Sin datos suficientes en el periodo: asignar formatos y repetir el informe.');
  return c;
}

function informeDatosTexto(inf) {
  var l = [inf.titulo, 'Periodo: ' + inf.periodo.etiqueta + ' · periodo anterior ' + inf.anterior.desde + ' a ' + inf.anterior.hasta];
  if (inf.auditor) l.push('Auditor: ' + inf.auditor.nombre + ' (SAP ' + inf.auditor.sap + ')');
  inf.indicadores.forEach(function (x) { l.push('- ' + x.nombre + ': ' + valorTxt(x.valor, x.unidad) + (x.meta !== null ? ' (meta ' + valorTxt(x.meta, x.unidad) + ', ' + TEXTO_SEMAFORO[x.semaforo] + ')' : '') + ' · anterior ' + valorTxt(x.anterior, x.unidad) + ' (' + x.estado + ')'); });
  if (inf.pareto.length) l.push('Pareto: ' + inf.pareto.slice(0, 6).map(function (p) { return p.item + ' ' + p.n + ' (' + p.acumulado + '% acum.)'; }).join('; '));
  l.push('Hallazgos críticos: ' + inf.criticos.length + (inf.criticos.length ? ' · ' + inf.criticos.slice(0, 5).map(function (h) { return h.item + ': ' + h.texto; }).join('; ') : ''));
  l.push('Reclamos: formato 5 ' + inf.reclamos.formato5 + ', críticos ' + inf.reclamos.criticos + ', abiertos ' + inf.reclamos.abiertos + (inf.reclamos.cruce ? ' · cruce: ' + JSON.stringify(inf.reclamos.cruce) : ''));
  l.push('Tareas: ' + inf.tareas.total + ' (completas ' + inf.tareas.completas + ', vencidas ' + inf.tareas.vencidas + ')');
  (inf.tendencias || []).forEach(function (x) { l.push('Tendencia: ' + x); });
  l.push('Diagnóstico por reglas: ' + inf.diagnostico.map(function (x) { return '[' + x.nivel + '] ' + x.texto + ' → ' + x.accion; }).join(' | '));
  return l.join('\n');
}

// ---------------------------------------------------------------- gráficos SVG (se ven en la app y en el PDF)
function svgEsc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function corto(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
function numTxt(v) { return v === null || v === undefined ? '—' : String(Math.round(v * 10) / 10).replace('.', ','); }
function escalaMax(vals, meta, unidad) {
  var m = Math.max.apply(null, vals.filter(function (v) { return v !== null && v !== undefined; }).concat([meta || 0, 1]));
  if (unidad === '%' && m <= 100) return 100;
  if (unidad !== '%' && m <= 20) return Math.max(4, Math.ceil(m / 4) * 4); // conteos: pasos enteros en el eje
  var paso = Math.pow(10, Math.floor(Math.log(m) / Math.LN10)), k = m / paso;
  return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 5 ? 5 : 10) * paso;
}
function svgMarco(g, ancho, alto, titulo) {
  return '<svg xmlns="http://www.w3.org/2000/svg" class="grafico" width="' + ancho + '" height="' + alto + '" viewBox="0 0 ' + ancho + ' ' + alto + '" role="img" aria-label="' + svgEsc(titulo) + '" font-family="Arial, sans-serif">' +
    '<rect width="' + ancho + '" height="' + alto + '" fill="#ffffff"/><text x="0" y="14" font-size="13" font-weight="bold" fill="#16324f">' + svgEsc(titulo) + '</text>' + g + '</svg>';
}
function svgEjes(x0, y0, w, h, max, unidad) {
  var g = '';
  for (var i = 0; i <= 4; i++) { var y = y0 - (h * i) / 4; g += '<line x1="' + x0 + '" x2="' + (x0 + w) + '" y1="' + y + '" y2="' + y + '" stroke="' + (i ? '#e6e9ee' : '#9aa3ad') + '" stroke-width="1"/><text x="' + (x0 - 6) + '" y="' + (y + 3) + '" font-size="10" fill="#666" text-anchor="end">' + numTxt((max * i) / 4) + (unidad === '%' ? '%' : '') + '</text>'; }
  return g;
}
function svgLeyenda(series, x, y) {
  if (series.length < 2) return '';
  var g = '', cx = x;
  series.forEach(function (s, i) { g += '<rect x="' + cx + '" y="' + (y - 9) + '" width="10" height="10" rx="2" fill="' + (s.color || COLOR_SERIE[i]) + '"/><text x="' + (cx + 14) + '" y="' + y + '" font-size="11" fill="#333">' + svgEsc(s.nombre) + '</text>'; cx += 24 + String(s.nombre).length * 6.5; });
  return g;
}
function svgMeta(x0, w, y0, h, max, meta, unidad) {
  if (meta === null || meta === undefined) return '';
  var y = y0 - (h * meta) / max;
  return '<line x1="' + x0 + '" x2="' + (x0 + w) + '" y1="' + y + '" y2="' + y + '" stroke="#333" stroke-width="1.2" stroke-dasharray="5 4"/><text x="' + (x0 + w) + '" y="' + (y - 4) + '" font-size="10" fill="#333" text-anchor="end">Meta ' + numTxt(meta) + (unidad === '%' ? '%' : '') + '</text>';
}
function barraRedonda(x, y, w, h0) { // barra con la punta redondeada y la base recta sobre el eje
  var r = Math.min(4, w / 2, (h0 - y) / 2 || 0);
  if (h0 - y < 1) return '';
  return 'M' + x + ',' + h0 + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + h0 + 'Z';
}
function svgBarras(o) {
  var ancho = 680, alto = 250, x0 = 46, y0 = alto - 52, top = 40, w = ancho - x0 - 14, h = y0 - top, n = o.etiquetas.length, k = o.series.length;
  var todos = []; o.series.forEach(function (s) { todos = todos.concat(s.valores); });
  var max = escalaMax(todos, o.meta, o.unidad), g = svgEjes(x0, y0, w, h, max, o.unidad) + svgLeyenda(o.series, x0, 32);
  var grupo = w / Math.max(1, n), bw = Math.max(4, Math.min(30, (grupo * 0.72 - (k - 1) * 2) / k)), rotar = n > 8;
  var etiquetarValores = n * k <= 18;
  o.etiquetas.forEach(function (et, i) {
    var gx = x0 + grupo * i + (grupo - (bw * k + (k - 1) * 2)) / 2;
    o.series.forEach(function (s, j) {
      var v = s.valores[i]; if (v === null || v === undefined) return;
      var y = y0 - (h * v) / max, x = gx + j * (bw + 2);
      g += '<path d="' + barraRedonda(x, y, bw, y0) + '" fill="' + (s.color || COLOR_SERIE[j]) + '"><title>' + svgEsc(et + ' · ' + s.nombre + ': ' + numTxt(v) + (o.unidad === '%' ? '%' : '')) + '</title></path>';
      if (etiquetarValores) g += '<text x="' + (x + bw / 2) + '" y="' + (y - 4) + '" font-size="10" fill="#333" text-anchor="middle">' + numTxt(v) + '</text>';
    });
    var lx = x0 + grupo * i + grupo / 2;
    g += rotar ? '<text x="' + lx + '" y="' + (y0 + 12) + '" font-size="10" fill="#555" text-anchor="end" transform="rotate(-35 ' + lx + ' ' + (y0 + 12) + ')">' + svgEsc(corto(et, 14)) + '</text>'
      : '<text x="' + lx + '" y="' + (y0 + 14) + '" font-size="10" fill="#555" text-anchor="middle">' + svgEsc(corto(et, 14)) + '</text>';
  });
  return svgMarco(g + svgMeta(x0, w, y0, h, max, o.meta, o.unidad), ancho, alto, o.titulo);
}
function svgLinea(o) {
  var ancho = 680, alto = 250, x0 = 46, y0 = alto - 40, top = 40, w = ancho - x0 - 90, h = y0 - top, n = o.etiquetas.length;
  var todos = []; o.series.forEach(function (s) { todos = todos.concat(s.valores); });
  var max = escalaMax(todos, o.meta, o.unidad), g = svgEjes(x0, y0, w, h, max, o.unidad) + svgLeyenda(o.series, x0, 32);
  var px = function (i) { return x0 + (n <= 1 ? w / 2 : (w * i) / (n - 1)); }, py = function (v) { return y0 - (h * v) / max; };
  o.etiquetas.forEach(function (et, i) { g += '<text x="' + px(i) + '" y="' + (y0 + 14) + '" font-size="10" fill="#555" text-anchor="middle">' + svgEsc(corto(et, 8)) + '</text>'; });
  o.series.forEach(function (s, j) {
    var color = s.color || COLOR_SERIE[j], tramo = [], ultimo = null;
    var cerrar = function () { if (tramo.length > 1) g += '<polyline points="' + tramo.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round"/>'; tramo = []; };
    s.valores.forEach(function (v, i) { if (v === null || v === undefined) { cerrar(); return; } tramo.push(px(i) + ',' + py(v)); ultimo = i; });
    cerrar();
    s.valores.forEach(function (v, i) { if (v === null || v === undefined) return; g += '<circle cx="' + px(i) + '" cy="' + py(v) + '" r="4" fill="' + color + '" stroke="#fff" stroke-width="2"><title>' + svgEsc(o.etiquetas[i] + ' · ' + s.nombre + ': ' + numTxt(v) + (o.unidad === '%' ? '%' : '')) + '</title></circle>'; });
    if (ultimo !== null) g += '<text x="' + (px(ultimo) + 8) + '" y="' + (py(s.valores[ultimo]) + 4) + '" font-size="10" fill="#333">' + numTxt(s.valores[ultimo]) + (o.unidad === '%' ? '%' : '') + (o.series.length > 1 ? ' ' + svgEsc(s.nombre) : '') + '</text>';
  });
  return svgMarco(g + svgMeta(x0, w, y0, h, max, o.meta, o.unidad), ancho, alto, o.titulo);
}
function svgPareto(o) {
  var filas = o.etiquetas.slice(0, 10), ancho = 680, fila = 24, alto = 46 + filas.length * fila + 18, x0 = 250, w = ancho - x0 - 120;
  var vals = o.series[0].valores, max = Math.max.apply(null, vals.concat([1])), g = '';
  filas.forEach(function (et, i) {
    var y = 34 + i * fila, v = vals[i], bw = Math.max(3, (w * v) / max), vital = o.acumulado[i] <= 80 || i === 0;
    g += '<text x="' + (x0 - 8) + '" y="' + (y + 13) + '" font-size="10.5" fill="#333" text-anchor="end">' + svgEsc(corto(et, 42)) + '</text>' +
      '<path d="M' + x0 + ',' + (y + 3) + 'H' + (x0 + bw - 4) + 'Q' + (x0 + bw) + ',' + (y + 3) + ' ' + (x0 + bw) + ',' + (y + 7) + 'V' + (y + 13) + 'Q' + (x0 + bw) + ',' + (y + 17) + ' ' + (x0 + bw - 4) + ',' + (y + 17) + 'H' + x0 + 'Z" fill="' + (vital ? COLOR_SERIE[0] : '#a9c9ef') + '"><title>' + svgEsc(et + ': ' + v + ' (' + numTxt(o.acumulado[i]) + '% acumulado)') + '</title></path>' +
      '<text x="' + (x0 + bw + 6) + '" y="' + (y + 14) + '" font-size="10.5" fill="#333">' + v + ' · ' + numTxt(o.acumulado[i]) + '% acum.</text>';
  });
  g += '<text x="' + x0 + '" y="' + (alto - 6) + '" font-size="10" fill="#666">Barras oscuras: causas que suman hasta el 80 % de los hallazgos (atacarlas primero).</text>';
  return svgMarco(g, ancho, alto, o.titulo);
}
function svgSerie(s) { return s.tipo === 'linea' ? svgLinea(s) : s.tipo === 'pareto' ? svgPareto(s) : svgBarras(s); }

// ---------------------------------------------------------------- HTML imprimible (vista previa y PDF)
function tablaHtml(t) {
  if (!t.filas.length) return '<p class="nota">Sin datos en el periodo.</p>';
  return '<table><tr>' + t.columnas.map(function (c) { return '<th>' + svgEsc(c) + '</th>'; }).join('') + '</tr>' + t.filas.map(function (f) {
    return '<tr>' + f.map(function (v, i) { var s = String(v === null || v === undefined ? '' : v); var col = t.columnas[i];
      if (/^https:\/\//.test(s)) return '<td><a href="' + svgEsc(s) + '">Ver PDF</a></td>';
      if (col === 'Semáforo' && COLOR_SEMAFORO[s]) return '<td><span class="punto" style="background:' + COLOR_SEMAFORO[s] + '"></span> ' + svgEsc(s) + '</td>';
      return '<td>' + svgEsc(s) + '</td>'; }).join('') + '</tr>';
  }).join('') + '</table>';
}
function parrafosHtml(t) { return String(t || '').split(/\n+/).filter(function (x) { return x.trim(); }).map(function (x) { return '<p>' + svgEsc(x.replace(/\*\*/g, '')) + '</p>'; }).join(''); }
function htmlInforme(inf) {
  var tabla = function (id) { return inf.tablas.filter(function (t) { return t.id === id; })[0]; };
  var sec = 0, h2 = function (t) { sec++; return '<h2>' + sec + '. ' + svgEsc(t) + '</h2>'; };
  var tarjetas = inf.indicadores.map(function (x) {
    var flecha = x.delta === null || x.delta === 0 ? '' : (x.delta > 0 ? '▲ ' : '▼ ') + (x.delta > 0 ? '+' : '') + numTxt(x.delta) + ' (' + x.estado + ')';
    return '<td class="kpi"><div class="kn">' + svgEsc(x.nombre) + '</div><div class="kv">' + valorTxt(x.valor, x.unidad) + '</div>' +
      '<div class="ks"><span class="punto" style="background:' + COLOR_SEMAFORO[x.semaforo] + '"></span> ' + TEXTO_SEMAFORO[x.semaforo] + (x.meta !== null ? ' · meta ' + valorTxt(x.meta, x.unidad) : '') + '</div>' +
      '<div class="kd">Anterior: ' + valorTxt(x.anterior, x.unidad) + (flecha ? ' · ' + flecha : '') + '</div></td>';
  });
  var filasK = []; for (var i = 0; i < tarjetas.length; i += 3) filasK.push('<tr>' + tarjetas.slice(i, i + 3).join('') + '</tr>');
  var graf = inf.series.filter(function (s) { return s.tipo !== 'pareto'; }).map(function (s) { return '<div class="graf">' + svgSerie(s) + '</div>'; }).join('');
  var pareto = inf.series.filter(function (s) { return s.tipo === 'pareto'; })[0];
  var cr = inf.reclamos.cruce;
  var tipoTxt = { semanal: 'Informe semanal', auditor: 'Informe por auditor', anual: 'Informe histórico anual' }[inf.tipo];
  var html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + svgEsc(inf.titulo) + '</title><style>' +
    '@page{size:A4;margin:14mm}body{font-family:Arial,sans-serif;font-size:11px;color:#1a1a1a;margin:0}h1{font-size:24px;color:#16324f;margin:0 0 10px}' +
    'h2{font-size:13px;background:#16324f;color:#fff;padding:5px 8px;margin:16px 0 8px;page-break-after:avoid}h3{font-size:12px;color:#16324f;margin:10px 0 4px}' +
    'table{border-collapse:collapse;width:100%;margin:4px 0 8px}th,td{border:1px solid #cfd6df;padding:4px 5px;text-align:left;vertical-align:top}th{background:#eef2f7}' +
    '.portada{height:250mm;page-break-after:always;display:block;padding-top:40mm}.portada .tipo{font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#257de0;font-weight:bold}' +
    '.portada table{width:70%;margin-top:30px;font-size:13px}.portada td{border:0;border-bottom:1px solid #cfd6df;padding:8px 4px}.portada .barra{height:6px;background:#16324f;width:120px;margin:18px 0}' +
    '.kpi{width:33%;padding:8px}.kn{font-size:10.5px;color:#555}.kv{font-size:20px;font-weight:bold;color:#16324f;margin:2px 0}.ks,.kd{font-size:10px;color:#444}' +
    '.punto{display:inline-block;width:9px;height:9px;border-radius:5px;vertical-align:middle}.graf{margin:8px 0;page-break-inside:avoid}.nota{color:#666}' +
    '.resumen p{font-size:12px;line-height:1.5;margin:0 0 6px}.pie{margin-top:18px;color:#777;font-size:9.5px;border-top:1px solid #cfd6df;padding-top:6px}tr{page-break-inside:avoid}</style></head><body>' +
    '<div class="portada"><div class="tipo">' + tipoTxt + '</div><div class="barra"></div><h1>' + svgEsc(inf.titulo) + '</h1>' +
    '<table><tr><td><b>CEDI</b></td><td>' + svgEsc(inf.cedi) + '</td></tr><tr><td><b>Periodo</b></td><td>' + svgEsc(inf.periodo.etiqueta) + '</td></tr>' +
    (inf.auditor ? '<tr><td><b>Auditor</b></td><td>' + svgEsc(inf.auditor.nombre) + ' · SAP ' + svgEsc(inf.auditor.sap) + (inf.auditor.nave ? ' · ' + svgEsc(inf.auditor.nave) : '') + '</td></tr>' : '') +
    '<tr><td><b>Fecha del informe</b></td><td>' + svgEsc(inf.generado) + '</td></tr><tr><td><b>Elaborado por</b></td><td>' + svgEsc(inf.elaborado_por) + '</td></tr>' +
    '<tr><td><b>Periodo de comparación</b></td><td>' + svgEsc(inf.anterior.desde + ' a ' + inf.anterior.hasta) + '</td></tr></table></div>' +
    h2('Resumen ejecutivo') + '<div class="resumen">' + parrafosHtml(inf.resumen_ejecutivo) + '</div><p class="nota">Redacción: ' + svgEsc(inf.resumen_modelo === 'Gemini' || inf.resumen_modelo === 'Groq' ? 'Arrego con IA (' + inf.resumen_modelo + ')' : inf.resumen_modelo === 'editado' ? 'revisado por el administrador' : 'Arrego por reglas') + '.</p>' +
    h2('Indicadores contra meta') + '<table>' + filasK.join('') + '</table>' +
    h2('Comparación con el periodo anterior') + tablaHtml(tabla('comparacion')) +
    (graf ? h2('Gráficos') + graf : '') +
    (tabla('mensual') ? h2('Resultados por mes') + tablaHtml(tabla('mensual')) + (inf.tendencias && inf.tendencias.length ? '<h3>Tendencias</h3><ul>' + inf.tendencias.map(function (x) { return '<li>' + svgEsc(x) + '</li>'; }).join('') + '</ul>' : '') : '') +
    (tabla('auditores') ? h2('Desempeño por auditor') + tablaHtml(tabla('auditores')) : '') +
    (tabla('registros') ? h2('Formatos del auditor') + tablaHtml(tabla('registros')) : '') +
    h2('Pareto de hallazgos') + (pareto ? '<div class="graf">' + svgPareto(pareto) + '</div>' : '<p class="nota">Sin hallazgos en el periodo.</p>') +
    h2('Hallazgos críticos') + tablaHtml(tabla('criticos')) +
    h2('Reclamos de tienda') + '<p>Formato 5: <b>' + inf.reclamos.formato5 + '</b> reclamos · críticos <b>' + inf.reclamos.criticos + '</b> · abiertos <b>' + inf.reclamos.abiertos + '</b>' +
      (Object.keys(inf.reclamos.tipos || {}).length ? ' · tipos: ' + Object.keys(inf.reclamos.tipos).map(function (k) { return svgEsc(k) + ' ' + inf.reclamos.tipos[k]; }).join(', ') : '') + '.</p>' + tablaHtml(tabla('reclamos')) +
      (cr ? '<h3>Cruce de reclamaciones de tiendas con las auditorías</h3><p>' + cr.total + ' reclamaciones · auditadas ' + cr.auditados + ' (' + valorTxt(cr.tasa_auditados, '%') + ') · con hallazgo relacionado ' + cr.detectados + ' · auditadas y conformes (no detectadas) ' + cr.no_detectados + ' · no auditadas ' + cr.no_auditados + ' · efectividad de detección ' + valorTxt(cr.efectividad, '%') + '.</p>' + (tabla('cruce') ? tablaHtml(tabla('cruce')) : '') : '') +
    h2('Tareas') + '<p>' + inf.tareas.total + ' tareas · completas ' + inf.tareas.completas + ' · vencidas ' + inf.tareas.vencidas + ' · cumplimiento ' + valorTxt(inf.tareas.cumplimiento, '%') + '.</p>' + tablaHtml(tabla('tareas')) +
    h2('Plan de acción') + tablaHtml(tabla('acciones')) +
    h2('Conclusiones') + '<ol>' + inf.conclusiones.map(function (x) { return '<li>' + svgEsc(x) + '</li>'; }).join('') + '</ol>' +
    '<div class="pie">' + svgEsc(tipoTxt) + ' · CEDI: ' + svgEsc(inf.cedi) + ' · generado el ' + svgEsc(inf.generado) + ' con la app Auditorías de despacho (Arrego).</div></body></html>';
  return html;
}

// Hojas para Excel (la app) y para Google Sheets
function informeHojas(inf) {
  var h = {};
  h.Portada = [['Informe', inf.titulo], ['CEDI', inf.cedi], ['Periodo', inf.periodo.etiqueta], ['Periodo de comparación', inf.anterior.desde + ' a ' + inf.anterior.hasta], ['Fecha', inf.generado], ['Elaborado por', inf.elaborado_por]]
    .concat(inf.auditor ? [['Auditor', inf.auditor.nombre + ' · SAP ' + inf.auditor.sap]] : []).concat([[], ['Resumen ejecutivo'], [inf.resumen_ejecutivo]]);
  h.Indicadores = [['Indicador', 'Valor', 'Unidad', 'Meta', 'Semáforo', 'Anterior', 'Cambio', 'Lectura']].concat(inf.indicadores.map(function (x) { return [x.nombre, x.valor === null ? '' : x.valor, x.unidad.trim(), x.meta === null ? '' : x.meta, TEXTO_SEMAFORO[x.semaforo], x.anterior === null ? '' : x.anterior, x.delta === null ? '' : x.delta, x.estado]; }));
  var nombresHoja = { comparacion: 'Comparación', auditores: 'Auditores', registros: 'Formatos', mensual: 'Por mes', criticos: 'Hallazgos críticos', reclamos: 'Reclamos', cruce: 'Cruce reclamaciones', tareas: 'Tareas', acciones: 'Plan de acción' };
  inf.tablas.forEach(function (t) { h[nombresHoja[t.id] || t.titulo.slice(0, 28)] = [t.columnas].concat(t.filas); });
  h.Pareto = [['Hallazgo', 'Veces', '% acumulado']].concat(inf.pareto.map(function (p) { return [p.item, p.n, p.acumulado]; }));
  h['Datos de gráficos'] = [];
  inf.series.forEach(function (s) { h['Datos de gráficos'].push([s.titulo]); h['Datos de gráficos'].push([''].concat(s.series.map(function (x) { return x.nombre; }))); s.etiquetas.forEach(function (e, i) { h['Datos de gráficos'].push([e].concat(s.series.map(function (x) { var v = x.valores[i]; return v === null || v === undefined ? '' : v; }))); }); h['Datos de gráficos'].push([]); });
  h.Conclusiones = [['Conclusiones']].concat(inf.conclusiones.map(function (x) { return [x]; }));
  return h;
}

// ---------------------------------------------------------------- historial (tabla «informes»)
function informeRegistrar(q, inf, b) {
  var id = /^I[\w-]{6,}$/.test(String(b.informe_id || '')) ? b.informe_id : '';
  var t = tabla('informes'), ahora = new Date().toISOString();
  if (id) { var x = t.filas().filter(function (y) { return y.id === id; })[0]; if (x) return x; }
  var fila = { id: 'I' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-' + aleatorio(5), tipo: inf.tipo, titulo: texto(inf.titulo, 200), desde: inf.periodo.desde, hasta: inf.periodo.hasta, auditor_id: inf.auditor ? inf.auditor.id : '',
    parametros: JSON.stringify({ tipo: inf.tipo, semana: inf.periodo.semana, anio: inf.periodo.anio, auditor_id: inf.auditor ? inf.auditor.id : '', desde: inf.periodo.desde, hasta: inf.periodo.hasta }),
    resumen: texto(inf.resumen_ejecutivo, 2000), modelo: texto(inf.resumen_modelo, 60), creado: ahora, por: q.admin ? 'admin' : '', actualizado: ahora };
  t.agregar(fila);
  return fila;
}
function informeMarcar(id, campos) {
  if (!id) return;
  var t = tabla('informes'), x = t.filas().filter(function (y) { return y.id === id; })[0];
  if (!x) return;
  for (var k in campos) x[k] = campos[k];
  x.actualizado = new Date().toISOString(); t.actualizar(x);
}

// ---------------------------------------------------------------- acciones
function informeGenerar(q, b) {
  var inf = informeConstruir(q, b), fila = informeRegistrar(q, inf, b);
  inf.id = fila.id;
  return { informe: inf, html: htmlInforme(inf), hojas: informeHojas(inf) };
}
// El PDF cambia los gráficos SVG por las imágenes PNG que manda la app (el conversor de Google no siempre dibuja SVG)
function htmlConImagenes(html, imagenes) {
  var l = (Array.isArray(imagenes) ? imagenes : []).slice(0, 16), i = 0;
  if (!l.length) return html;
  return html.replace(/<svg[\s\S]*?<\/svg>/g, function (m) {
    var img = l[i++];
    if (typeof img !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(img) || img.length > 2000000) return m;
    var w = (m.match(/width="(\d+)"/) || [])[1] || 680;
    return '<img src="' + img + '" width="' + w + '" alt="Gráfico">';
  });
}
function informePdf(q, b) {
  var inf = informeConstruir(q, b), fila = informeRegistrar(q, inf, b);
  var html = htmlConImagenes(htmlInforme(inf), b.imagenes);
  var nombre = inf.titulo.replace(/[\\\/:*?"<>|]+/g, ' ').slice(0, 150) + ' - ' + inf.generado + '.pdf';
  var f = subcarpeta(carpetaRaiz(), 'Informes').createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
  var url = 'https://drive.google.com/file/d/' + f.getId() + '/view';
  informeMarcar(fila.id, { pdf_url: url });
  return { pdf_url: url, pdf_id: f.getId(), nombre: nombre, informe_id: fila.id };
}

function informeDocs(q, b) {
  var inf = informeConstruir(q, b), fila = informeRegistrar(q, inf, b);
  var doc = DocumentApp.create(inf.titulo.slice(0, 150)), body = doc.getBody();
  body.appendParagraph({ semanal: 'INFORME SEMANAL', auditor: 'INFORME POR AUDITOR', anual: 'INFORME HISTÓRICO ANUAL' }[inf.tipo]).setBold(true).setForegroundColor('#257de0');
  body.appendParagraph(inf.titulo).setHeading(DocumentApp.ParagraphHeading.TITLE);
  var portada = [['CEDI', inf.cedi], ['Periodo', inf.periodo.etiqueta]].concat(inf.auditor ? [['Auditor', inf.auditor.nombre + ' · SAP ' + inf.auditor.sap]] : [])
    .concat([['Fecha del informe', inf.generado], ['Elaborado por', inf.elaborado_por], ['Periodo de comparación', inf.anterior.desde + ' a ' + inf.anterior.hasta]]);
  docTabla(body, null, portada);
  body.appendPageBreak();
  var n = 0, h = function (t) { n++; body.appendParagraph(n + '. ' + t).setHeading(DocumentApp.ParagraphHeading.HEADING1); };
  h('Resumen ejecutivo');
  String(inf.resumen_ejecutivo || '').split(/\n+/).forEach(function (p) { if (p.trim()) body.appendParagraph(p.replace(/\*\*/g, '')); });
  h('Indicadores contra meta');
  var ti = docTabla(body, ['Indicador', 'Valor', 'Meta', 'Semáforo', 'Anterior', 'Cambio'], inf.indicadores.map(function (x) { return [x.nombre, valorTxt(x.valor, x.unidad), x.meta === null ? '—' : valorTxt(x.meta, x.unidad), TEXTO_SEMAFORO[x.semaforo], valorTxt(x.anterior, x.unidad), x.delta === null ? '—' : (x.delta > 0 ? '+' : '') + numTxt(x.delta) + ' (' + x.estado + ')']; }));
  inf.indicadores.forEach(function (x, i) { try { ti.getRow(i + 1).getCell(3).setBackgroundColor({ verde: '#d7f0e0', amarillo: '#fdefc4', rojo: '#f8d3d3', gris: '#eeeeee' }[x.semaforo]); } catch (e) { /* sin color */ } });
  var orden = [['comparacion', 'Comparación con el periodo anterior'], ['mensual', 'Resultados por mes'], ['auditores', 'Desempeño por auditor'], ['registros', 'Formatos del auditor'], ['criticos', 'Hallazgos críticos'], ['reclamos', 'Reclamos de tienda'], ['cruce', 'Reclamaciones de tiendas frente a las auditorías'], ['tareas', 'Tareas'], ['acciones', 'Plan de acción']];
  orden.forEach(function (o) {
    var t = inf.tablas.filter(function (x) { return x.id === o[0]; })[0];
    if (!t) return;
    h(o[1]);
    if (o[0] === 'mensual') (inf.tendencias || []).forEach(function (x) { body.appendListItem(x).setGlyphType(DocumentApp.GlyphType.BULLET); });
    if (t.filas.length) docTabla(body, t.columnas, t.filas.slice(0, 80).map(function (f) { return f.map(function (v) { var s = String(v === null || v === undefined ? '' : v); return /^https:\/\//.test(s) ? 'PDF: ' + s : s; }); }));
    else body.appendParagraph('Sin datos en el periodo.').setItalic(true);
    if (o[0] === 'mensual' || o[0] === 'auditores') { h('Pareto de hallazgos'); if (inf.pareto.length) docTabla(body, ['Hallazgo', 'Veces', '% acumulado'], inf.pareto.map(function (p) { return [p.item, String(p.n), numTxt(p.acumulado) + '%']; })); else body.appendParagraph('Sin hallazgos en el periodo.').setItalic(true); }
  });
  if (inf.tipo === 'auditor') { h('Pareto de hallazgos'); if (inf.pareto.length) docTabla(body, ['Hallazgo', 'Veces', '% acumulado'], inf.pareto.map(function (p) { return [p.item, String(p.n), numTxt(p.acumulado) + '%']; })); else body.appendParagraph('Sin hallazgos en el periodo.').setItalic(true); }
  h('Conclusiones');
  inf.conclusiones.forEach(function (x) { body.appendListItem(x).setGlyphType(DocumentApp.GlyphType.NUMBER); });
  body.appendParagraph('Los gráficos están en el PDF del informe y en Google Sheets (botón «Google Sheets» de la app).').setItalic(true);
  var p0 = body.getParagraphs()[0]; if (p0 && !p0.getText()) { try { p0.removeFromParent(); } catch (e) { /* el primero no siempre se puede quitar */ } }
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(subcarpeta(carpetaRaiz(), 'Informes'));
  informeMarcar(fila.id, { doc_url: doc.getUrl() });
  return { url: doc.getUrl(), informe_id: fila.id };
}
// Tabla real de Google Docs con encabezado en color
function docTabla(body, columnas, filas) {
  var datos = (columnas ? [columnas] : []).concat(filas).map(function (f) { return f.map(function (v) { return String(v === null || v === undefined ? '' : v).slice(0, 900); }); });
  var t = body.appendTable(datos);
  try {
    if (columnas) { var r = t.getRow(0); for (var i = 0; i < r.getNumCells(); i++) { r.getCell(i).setBackgroundColor('#16324f'); r.getCell(i).editAsText().setBold(true).setForegroundColor('#ffffff'); } }
    t.setBorderColor('#cfd6df'); t.setFontSize(9);
  } catch (e) { /* estilo opcional */ }
  return t;
}

function informeHoja(q, b) {
  var inf = informeConstruir(q, b), fila = informeRegistrar(q, inf, b), hojas = informeHojas(inf);
  var l = SpreadsheetApp.create(inf.titulo.slice(0, 150));
  try { DriveApp.getFileById(l.getId()).moveTo(subcarpeta(carpetaRaiz(), 'Informes')); } catch (x) { /* queda en Mi unidad */ }
  var primera = (l.getSheets ? l.getSheets() : [])[0], usada = false;
  var hojaDe = function (n) { if (primera && !usada) { usada = true; primera.setName(n); return primera; } return l.insertSheet(n); };
  Object.keys(hojas).forEach(function (n) {
    var filas = hojas[n]; if (!filas.length) return;
    var h = hojaDe(n.slice(0, 90)), ancho = Math.max.apply(null, filas.map(function (f) { return f.length; })) || 1;
    var datos = filas.map(function (f) { var x = f.map(function (v) { return typeof v === 'string' ? v.slice(0, 45000) : v; }); while (x.length < ancho) x.push(''); return x; });
    h.getRange(1, 1, datos.length, ancho).setValues(datos);
    if (n !== 'Portada' && n !== 'Datos de gráficos') { h.getRange(1, 1, 1, ancho).setFontWeight('bold').setBackground('#16324f').setFontColor('#ffffff'); h.setFrozenRows(1); }
    try { h.autoResizeColumns(1, ancho); } catch (x) { /* no es grave */ }
    if (n === 'Indicadores') {
      var rango = h.getRange(2, 5, datos.length - 1, 1);
      h.setConditionalFormatRules([['En meta', '#b7e1cd'], ['Cerca de la meta', '#fce8b2'], ['Fuera de meta', '#f4c7c3']].map(function (c) { return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(c[0]).setBackground(c[1]).setRanges([rango]).build(); }));
    }
  });
  // Gráficos nativos: una tabla de datos por gráfico en la hoja «Gráficos»
  var g = hojaDe('Gráficos'), fila0 = 1, graficos = 0;
  inf.series.forEach(function (s, k) {
    var filas = [[s.titulo].concat(s.series.map(function (x) { return x.nombre; }))].concat(s.etiquetas.map(function (e, i) { return [String(e).slice(0, 60)].concat(s.series.map(function (x) { var v = x.valores[i]; return v === null || v === undefined ? '' : v; })); }));
    var ancho = filas[0].length;
    g.getRange(fila0, 1, filas.length, ancho).setValues(filas);
    g.getRange(fila0, 1, 1, ancho).setFontWeight('bold');
    var b0 = g.newChart();
    b0 = s.tipo === 'linea' ? b0.asLineChart() : s.tipo === 'pareto' ? b0.asBarChart() : b0.asColumnChart();
    b0 = b0.addRange(g.getRange(fila0, 1, filas.length, ancho)).setPosition(fila0, ancho + 2, 0, 0).setOption('title', s.titulo).setOption('legend', { position: s.series.length > 1 ? 'top' : 'none' })
      .setOption('colors', COLOR_SERIE.slice(0, s.series.length)).setOption('width', 620).setOption('height', 300);
    if (s.meta !== undefined && s.meta !== null) b0 = b0.setOption('vAxis', { minValue: 0, maxValue: s.unidad === '%' ? 100 : undefined });
    g.insertChart(b0.build()); graficos++;
    fila0 += Math.max(filas.length + 2, 17);
  });
  informeMarcar(fila.id, { hoja_url: l.getUrl() });
  return { url: l.getUrl(), graficos: graficos, informe_id: fila.id };
}

var RE_CORREOS = /^[^@\s,;]+@[^@\s,;]+\.[a-z]{2,}(\s*[,;]\s*[^@\s,;]+@[^@\s,;]+\.[a-z]{2,})*$/i;
function informeCorreo(q, b) {
  var para = String(b.para || correoAdmin()).trim();
  if (!RE_CORREOS.test(para)) throw err('Escribe un correo válido', 400);
  var r = informePdf(q, b), inf = informeConstruir(q, b);
  var kpis = '<table style="border-collapse:collapse;font-family:Arial;font-size:12px">' + inf.indicadores.filter(function (x) { return x.valor !== null; }).map(function (x) {
    return '<tr><td style="border:1px solid #cfd6df;padding:4px 8px">' + svgEsc(x.nombre) + '</td><td style="border:1px solid #cfd6df;padding:4px 8px"><b>' + valorTxt(x.valor, x.unidad) + '</b></td><td style="border:1px solid #cfd6df;padding:4px 8px"><span style="display:inline-block;width:9px;height:9px;border-radius:5px;background:' + COLOR_SEMAFORO[x.semaforo] + '"></span> ' + TEXTO_SEMAFORO[x.semaforo] + (x.meta !== null ? ' (meta ' + valorTxt(x.meta, x.unidad) + ')' : '') + '</td></tr>'; }).join('') + '</table>';
  MailApp.sendEmail({ to: para.replace(/;/g, ','), subject: inf.titulo, name: 'Auditorías de despacho',
    htmlBody: '<div style="font-family:Arial;font-size:13px"><p>Buen día,</p><p>Comparto el <b>' + svgEsc(inf.titulo) + '</b> (' + svgEsc(inf.periodo.etiqueta) + ').</p><p><b>Resumen ejecutivo</b></p>' + parrafosHtml(inf.resumen_ejecutivo) + '<p><b>Indicadores</b></p>' + kpis +
      '<p>Va adjunto el informe completo en PDF. <a href="' + r.pdf_url + '">Abrir en Drive</a></p><p>Cordialmente,<br>' + svgEsc(inf.elaborado_por) + '</p></div>',
    attachments: [DriveApp.getFileById(r.pdf_id).getBlob()] });
  informeMarcar(r.informe_id, { enviado_a: para.slice(0, 300) });
  return { ok: true, para: para, pdf_url: r.pdf_url, informe_id: r.informe_id };
}

function informesHistorial(b) {
  var nombres = {}; auditoresLista(false).forEach(function (a) { nombres[a.id] = a.nombre; });
  return tabla('informes').filas().map(function (x) { return { id: x.id, tipo: x.tipo, titulo: x.titulo, desde: String(x.desde).slice(0, 10), hasta: String(x.hasta).slice(0, 10), auditor: nombres[x.auditor_id] || '', parametros: json(x.parametros, {}), modelo: x.modelo, pdf_url: x.pdf_url, doc_url: x.doc_url, hoja_url: x.hoja_url, enviado_a: x.enviado_a, creado: x.creado }; })
    .sort(function (a, c) { return String(c.creado).localeCompare(String(a.creado)); }).slice(0, Math.min(200, Number(b.max) || 60));
}

// Una línea en el despachador de Codigo.gs (solo administrador)
function informesAccion(q, a, b) {
  if (a === 'informe_generar') return conCandado(function () { return informeGenerar(q, b); });
  if (a === 'informe_pdf') return conCandado(function () { return informePdf(q, b); });
  if (a === 'informe_docs') return conCandado(function () { return informeDocs(q, b); });
  if (a === 'informe_hoja') return conCandado(function () { return informeHoja(q, b); });
  if (a === 'informe_correo') return conCandado(function () { return informeCorreo(q, b); });
  if (a === 'informes_historial') return { informes: informesHistorial(b) };
  throw err('Acción desconocida: ' + a, 400);
}
