// Archivo armado automáticamente por google/publicar/armar.js — no lo edites a mano.
// Pega TODO este contenido en el archivo Código.gs del proyecto de Apps Script.

// ---- movil/js/formatos.js (compartido con la app) ----
var __formatos = (function () {
// Formatos de auditoría de despacho — CEDI Jerónimo Martins / Tiendas ARA.
// Este archivo lo usan IGUAL la app (llenar y ver), la nube de Apps Script (calcular y hacer el PDF)
// y las pruebas. Por eso no usa nada del navegador: solo datos y funciones puras.
// (Al publicar la nube, google/publicar/armar.js le quita las palabras «export».)

const VERSION_FORMATOS = 1;
const EMPRESA = 'Operación Logística Centro de Distribución (CEDI) – Jerónimo Martins / Tiendas ARA';
const NAVES = ['Secos', 'Fríos', 'Fruver'];
const TURNOS = ['Mañana', 'Tarde', 'Noche'];

// Escala del Formato 1 (tal como viene en el formato del CEDI)
const ESCALA = [
  { p: 5, nombre: 'Sobresaliente', texto: 'Supera la meta consistentemente y detecta errores críticos antes del despacho.' },
  { p: 4, nombre: 'Bueno', texto: 'Cumple con la meta establecida sin novedades relevantes.' },
  { p: 3, nombre: 'Aceptable / En desarrollo', texto: 'Cumple parcialmente; requiere seguimiento en velocidad o detalle.' },
  { p: 2, nombre: 'Bajo', texto: 'Genera reclamos recurrentes de tiendas o retrasa la salida de rutas.' },
  { p: 1, nombre: 'Crítico', texto: 'Incumple protocolos de calidad, seguridad o registro.' },
];
function nivelDeNota(n) {
  if (!(n > 0)) return '';
  if (n >= 4.5) return 'Sobresaliente';
  if (n >= 3.5) return 'Bueno';
  if (n >= 2.5) return 'Aceptable / En desarrollo';
  if (n >= 1.5) return 'Bajo';
  return 'Crítico';
}

// KPIs del Formato 1. sugerir(resultado) → puntaje 1..5 (el supervisor lo confirma o lo cambia).
// Con meta «0» o «100 %» no se puede «superar»: la app sugiere 4 y el 5 lo decide el supervisor.
const KPIS = [
  { id: 'k1', nombre: 'Efectividad de Detección (Cero errores en tienda)', mide: '% de pallets auditados que llegan a tienda sin reclamos por faltantes, sobrantes o trocados.', meta: '≥ 99.5%', peso: 0.35, unidad: '%', min: 0, max: 100,
    sugerir: (v) => (v >= 99.9 ? 5 : v >= 99.5 ? 4 : v >= 99 ? 3 : v >= 98 ? 2 : 1) },
  { id: 'k2', nombre: 'Productividad de Auditoría', mide: 'Promedio de pallets o bultos auditados por hora frente al estándar del turno.', meta: '≥ 100% estándar', peso: 0.25, unidad: '% del estándar', min: 0, max: 300,
    sugerir: (v) => (v >= 110 ? 5 : v >= 100 ? 4 : v >= 90 ? 3 : v >= 80 ? 2 : 1) },
  { id: 'k3', nombre: 'Control de Calidad, FEFO y Averías', mide: 'Ausencia de reclamos de tienda por productos vencidos, próximos a vencer, aplastados o mal paletizados.', meta: '0 reclamos críticos', peso: 0.20, unidad: 'reclamos críticos', min: 0, max: 999,
    sugerir: (v) => (v <= 0 ? 4 : v === 1 ? 3 : v === 2 ? 2 : 1) },
  { id: 'k4', nombre: 'Disciplina Operativa y Registro en Sistema', mide: 'Uso correcto de terminal/WMS, escaneo oportuno y reporte inmediato de novedades de picking.', meta: '100% cumplimiento', peso: 0.10, unidad: '% cumplimiento', min: 0, max: 100,
    sugerir: (v) => (v >= 100 ? 4 : v >= 95 ? 3 : v >= 90 ? 2 : 1) },
  { id: 'k5', nombre: 'Seguridad y Salud (SST) y Orden (5S)', mide: 'Uso de EPP, manejo seguro de estibadora/montacargas y orden en la zona de precargue.', meta: '0 incidentes / faltas', peso: 0.10, unidad: 'incidentes / faltas', min: 0, max: 999,
    sugerir: (v) => (v <= 0 ? 4 : v === 1 ? 2 : 1) },
];

// Ítems de la lista de chequeo en piso (Formato 2). critico: si falla, se sugiere reproceso inmediato.
const ITEMS_PALLET = [
  { n: 1, titulo: 'Validación de cantidades', texto: 'Las cajas/unidades físicas coinciden al 100% con el manifiesto o sistema.', critico: true },
  { n: 2, titulo: 'Cruce de referencias (SKU)', texto: 'No hay productos trocados (ej. presentaciones o sabores distintos).', critico: true },
  { n: 3, titulo: 'Control FEFO y frescura', texto: 'Los productos perecederos/refrigerados cumplen la vida útil mínima exigida.', critico: true },
  { n: 4, titulo: 'Conformación y estabilidad', texto: 'El pallet tiene base pesada, mercancía liviana arriba y sin riesgo de volcamiento.', critico: true },
  { n: 5, titulo: 'Integridad de empaques', texto: 'No hay cajas rotas, húmedas, abiertas o aplastadas dentro del tendido.', critico: false },
  { n: 6, titulo: 'Vinipelado y zunchado', texto: 'El embalaje está firme desde la base de la estiba hasta la parte superior.', critico: false },
  { n: 7, titulo: 'Etiquetado y trazabilidad', texto: 'La etiqueta de destino es visible, legible y tiene la firma/usuario del auditor.', critico: false },
  { n: 8, titulo: 'Gestión de novedades', texto: 'Si hubo un error de picking, el auditor lo reportó y corrigió antes de liberar.', critico: false },
];

// Ítems del vehículo y del cargue (Formato 3, basado en la Res. 2674 de 2013 y la Res. 2505 de 2004 para fríos)
const ITEMS_VEHICULO = [
  { n: 1, titulo: 'Carrocería limpia', texto: 'Unidad de carga limpia, seca, sin residuos de cargas anteriores.', critico: true },
  { n: 2, titulo: 'Sin olores ni plagas', texto: 'Sin olores extraños, sin rastros de plagas ni de químicos.', critico: true },
  { n: 3, titulo: 'Hermeticidad', texto: 'Sin huecos, filtraciones ni entradas de agua o luz; empaques de puertas en buen estado.', critico: true },
  { n: 4, titulo: 'Piso y estructura', texto: 'Piso firme y sin daños que afecten las estibas o la carga.', critico: false },
  { n: 5, titulo: 'Unidad de frío (solo Fríos)', texto: 'Equipo de frío encendido, preenfriado y con registro de temperatura.', critico: true, soloFrios: true },
  { n: 6, titulo: 'Orden de cargue', texto: 'Estibas cargadas según la secuencia de entrega de la ruta (la última tienda, al fondo).', critico: false },
  { n: 7, titulo: 'Carga asegurada', texto: 'Estibas firmes, sin desplazamiento; separación de químicos y alimentos.', critico: true },
  { n: 8, titulo: 'Documentos', texto: 'Manifiesto/remisión de la ruta completo y entregado al conductor.', critico: false },
];

const TIPOS_NOVEDAD = ['Faltante', 'Sobrante', 'Trocado', 'Avería / aplastado', 'Vencido / próximo a vencer', 'Mal paletizado', 'Otro'];
const RESPONSABLES = ['Picking', 'Auditoría de despacho', 'Cargue', 'Transporte', 'Proveedor', 'Tienda', 'Por definir'];

// ---------------------------------------------------------------------------------------------
// Definición de cada formato. Tipos de campo: texto, numero, fecha, hora, mes, opciones, area, foto, firma, auto.
// «auto» se llena solo con el perfil del auditor (nombre, sap, nave, turno).
const FORMATOS = [
  {
    id: 'f1', codigo: 'FORMATO 1', titulo: 'EVALUACIÓN DE DESEMPEÑO – AUDITORES DE DESPACHO', subtitulo: 'EVALUACIÓN MENSUAL DE DESEMPEÑO Y KPIs', corto: 'Evaluación mensual (KPIs)',
    descripcion: 'El supervisor califica 5 indicadores con su peso; la app sugiere el puntaje y calcula la nota final.',
    encabezado: [
      { id: 'auditor', etiqueta: 'Nombre del Auditor', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'Cédula / ID Empleado (SAP)', tipo: 'auto', de: 'sap' },
      { id: 'nave', etiqueta: 'CEDI / Nave', tipo: 'opciones', opciones: NAVES, de: 'nave' },
      { id: 'turno', etiqueta: 'Turno Asignado', tipo: 'opciones', opciones: TURNOS, de: 'turno' },
      { id: 'periodo', etiqueta: 'Periodo Evaluado', tipo: 'mes', requerido: true },
      { id: 'supervisor', etiqueta: 'Supervisor Evaluador', tipo: 'texto', requerido: true },
    ],
    secciones: [{ tipo: 'kpis' }, { tipo: 'area', id: 'observaciones', etiqueta: 'Observaciones y Plan de Acción del Periodo' }],
    firmas: [{ id: 'firma_supervisor', etiqueta: 'Firma del Supervisor Evaluador', pie: 'Nombre y Cargo' }, { id: 'firma_auditor', etiqueta: 'Firma del Auditor Evaluado', pie: 'Nombre y Cédula' }],
  },
  {
    id: 'f2', codigo: 'FORMATO 2', titulo: 'AUDITORÍA AL AUDITOR – VERIFICACIÓN EN MUELLE', subtitulo: 'LISTA DE CHEQUEO DE OBSERVACIÓN EN PISO', corto: 'Chequeo en muelle (3 a 5 pallets)',
    descripcion: 'Inspección aleatoria de 3 a 5 pallets ya liberados por el auditor antes de su cargue al vehículo.',
    instrucciones: 'Realizar una inspección aleatoria de 3 a 5 pallets ya liberados por el auditor antes de su cargue al vehículo.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha de Inspección', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'hora_turno', etiqueta: 'Hora / Turno', tipo: 'texto', de: 'turno' },
      { id: 'auditor', etiqueta: 'Auditor Evaluado', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'ruta', etiqueta: 'Ruta / Tienda Destino Auditada', tipo: 'texto', requerido: true },
      { id: 'muelle', etiqueta: 'Muelle / Zona de Precargue', tipo: 'texto' },
      { id: 'supervisor', etiqueta: 'Supervisor que Inspecciona', tipo: 'texto', requerido: true },
    ],
    secciones: [{ tipo: 'pallets', min: 3, max: 5, items: ITEMS_PALLET }, { tipo: 'reproceso' }, { tipo: 'area', id: 'compromisos', etiqueta: 'Compromisos de Mejora Inmediata / Retroalimentación en Piso' }],
    firmas: [{ id: 'firma_supervisor', etiqueta: 'Firma del Supervisor', pie: 'Nombre y Cargo' }, { id: 'firma_auditor', etiqueta: 'Firma del Auditor', pie: 'Nombre y Cédula' }],
  },
  {
    id: 'f3', codigo: 'FORMATO 3', titulo: 'AUDITORÍA DE CARGUE Y VEHÍCULO', subtitulo: 'INSPECCIÓN DEL VEHÍCULO, CARGUE, TEMPERATURA Y PRECINTO', corto: 'Cargue de vehículo y precinto',
    descripcion: 'Vehículo apto, estibas completas y en orden de entrega, temperatura (fríos) y número de precinto con foto.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'auditor', etiqueta: 'Auditor', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'nave', etiqueta: 'Nave', tipo: 'opciones', opciones: NAVES, de: 'nave' },
      { id: 'placa', etiqueta: 'Placa del vehículo', tipo: 'texto', requerido: true, mayusculas: true },
      { id: 'conductor', etiqueta: 'Conductor', tipo: 'texto' },
      { id: 'transportadora', etiqueta: 'Transportadora', tipo: 'texto' },
      { id: 'ruta', etiqueta: 'Ruta / Tiendas', tipo: 'texto', requerido: true },
      { id: 'muelle', etiqueta: 'Muelle', tipo: 'texto' },
      { id: 'hora_inicio', etiqueta: 'Hora inicio de cargue', tipo: 'hora' },
      { id: 'hora_fin', etiqueta: 'Hora fin de cargue', tipo: 'hora' },
    ],
    secciones: [
      { tipo: 'checklist', id: 'vehiculo', titulo: 'Inspección del vehículo y del cargue', items: ITEMS_VEHICULO },
      { tipo: 'campos', titulo: 'Estibas, temperatura y precinto', campos: [
        { id: 'estibas_manifiesto', etiqueta: 'Estibas según manifiesto', tipo: 'numero', min: 0, max: 99 },
        { id: 'estibas_cargadas', etiqueta: 'Estibas cargadas', tipo: 'numero', min: 0, max: 99 },
        { id: 'temp_vehiculo', etiqueta: 'Temperatura del vehículo (°C) – fríos', tipo: 'numero', min: -30, max: 40, decimales: 1 },
        { id: 'temp_producto', etiqueta: 'Temperatura de producto en muestra (°C) – fríos', tipo: 'numero', min: -30, max: 40, decimales: 1 },
        { id: 'precinto', etiqueta: 'Número de precinto / sello', tipo: 'texto', mayusculas: true },
        { id: 'foto_precinto', etiqueta: 'Foto del precinto puesto', tipo: 'foto' },
        { id: 'foto_carga', etiqueta: 'Foto de la carga antes de cerrar', tipo: 'foto' },
      ] },
      { tipo: 'area', id: 'observaciones', etiqueta: 'Observaciones / Novedades del cargue' },
    ],
    firmas: [{ id: 'firma_auditor', etiqueta: 'Firma del Auditor', pie: 'Nombre y SAP' }, { id: 'firma_conductor', etiqueta: 'Firma del Conductor', pie: 'Nombre y Cédula' }],
  },
  {
    id: 'f4', codigo: 'FORMATO 4', titulo: 'CONTEO CIEGO DE PALLET – VERIFICACIÓN DE PICKING', subtitulo: 'EXACTITUD POR LÍNEA ANTES DE LIBERAR', corto: 'Conteo ciego de pallet',
    descripcion: 'Se cuenta primero (sin ver el sistema) y después se compara: faltantes, sobrantes y trocados por línea.',
    instrucciones: 'Cuente primero lo que hay físicamente (columna «Contado»). Solo después escriba la cantidad del sistema o manifiesto.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'auditor', etiqueta: 'Auditor', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'pallet', etiqueta: 'Pallet / Etiqueta (LPN)', tipo: 'texto', requerido: true, mayusculas: true },
      { id: 'tienda', etiqueta: 'Tienda destino', tipo: 'texto', requerido: true },
      { id: 'tarea', etiqueta: 'Pedido / Tarea', tipo: 'texto' },
      { id: 'picker', etiqueta: 'Operador de picking', tipo: 'texto' },
    ],
    secciones: [{ tipo: 'lineas', min: 1, max: 60 }, { tipo: 'liberacion' }, { tipo: 'area', id: 'observaciones', etiqueta: 'Observaciones / Corrección hecha' }],
    firmas: [{ id: 'firma_auditor', etiqueta: 'Firma del Auditor', pie: 'Nombre y SAP' }],
  },
  {
    id: 'f5', codigo: 'FORMATO 5', titulo: 'NOVEDAD / RECLAMO DE TIENDA', subtitulo: 'REGISTRO, CAUSA RAÍZ Y PLAN DE ACCIÓN', corto: 'Reclamo de tienda y causa raíz',
    descripcion: 'Registra cada reclamo (faltante, sobrante, trocado, avería, vencido), su causa raíz y la acción. Alimenta los KPIs 1 y 3.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha del reclamo', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'tienda', etiqueta: 'Tienda', tipo: 'texto', requerido: true },
      { id: 'ruta', etiqueta: 'Ruta', tipo: 'texto' },
      { id: 'fecha_despacho', etiqueta: 'Fecha de despacho', tipo: 'fecha' },
      { id: 'auditor', etiqueta: 'Auditor que liberó', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
    ],
    secciones: [
      { tipo: 'campos', titulo: 'Novedad', campos: [
        { id: 'tipo', etiqueta: 'Tipo de novedad', tipo: 'opciones', opciones: TIPOS_NOVEDAD, requerido: true },
        { id: 'critico', etiqueta: '¿Es reclamo crítico? (vencido, aplastado o mal paletizado)', tipo: 'opciones', opciones: ['No', 'Sí'] },
        { id: 'sku', etiqueta: 'Código (SKU)', tipo: 'texto' },
        { id: 'descripcion', etiqueta: 'Descripción del producto', tipo: 'texto' },
        { id: 'cantidad', etiqueta: 'Cantidad (unidades o cajas)', tipo: 'numero', min: 0, max: 99999 },
        { id: 'pallets_ruta', etiqueta: 'Pallets despachados en esa ruta', tipo: 'numero', min: 0, max: 999 },
        { id: 'foto_evidencia', etiqueta: 'Foto de evidencia', tipo: 'foto' },
      ] },
      { tipo: 'campos', titulo: 'Causa raíz y acción', campos: [
        { id: 'porques', etiqueta: '5 porqués (de la novedad a la causa)', tipo: 'area' },
        { id: 'responsable_area', etiqueta: 'Dónde se originó', tipo: 'opciones', opciones: RESPONSABLES },
        { id: 'accion', etiqueta: 'Acción correctiva', tipo: 'area', requerido: true },
        { id: 'responsable', etiqueta: 'Responsable de la acción', tipo: 'texto' },
        { id: 'fecha_compromiso', etiqueta: 'Fecha compromiso', tipo: 'fecha' },
        { id: 'estado', etiqueta: 'Estado', tipo: 'opciones', opciones: ['Abierta', 'En curso', 'Cerrada'] },
      ] },
    ],
    firmas: [{ id: 'firma_auditor', etiqueta: 'Firma de quien registra', pie: 'Nombre y SAP' }],
  },
];

const formato = (id) => FORMATOS.find((f) => f.id === id) || null;

// ---------------------------------------------------------------------------------------------
// Datos vacíos de un formato para un auditor (con lo que se llena solo).
function datosIniciales(fid, auditor = {}, hoy = new Date()) {
  const f = formato(fid);
  if (!f) throw new Error('Formato desconocido: ' + fid);
  const d = {};
  const fechaHoy = new Date(hoy.getTime() - 5 * 3600e3).toISOString().slice(0, 10);
  for (const c of f.encabezado) {
    if (c.de && auditor[c.de] !== undefined) d[c.id] = String(auditor[c.de] || '');
    else if (c.hoy) d[c.id] = fechaHoy;
    else if (c.tipo === 'mes') d[c.id] = fechaHoy.slice(0, 7);
    else d[c.id] = '';
  }
  for (const s of f.secciones) {
    if (s.tipo === 'kpis') d.kpis = KPIS.map((k) => ({ id: k.id, resultado: '', puntaje: '', sugerido: '' }));
    if (s.tipo === 'pallets') d.pallets = Array.from({ length: s.min }, (_, i) => palletVacio(i + 1));
    if (s.tipo === 'checklist') d[s.id] = s.items.map((it) => ({ n: it.n, valor: '', obs: '' }));
    if (s.tipo === 'campos') for (const c of s.campos) d[c.id] = c.tipo === 'opciones' && c.opciones[0] === 'No' ? 'No' : '';
    if (s.tipo === 'lineas') d.lineas = [lineaVacia()];
    if (s.tipo === 'reproceso') d.reproceso = '';
    if (s.tipo === 'liberacion') d.liberado = '';
    if (s.tipo === 'area') d[s.id] = '';
  }
  for (const fi of f.firmas || []) d[fi.id] = '';
  return d;
}
// Formato vacío para imprimir y llenar a mano (sin fecha de hoy, con los 5 pallets y 15 líneas)
function datosEnBlanco(fid) {
  const f = formato(fid), d = datosIniciales(fid, {});
  for (const c of f.encabezado) d[c.id] = '';
  for (const s of f.secciones) {
    if (s.tipo === 'pallets') d.pallets = Array.from({ length: s.max }, (_, i) => ({ ...palletVacio(i + 1), id: `Pallet ${i + 1}: ____________` }));
    if (s.tipo === 'campos') for (const c of s.campos) d[c.id] = '';
  }
  return d;
}
const palletVacio = (n) => ({ id: 'Pallet ' + n, items: ITEMS_PALLET.map((it) => ({ n: it.n, valor: '', obs: '', foto: '' })) });
const lineaVacia = () => ({ sku: '', descripcion: '', contado: '', sistema: '', trocado: false, obs: '' });

const numero = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

// ---------------------------------------------------------------------------------------------
// Cálculos de cada formato. Devuelve { resumen (texto corto), nota, nivel, conformidad, ... , hallazgos: [] }
function calcular(fid, d) {
  const m = { hallazgos: [] };
  if (fid === 'f1') {
    let total = 0, completo = true;
    m.kpis = KPIS.map((k) => {
      const fila = (d.kpis || []).find((x) => x.id === k.id) || {};
      const res = numero(fila.resultado);
      const sug = res === null ? null : k.sugerir(res);
      const p = numero(fila.puntaje) ?? sug;
      if (p === null) completo = false;
      const pond = p === null ? null : r2(p * k.peso);
      if (pond !== null) total += pond;
      if (p !== null && p <= 2) m.hallazgos.push({ item: k.nombre, texto: `Puntaje ${p} (${res ?? '—'} ${k.unidad}; meta ${k.meta})`, critico: p === 1 });
      return { id: k.id, resultado: res, sugerido: sug, puntaje: p, ponderado: pond };
    });
    m.nota = completo ? r2(total) : null;
    m.nivel = nivelDeNota(m.nota);
    m.completo = completo;
    m.resumen = completo ? `Nota final ${m.nota.toFixed(2)} · ${m.nivel}` : 'Faltan indicadores por calificar';
    return m;
  }
  if (fid === 'f2') {
    const pallets = d.pallets || [];
    let revisados = 0, aprobados = 0, items = 0, cumple = 0, criticos = 0;
    for (const p of pallets) {
      const v = (p.items || []).filter((x) => x.valor === 'si' || x.valor === 'no');
      if (!v.length) continue;
      revisados++;
      let ok = true;
      for (const it of p.items) {
        if (it.valor !== 'si' && it.valor !== 'no') continue;
        items++;
        if (it.valor === 'si') cumple++;
        else {
          ok = false;
          const def = ITEMS_PALLET.find((x) => x.n === it.n);
          if (def?.critico) criticos++;
          m.hallazgos.push({ item: `${p.id} · ${it.n}. ${def?.titulo || ''}`, texto: it.obs || def?.texto || '', critico: !!def?.critico, foto: it.foto || '' });
        }
      }
      if (ok) aprobados++;
    }
    m.revisados = revisados; m.aprobados = aprobados;
    m.conformidad = revisados ? r1((aprobados / revisados) * 100) : null;
    m.conformidadItems = items ? r1((cumple / items) * 100) : null;
    m.reprocesoSugerido = criticos > 0 ? 'Sí' : 'No';
    m.reproceso = d.reproceso || m.reprocesoSugerido;
    m.resumen = revisados ? `${aprobados} de ${revisados} pallets sin hallazgos · ${m.conformidad}% conformidad${m.reproceso === 'Sí' ? ' · requiere reproceso' : ''}` : 'Sin pallets revisados';
    return m;
  }
  if (fid === 'f3') {
    const frios = String(d.nave || '') === 'Fríos';
    let aplica = 0, cumple = 0;
    for (const it of d.vehiculo || []) {
      const def = ITEMS_VEHICULO.find((x) => x.n === it.n);
      if (def?.soloFrios && !frios && it.valor !== 'no') continue;
      if (it.valor === 'na') continue;
      if (it.valor !== 'si' && it.valor !== 'no') continue;
      aplica++;
      if (it.valor === 'si') cumple++;
      else m.hallazgos.push({ item: `${it.n}. ${def?.titulo || ''}`, texto: it.obs || def?.texto || '', critico: !!def?.critico });
    }
    const man = numero(d.estibas_manifiesto), car = numero(d.estibas_cargadas);
    if (man !== null && car !== null && man !== car) m.hallazgos.push({ item: 'Estibas', texto: `Manifiesto ${man} y cargadas ${car}`, critico: true });
    if (frios) {
      const tv = numero(d.temp_vehiculo), tp = numero(d.temp_producto);
      if (tv !== null && tv > 4) m.hallazgos.push({ item: 'Temperatura del vehículo', texto: `${tv} °C (revisar el rango exigido para el producto)`, critico: true });
      if (tp !== null && tp > 4) m.hallazgos.push({ item: 'Temperatura del producto', texto: `${tp} °C (revisar el rango exigido para el producto)`, critico: true });
    }
    if (!String(d.precinto || '').trim()) m.hallazgos.push({ item: 'Precinto', texto: 'Sin número de precinto registrado', critico: false });
    m.conformidad = aplica ? r1((cumple / aplica) * 100) : null;
    m.apto = !m.hallazgos.some((h) => h.critico);
    m.resumen = `${m.conformidad ?? '—'}% de cumplimiento · ${m.apto ? 'vehículo y cargue aptos' : 'NO apto: corregir antes de despachar'}`;
    return m;
  }
  if (fid === 'f4') {
    let lineas = 0, malas = 0, faltan = 0, sobran = 0, trocados = 0;
    for (const l of d.lineas || []) {
      const c = numero(l.contado), s = numero(l.sistema);
      if (c === null && s === null && !l.sku) continue;
      lineas++;
      const dif = c !== null && s !== null ? c - s : 0;
      if (dif < 0) faltan += -dif;
      if (dif > 0) sobran += dif;
      if (l.trocado) trocados++;
      if (dif !== 0 || l.trocado) {
        malas++;
        m.hallazgos.push({ item: `${l.sku || 'Sin código'} ${l.descripcion || ''}`.trim(), texto: [dif < 0 ? `Faltan ${-dif}` : '', dif > 0 ? `Sobran ${dif}` : '', l.trocado ? 'Trocado' : '', l.obs || ''].filter(Boolean).join(' · '), critico: true });
      }
    }
    m.lineas = lineas; m.lineasError = malas; m.faltantes = faltan; m.sobrantes = sobran; m.trocados = trocados;
    m.exactitud = lineas ? r1(((lineas - malas) / lineas) * 100) : null;
    m.resumen = lineas ? `Exactitud ${m.exactitud}% (${lineas - malas} de ${lineas} líneas bien)${malas ? ` · faltan ${faltan}, sobran ${sobran}, trocados ${trocados}` : ''}` : 'Sin líneas contadas';
    return m;
  }
  if (fid === 'f5') {
    const critico = d.critico === 'Sí' || /Vencido|Avería|Mal paletizado/.test(String(d.tipo || ''));
    m.tipo = d.tipo || ''; m.critico = critico; m.cantidad = numero(d.cantidad) || 0;
    m.abierta = String(d.estado || 'Abierta') !== 'Cerrada';
    m.hallazgos.push({ item: `${d.tipo || 'Novedad'} · ${d.tienda || ''}`, texto: `${d.sku || ''} ${d.descripcion || ''} · ${m.cantidad} · ${d.responsable_area || 'origen por definir'}`.trim(), critico });
    m.resumen = `${d.tipo || 'Novedad'} en ${d.tienda || 'tienda'}${critico ? ' (crítico)' : ''} · ${m.abierta ? 'abierta' : 'cerrada'}`;
    return m;
  }
  throw new Error('Formato desconocido: ' + fid);
}

// Revisión antes de enviar: lista de lo que falta o está mal (vacía = se puede enviar).
function validar(fid, d) {
  const f = formato(fid), faltan = [];
  if (!f) return ['Formato desconocido'];
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
  for (const c of f.encabezado) if (c.requerido && vacio(d[c.id])) faltan.push(c.etiqueta);
  for (const s of f.secciones) {
    if (s.tipo === 'campos') for (const c of s.campos) if (c.requerido && vacio(d[c.id])) faltan.push(c.etiqueta);
    if (s.tipo === 'kpis') for (const k of KPIS) { const x = (d.kpis || []).find((y) => y.id === k.id); if (!x || vacio(x.resultado)) faltan.push(`Resultado de «${k.nombre}»`); }
    if (s.tipo === 'pallets') {
      const conDatos = (d.pallets || []).filter((p) => p.items.some((it) => it.valor));
      if (conDatos.length < s.min) faltan.push(`Revisar al menos ${s.min} pallets (van ${conDatos.length})`);
      for (const p of conDatos) {
        const sin = p.items.filter((it) => it.valor !== 'si' && it.valor !== 'no');
        if (sin.length) faltan.push(`${p.id}: faltan ${sin.length} ítem(s) por marcar`);
        for (const it of p.items) if (it.valor === 'no' && vacio(it.obs)) faltan.push(`${p.id} · ítem ${it.n}: escribir el hallazgo`);
      }
    }
    if (s.tipo === 'checklist') {
      const sin = (d[s.id] || []).filter((it) => !it.valor);
      if (sin.length) faltan.push(`${s.titulo}: faltan ${sin.length} ítem(s) por marcar`);
      for (const it of d[s.id] || []) if (it.valor === 'no' && vacio(it.obs)) faltan.push(`${s.titulo} · ítem ${it.n}: escribir el hallazgo`);
    }
    if (s.tipo === 'lineas') {
      const con = (d.lineas || []).filter((l) => !vacio(l.sku) || !vacio(l.contado));
      if (!con.length) faltan.push('Contar al menos una línea');
      for (const l of con) if (vacio(l.contado) || vacio(l.sistema)) faltan.push(`Línea ${l.sku || 'sin código'}: falta contado o sistema`);
    }
    if (s.tipo === 'liberacion' && vacio(d.liberado)) faltan.push('¿Se liberó el pallet?');
  }
  return faltan;
}

// ---------------------------------------------------------------------------------------------
// Hoja para imprimir / PDF (igual en la app y en la nube). fotos: { idFoto: 'data:image/jpeg;base64,…' }
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const marca = (v) => (v === 'si' ? '✔' : v === 'no' ? '✘' : v === 'na' ? 'N/A' : '');
function img(src, alto) { return src && /^data:image\//.test(src) ? `<img src="${src}" style="max-height:${alto}px;max-width:100%">` : ''; }

function htmlImpresion(fid, d, { auditor = {}, registro = {}, fotos = {}, enBlanco = false } = {}) {
  const f = formato(fid);
  const m = calcular(fid, d);
  const foto = (id) => (id ? fotos[id] || (String(id).startsWith('data:') ? id : '') : '');
  const celdas = f.encabezado.map((c) => `<td><b>${esc(c.etiqueta)}:</b> ${esc(d[c.id])}</td>`);
  const filasEnc = [];
  for (let i = 0; i < celdas.length; i += 2) filasEnc.push(`<tr>${celdas[i]}${celdas[i + 1] || '<td></td>'}</tr>`);
  const partes = [];
  for (const s of f.secciones) {
    if (s.tipo === 'kpis') {
      partes.push(`<table class="t"><tr><th>Criterio / Indicador (KPI)</th><th>Cómo se mide / Fórmula</th><th>Meta CEDI</th><th>Peso</th><th>Resultado</th><th>Puntaje (1 a 5)</th><th>Ponderado</th></tr>
        ${KPIS.map((k, i) => { const x = m.kpis[i]; return `<tr><td><b>${i + 1}. ${esc(k.nombre)}</b></td><td>${esc(k.mide)}</td><td>${esc(k.meta)}</td><td>${Math.round(k.peso * 100)}%</td><td>${x.resultado ?? ''} ${x.resultado !== null ? esc(k.unidad) : ''}</td><td class="c">${x.puntaje ?? ''}${x.sugerido && x.puntaje !== x.sugerido ? `<br><small>(sugerido ${x.sugerido})</small>` : ''}</td><td class="c">${x.ponderado !== null ? x.ponderado.toFixed(2) : ''}</td></tr>`; }).join('')}
        <tr><td colspan="3"><b>TOTAL EVALUACIÓN MENSUAL</b></td><td>100%</td><td>—</td><td colspan="2" class="c"><b>Nota Final: ${m.nota !== null ? m.nota.toFixed(2) : '—'}</b><br>${esc(m.nivel)}</td></tr></table>
        <p class="esc"><b>ESCALA DE CALIFICACIÓN</b><br>${ESCALA.map((e) => `• ${e.p} – ${esc(e.nombre)}: ${esc(e.texto)}`).join('<br>')}</p>`);
    }
    if (s.tipo === 'pallets') {
      partes.push(f.instrucciones ? `<p><i>Instrucciones: ${esc(f.instrucciones)}</i></p>` : '');
      for (const p of d.pallets || []) {
        partes.push(`<table class="t"><tr><th colspan="4">${esc(p.id)}</th></tr><tr><th>N°</th><th>Aspecto a Verificar en el Pallet Liberado</th><th>Cumple</th><th>Observaciones / Hallazgo</th></tr>
          ${p.items.map((it) => { const def = ITEMS_PALLET.find((x) => x.n === it.n); return `<tr><td class="c">${it.n}</td><td><b>${esc(def.titulo)}:</b> ${esc(def.texto)}</td><td class="c ${it.valor === 'no' ? 'mal' : ''}">${enBlanco ? '☐ Sí ☐ No' : marca(it.valor)}</td><td>${esc(it.obs)}${img(foto(it.foto), 120)}</td></tr>`; }).join('')}</table>`);
      }
      partes.push(enBlanco ? `<table class="t"><tr><td><b>Total Pallets Revisados:</b> ____</td><td><b>Pallets Aprobados sin Hallazgos:</b> ____</td></tr>
        <tr><td><b>% Conformidad de Inspección:</b> ____ %</td><td><b>¿Requiere Reproceso Inmediato?:</b> [ ] Sí [ ] No</td></tr></table>`
        : `<table class="t"><tr><td><b>Total Pallets Revisados:</b> ${m.revisados}</td><td><b>Pallets Aprobados sin Hallazgos:</b> ${m.aprobados}</td></tr>
        <tr><td><b>% Conformidad de Inspección:</b> ${m.conformidad ?? '—'}%</td><td><b>¿Requiere Reproceso Inmediato?:</b> ${m.reproceso === 'Sí' ? '[X] Sí [ ] No' : '[ ] Sí [X] No'}</td></tr></table>`);
    }
    if (s.tipo === 'checklist') {
      partes.push(`<table class="t"><tr><th colspan="4">${esc(s.titulo)}</th></tr><tr><th>N°</th><th>Aspecto</th><th>Cumple</th><th>Observaciones</th></tr>
        ${(d[s.id] || []).map((it) => { const def = s.items.find((x) => x.n === it.n); return `<tr><td class="c">${it.n}</td><td><b>${esc(def.titulo)}:</b> ${esc(def.texto)}</td><td class="c ${it.valor === 'no' ? 'mal' : ''}">${enBlanco ? '☐ Sí ☐ No ☐ N/A' : marca(it.valor)}</td><td>${esc(it.obs)}</td></tr>`; }).join('')}</table>`);
    }
    if (s.tipo === 'campos') {
      partes.push(`<table class="t"><tr><th colspan="2">${esc(s.titulo)}</th></tr>${s.campos.map((c) => c.tipo === 'foto'
        ? `<tr><td><b>${esc(c.etiqueta)}</b></td><td>${img(foto(d[c.id]), 180) || '—'}</td></tr>`
        : `<tr><td><b>${esc(c.etiqueta)}</b></td><td>${esc(d[c.id]).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`);
    }
    if (s.tipo === 'lineas') {
      partes.push(f.instrucciones ? `<p><i>${esc(f.instrucciones)}</i></p>` : '');
      partes.push(`<table class="t"><tr><th>Código</th><th>Descripción</th><th>Contado</th><th>Sistema</th><th>Diferencia</th><th>Trocado</th><th>Obs.</th></tr>
        ${(enBlanco ? Array.from({ length: 15 }, lineaVacia) : (d.lineas || []).filter((l) => l.sku || l.contado !== '')).map((l) => { const dif = numero(l.contado) !== null && numero(l.sistema) !== null ? numero(l.contado) - numero(l.sistema) : ''; return `<tr><td>${esc(l.sku)}</td><td>${esc(l.descripcion)}</td><td class="c">${esc(l.contado)}</td><td class="c">${esc(l.sistema)}</td><td class="c ${dif ? 'mal' : ''}">${dif === '' ? '' : dif > 0 ? '+' + dif : dif}</td><td class="c">${l.trocado ? '✘' : ''}</td><td>${esc(l.obs)}</td></tr>`; }).join('')}
        <tr><td colspan="7"><b>Exactitud por línea:</b> ${m.exactitud ?? '—'}% · Faltantes ${m.faltantes} · Sobrantes ${m.sobrantes} · Trocados ${m.trocados}</td></tr></table>`);
    }
    if (s.tipo === 'liberacion') partes.push(`<p><b>¿Pallet liberado?</b> ${enBlanco ? '[ ] Sí [ ] No, reproceso' : esc(d.liberado)}</p>`);
    if (s.tipo === 'reproceso') { /* va en la tabla de totales */ }
    if (s.tipo === 'area') partes.push(`<div class="caja"><b>${esc(s.etiqueta)}:</b><br>${esc(d[s.id]).replace(/\n/g, '<br>') || '&nbsp;'}</div>`);
  }
  if (fid === 'f3' && !enBlanco) partes.push(`<p><b>Resultado:</b> ${esc(m.resumen)}</p>`);
  if (d.foto_escaneo && foto(d.foto_escaneo)) partes.push(`<div class="caja"><b>Anexo: formato en papel escaneado</b> (leído con IA y revisado por quien lo envió)<br>${img(foto(d.foto_escaneo), 520)}</div>`);
  const firmas = (f.firmas || []).map((fi) => `<td class="firma">${img(d[fi.id], 70) || '<div style="height:60px"></div>'}<div class="linea">${esc(fi.etiqueta)}</div><small>${esc(fi.pie)}</small></td>`).join('');
  const fecha = registro.creado ? new Date(new Date(registro.creado).getTime() - 5 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : '';
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(f.codigo)} · ${esc(auditor.nombre || d.auditor || '')}</title>
<style>
body{font-family:Arial,Helvetica,sans-serif;font-size:10.5px;color:#111;margin:18px}
h1{font-size:15px;margin:0;text-align:center}h2{font-size:11px;margin:2px 0 8px;text-align:center;font-weight:normal}
h3{font-size:12px;margin:10px 0 6px;background:#16324f;color:#fff;padding:4px 8px}
table{border-collapse:collapse;width:100%;margin:6px 0}td,th{border:1px solid #888;padding:4px 5px;vertical-align:top}th{background:#e9eef4}
table.enc td{border:none;border-bottom:1px solid #bbb}.c{text-align:center}.mal{color:#b42318;font-weight:bold}
.caja{border:1px solid #888;padding:6px;min-height:40px;margin:6px 0}.esc{font-size:9.5px}
td.firma{border:none;text-align:center;width:50%;padding-top:16px}.linea{border-top:1px solid #333;margin:4px 20px 0;padding-top:2px}
.pie{margin-top:14px;font-size:9px;color:#555;border-top:1px solid #ccc;padding-top:4px}
</style></head><body>
<h1>${esc(f.titulo)}</h1><h2>${esc(EMPRESA)}</h2><h3>${esc(f.codigo)}: ${esc(f.subtitulo)}</h3>
<table class="enc">${filasEnc.join('')}</table>
${partes.join('\n')}
<table><tr>${firmas}</tr></table>
<div class="pie">${esc(auditor.nombre || d.auditor || '')} · SAP ${esc(auditor.sap || d.sap || '')} · Registro ${esc(registro.id || 'borrador')}${fecha ? ' · ' + esc(fecha) : ''}${enBlanco ? ' · Para llenar a mano y escanear con la app' : ' · ' + esc(m.resumen)}</div>
</body></html>`;
}

// Nombre del archivo PDF (con nombre y SAP del auditor)
function nombreArchivo(fid, d, auditor = {}) {
  const f = formato(fid);
  const limpio = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, ' ');
  const fecha = d.fecha || d.periodo || new Date().toISOString().slice(0, 10);
  return `${f.codigo} - ${limpio(f.corto)} - ${limpio(fecha)} - ${limpio(auditor.nombre || d.auditor)} - SAP ${limpio(auditor.sap || d.sap)}.pdf`;
}

// ---------------------------------------------------------------------------------------------
// ESCÁNER: la IA lee la foto de un formato en papel y la app lo pasa al formulario digital.
// esquemaEscaneo(fid) describe a la IA qué JSON devolver; aplicarEscaneo() valida lo leído y lo copia
// encima de los datos (nunca toca nombre, SAP ni firmas: eso lo pone la app).
const camposLegibles = (lista) => lista.filter((c) => c.tipo !== 'auto' && c.tipo !== 'foto' && !c.de);
function esquemaEscaneo(fid) {
  const lista = fid ? [formato(fid)].filter(Boolean) : FORMATOS;
  const desc = (c) => `"${c.id}": ${c.tipo === 'numero' ? 'número' : c.tipo === 'fecha' ? '"AAAA-MM-DD"' : c.tipo === 'hora' ? '"HH:MM"' : c.tipo === 'mes' ? '"AAAA-MM"' : c.tipo === 'opciones' ? c.opciones.map((o) => JSON.stringify(o)).join(' | ') : 'texto'} (${c.etiqueta})`;
  return lista.map((f) => {
    const l = [`FORMATO "${f.id}" = ${f.codigo}: ${f.titulo} (${f.subtitulo})`, 'Campos del encabezado:'];
    camposLegibles(f.encabezado).forEach((c) => l.push('  ' + desc(c)));
    for (const s of f.secciones) {
      if (s.tipo === 'kpis') l.push('"kpis": lista de 5 objetos {"id", "resultado": número leído, "puntaje": 1 a 5 si está marcado} con id ' + KPIS.map((k) => `"${k.id}" = ${k.nombre}`).join('; '));
      if (s.tipo === 'pallets') l.push(`"pallets": lista de ${s.min} a ${s.max} objetos {"id": identificación del pallet, "items": [{"n": 1 a 8, "valor": "si" | "no", "obs": texto del hallazgo}]}. Ítems: ` + s.items.map((it) => `${it.n} = ${it.titulo}`).join('; '));
      if (s.tipo === 'reproceso') l.push('"reproceso": "Sí" | "No"');
      if (s.tipo === 'checklist') l.push(`"${s.id}": lista de {"n", "valor": "si" | "no" | "na", "obs"}. Ítems: ` + s.items.map((it) => `${it.n} = ${it.titulo}`).join('; '));
      if (s.tipo === 'campos') camposLegibles(s.campos).forEach((c) => l.push('  ' + desc(c)));
      if (s.tipo === 'lineas') l.push('"lineas": lista de {"sku", "descripcion", "contado": número, "sistema": número, "trocado": true | false, "obs"}');
      if (s.tipo === 'liberacion') l.push('"liberado": "Sí" | "No, reproceso"');
      if (s.tipo === 'area') l.push(`"${s.id}": texto (${s.etiqueta})`);
    }
    return l.join('\n');
  }).join('\n\n');
}

const sinoDe = (v, conNA) => { const t = String(v ?? '').trim().toLowerCase(); if (/^(si|sí|s|x|✔|✓|cumple|true|1|ok)$/.test(t)) return 'si'; if (/^(no|n|✘|✗|no cumple|false|0)$/.test(t)) return 'no'; if (conNA && /^(na|n\/a|no aplica)$/.test(t)) return 'na'; return ''; };
const textoLeido = (v, max = 400) => (v === null || v === undefined ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));
const numeroLeido = (v) => { if (v === null || v === undefined || v === '') return ''; const n = Number(String(v).replace(/[^\d.,-]/g, '').replace(',', '.')); return isNaN(n) ? '' : n; };
function valorCampo(c, v) {
  if (v === null || v === undefined || v === '') return '';
  if (c.tipo === 'numero') { const n = numeroLeido(v); return n === '' ? '' : String(n); }
  if (c.tipo === 'fecha') { const m = String(v).match(/(\d{4})-(\d{1,2})-(\d{1,2})/) || String(v).match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/); if (!m) return ''; const [a, me, di] = m[1].length === 4 ? [m[1], m[2], m[3]] : [m[3], m[2], m[1]]; return `${a}-${me.padStart(2, '0')}-${di.padStart(2, '0')}`; }
  if (c.tipo === 'mes') { const m = String(v).match(/(\d{4})[-/.](\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}` : ''; }
  if (c.tipo === 'hora') { const m = String(v).match(/(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; }
  if (c.tipo === 'opciones') { const sin = (z) => String(z).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); const t = sin(v); return c.opciones.find((o) => sin(o) === t) || (t.length >= 2 ? c.opciones.find((o) => sin(o).startsWith(t.slice(0, 4))) : '') || ''; }
  const s = textoLeido(v, c.tipo === 'area' ? 1500 : 200);
  return c.mayusculas ? s.toUpperCase() : s;
}

// Devuelve { datos, cambios, campos: [nombres de lo que se llenó] }. "leido" es el JSON de la IA (o lo que sea: se valida todo).
function aplicarEscaneo(fid, datos, leido) {
  const f = formato(fid);
  if (!f) throw new Error('Formato desconocido: ' + fid);
  const d = JSON.parse(JSON.stringify(datos)), x = leido && typeof leido === 'object' ? leido : {};
  const llenos = [];
  const poner = (c) => { const v = valorCampo(c, x[c.id]); if (v !== '') { d[c.id] = v; llenos.push(c.etiqueta); } };
  camposLegibles(f.encabezado).forEach(poner);
  for (const s of f.secciones) {
    if (s.tipo === 'campos') camposLegibles(s.campos).forEach(poner);
    if (s.tipo === 'kpis' && Array.isArray(x.kpis)) {
      x.kpis.forEach((k, i) => {
        const j = KPIS.findIndex((y) => y.id === k?.id); const pos = j >= 0 ? j : i;
        if (!d.kpis[pos]) return;
        const r = numeroLeido(k?.resultado); if (r !== '') { d.kpis[pos].resultado = String(r); llenos.push(KPIS[pos].nombre); }
        const p = Number(k?.puntaje); if (p >= 1 && p <= 5 && Number.isInteger(p)) d.kpis[pos].puntaje = p;
      });
    }
    if (s.tipo === 'pallets' && Array.isArray(x.pallets) && x.pallets.length) {
      const leidos = x.pallets.slice(0, s.max);
      while (d.pallets.length < Math.max(s.min, leidos.length)) d.pallets.push(palletVacio(d.pallets.length + 1));
      leidos.forEach((p, i) => {
        const dest = d.pallets[i];
        if (p?.id) dest.id = textoLeido(p.id, 60);
        (Array.isArray(p?.items) ? p.items : []).forEach((it, k) => {
          const n = Number(it?.n) || k + 1, t = dest.items.find((y) => y.n === n); if (!t) return;
          const v = sinoDe(it?.valor); if (v) t.valor = v;
          const o = textoLeido(it?.obs); if (o) t.obs = o;
        });
      });
      llenos.push(`${leidos.length} pallet(s)`);
    }
    if (s.tipo === 'reproceso') { const v = sinoDe(x.reproceso); if (v) d.reproceso = v === 'si' ? 'Sí' : 'No'; }
    if (s.tipo === 'checklist' && Array.isArray(x[s.id])) {
      let n2 = 0;
      x[s.id].forEach((it, k) => { const n = Number(it?.n) || k + 1, t = d[s.id].find((y) => y.n === n); if (!t) return; const v = sinoDe(it?.valor, true); if (v) { t.valor = v; n2++; } const o = textoLeido(it?.obs); if (o) t.obs = o; });
      if (n2) llenos.push(`${s.titulo} (${n2} ítems)`);
    }
    if (s.tipo === 'lineas' && Array.isArray(x.lineas)) {
      const ls = x.lineas.slice(0, s.max || 40).map((l) => ({ sku: textoLeido(l?.sku, 30), descripcion: textoLeido(l?.descripcion, 120), contado: String(numeroLeido(l?.contado)), sistema: String(numeroLeido(l?.sistema)), trocado: l?.trocado === true || sinoDe(l?.trocado) === 'si', obs: textoLeido(l?.obs, 200) }))
        .filter((l) => l.sku || l.contado !== '');
      if (ls.length) { d.lineas = ls; llenos.push(`${ls.length} línea(s)`); }
    }
    if (s.tipo === 'liberacion') { const v = String(x.liberado ?? '').toLowerCase(); if (/^s[ií]/.test(v)) d.liberado = 'Sí'; else if (/^no/.test(v)) d.liberado = 'No, reproceso'; }
    if (s.tipo === 'area') { const v = textoLeido(x[s.id], 1500); if (v) { d[s.id] = v; llenos.push(s.etiqueta); } }
  }
  return { datos: d, cambios: llenos.length, campos: llenos };
}

return { VERSION_FORMATOS, EMPRESA, NAVES, TURNOS, ESCALA, nivelDeNota, KPIS, ITEMS_PALLET, ITEMS_VEHICULO, TIPOS_NOVEDAD, RESPONSABLES, FORMATOS, formato, datosIniciales, datosEnBlanco, palletVacio, lineaVacia, calcular, validar, htmlImpresion, nombreArchivo, esquemaEscaneo, aplicarEscaneo };
})();
var VERSION_FORMATOS = __formatos.VERSION_FORMATOS;
var EMPRESA = __formatos.EMPRESA;
var NAVES = __formatos.NAVES;
var TURNOS = __formatos.TURNOS;
var ESCALA = __formatos.ESCALA;
var nivelDeNota = __formatos.nivelDeNota;
var KPIS = __formatos.KPIS;
var ITEMS_PALLET = __formatos.ITEMS_PALLET;
var ITEMS_VEHICULO = __formatos.ITEMS_VEHICULO;
var TIPOS_NOVEDAD = __formatos.TIPOS_NOVEDAD;
var RESPONSABLES = __formatos.RESPONSABLES;
var FORMATOS = __formatos.FORMATOS;
var formato = __formatos.formato;
var datosIniciales = __formatos.datosIniciales;
var datosEnBlanco = __formatos.datosEnBlanco;
var palletVacio = __formatos.palletVacio;
var lineaVacia = __formatos.lineaVacia;
var calcular = __formatos.calcular;
var validar = __formatos.validar;
var htmlImpresion = __formatos.htmlImpresion;
var nombreArchivo = __formatos.nombreArchivo;
var esquemaEscaneo = __formatos.esquemaEscaneo;
var aplicarEscaneo = __formatos.aplicarEscaneo;

// ---- movil/js/tablero.js (compartido con la app) ----
var __tablero = (function () {
// Tablero y diagnóstico de las auditorías de despacho (funciones puras: las usan la app y la nube).
// registros: [{ id, auditor_id, formato, fecha 'AAAA-MM-DD', metricas: {...}, tarea_id }]
// auditores: [{ id, nombre, sap, nave, turno, activo }]
// tareas: [{ id, auditor_id, formatos: [], estado, vence, creado }]

const r1 = (x) => Math.round(x * 10) / 10;
const prom = (l) => (l.length ? r1(l.reduce((s, x) => s + x, 0) / l.length) : null);
const hoyCol = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);

const NOMBRES_FORMATO = { f1: 'Evaluación mensual', f2: 'Chequeo en muelle', f3: 'Cargue de vehículo', f4: 'Conteo ciego', f5: 'Reclamo de tienda' };
const METAS = { nota: 3.5, conformidad: 95, exactitud: 99, aptos: 95, tareas: 90 };

function armarTablero({ registros = [], auditores = [], tareas = [] }, { desde = '', hasta = '', nave = '', auditor = '' } = {}) {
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
function diagnosticar(r, auditores, pareto) {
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
function hojasExcel(t, registros = [], auditores = []) {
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
function htmlTablero(t, titulo = 'Tablero de auditorías de despacho') {
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r = t.resumen;
  const cifra = (n, v, u = '') => `<td><div class="n">${v === null || v === undefined || v === '' ? '—' : esc(v) + u}</div><div>${esc(n)}</div></td>`;
  const color = { rojo: '#d62828', amarillo: '#e0a100', verde: '#1f9d55', gris: '#999' };
  const barras = t.pareto.slice(0, 8).map((p) => `<tr><td>${esc(p.item)}</td><td><div style="background:#2f6fdd;height:10px;width:${Math.max(4, Math.round((p.n / (t.pareto[0]?.n || 1)) * 220))}px"></div></td><td>${p.n}</td><td>${p.acumulado}%</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>
body{font-family:Arial,sans-serif;font-size:11px;margin:18px;color:#111}h1{font-size:16px;margin:0}h2{font-size:12px;background:#16324f;color:#fff;padding:4px 8px;margin:12px 0 6px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:4px}th{background:#e9eef4}.k td{text-align:center}.n{font-size:17px;font-weight:bold;color:#16324f}
.alto{color:#b42318}.medio{color:#a05a00}.bien{color:#1f7a44}</style></head><body>
<h1>${esc(titulo)}</h1><div>Jerónimo Martins / Tiendas ARA · Periodo: ${esc(t.periodo.desde || 'inicio')} a ${esc(t.periodo.hasta || 'hoy')}${t.periodo.nave ? ' · ' + esc(t.periodo.nave) : ''}</div>
<h2>Indicadores</h2><table class="k"><tr>${cifra('Formatos', r.registros)}${cifra('Nota mensual promedio', r.notaPromedio)}${cifra('Conformidad muelle', r.conformidad, '%')}${cifra('Exactitud conteo ciego', r.exactitud, '%')}</tr>
<tr>${cifra('Vehículos aptos', r.vehiculosAptos, '%')}${cifra('Reclamos (críticos)', `${r.reclamos} (${r.criticos})`)}${cifra('Reprocesos', r.reprocesos)}${cifra('Cumplimiento de tareas', r.tareasCumplimiento, '%')}</tr></table>
<h2>Diagnóstico</h2><ol>${t.diagnostico.map((x) => `<li class="${x.nivel}"><b>${esc(x.texto)}</b><br>Acción: ${esc(x.accion)}</li>`).join('')}</ol>
<h2>Auditores</h2><table><tr><th></th><th>Auditor</th><th>SAP</th><th>Nave</th><th>Formatos</th><th>Nota</th><th>Conf. %</th><th>Exact. %</th><th>Reclamos</th><th>Tareas pend.</th><th>Alertas</th></tr>
${t.auditores.map((a) => `<tr><td><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${color[a.semaforo]}"></span></td><td>${esc(a.nombre)}</td><td>${esc(a.sap)}</td><td>${esc(a.nave)}</td><td>${a.registros}</td><td>${a.nota ?? ''}</td><td>${a.conformidad ?? ''}</td><td>${a.exactitud ?? ''}</td><td>${a.reclamos}${a.criticos ? ` (${a.criticos} crít.)` : ''}</td><td>${a.tareasPend}${a.tareasVenc ? ` (${a.tareasVenc} venc.)` : ''}</td><td>${esc(a.alertas.join('; '))}</td></tr>`).join('')}</table>
<h2>Pareto de hallazgos</h2><table><tr><th>Hallazgo</th><th></th><th>Veces</th><th>% acum.</th></tr>${barras || '<tr><td colspan="4">Sin hallazgos</td></tr>'}</table>
</body></html>`;
}

return { NOMBRES_FORMATO, METAS, armarTablero, diagnosticar, hojasExcel, htmlTablero };
})();
var NOMBRES_FORMATO = __tablero.NOMBRES_FORMATO;
var METAS = __tablero.METAS;
var armarTablero = __tablero.armarTablero;
var diagnosticar = __tablero.diagnosticar;
var hojasExcel = __tablero.hojasExcel;
var htmlTablero = __tablero.htmlTablero;

// ---- google/nube/Codigo.gs ----
// =====================================================================================
//  NUBE · Seguimiento de Auditorías de Despacho (CEDI Jerónimo Martins / Tiendas ARA)
//  Apps Script publicado como app web: «Ejecutar como: Yo» · «Acceso: Cualquier persona».
//  Guarda todo en el Drive de esta cuenta: libro de datos, carpeta por auditor (PDF de cada
//  formato con nombre y SAP, fotos comprimidas) y la biblioteca del agente Arrego.
//  Nada se borra: los auditores se desactivan, las tareas se cierran.
//
//  Propiedades del script (Configuración del proyecto → Propiedades del script):
//    ADMIN_CLAVE   clave del administrador (si no está, «inicializar» crea una y la muestra en el registro)
//    GEMINI_KEY    llave de Gemini («AQ.…» o «AIza…»)            [opcional, para Arrego con IA]
//    GROQ_KEY      llave de Groq («gsk_…»)                       [opcional, respaldo de la IA]
//    PAGINA_URL    página pública de la app para los enlaces de WhatsApp (se puede poner desde la app)
//    SUBIR_APK     clave para que GitHub suba la APK nueva        [opcional]
// =====================================================================================

var VERSION_NUBE = '1.1.0';
var CARPETA_RAIZ = 'Auditorías de despacho (no borrar)';
var LIBRO = 'Auditorías de despacho - datos (no borrar)';
var TZ = 'America/Bogota';
var PAGINA_POR_DEFECTO = 'https://arregoceslucho.github.io/auditorias-despacho/';

var TABLAS = {
  auditores: ['id', 'nombre', 'sap', 'cedula', 'nave', 'turno', 'telefono', 'token', 'activo', 'carpeta_id', 'creado', 'actualizado', 'correo'],
  tareas: ['id', 'auditor_id', 'formatos', 'titulo', 'nota', 'vence', 'estado', 'hechos', 'creado', 'por', 'actualizado', 'evento_id'],
  registros: ['id', 'tarea_id', 'auditor_id', 'formato', 'fecha', 'resumen', 'metricas', 'datos_id', 'pdf_id', 'pdf_url', 'fotos', 'creado', 'por', 'cliente_id', 'escaneo_id'],
  lecciones: ['fecha', 'quien', 'pregunta', 'respuesta', 'util'],
};

// ---------------------------------------------------------------- arranque
function inicializar() {
  var pr = PropertiesService.getScriptProperties();
  if (!pr.getProperty('SECRETO')) pr.setProperty('SECRETO', Utilities.getUuid() + Utilities.getUuid());
  if (!pr.getProperty('ADMIN_CLAVE')) pr.setProperty('ADMIN_CLAVE', 'AUD-' + aleatorio(4) + '-' + aleatorio(4));
  libro(); carpetaRaiz(); carpetaBiblioteca(true);
  Logger.log('Libro de datos: ' + libro().getUrl());
  Logger.log('Carpeta en Drive: ' + carpetaRaiz().getUrl());
  Logger.log('Clave del administrador: ' + pr.getProperty('ADMIN_CLAVE') + '  (cámbiala en Propiedades del script si quieres)');
  return 'listo';
}

function doGet() {
  return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width"><h3>Nube de Auditorías de Despacho</h3><p>Funcionando (versión ' + VERSION_NUBE + '). Esta dirección la usa la app.</p>')
    .setTitle('Auditorías de despacho');
}

function doPost(e) {
  var b;
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return salida({ error: 'Petición inválida', estado: 400 }); }
  try { return salida(atender(b)); }
  catch (x) { return salida({ error: String(x.message || x), estado: x.estado || 500 }); }
}

// ---------------------------------------------------------------- enrutador
function atender(b) {
  var a = String(b.accion || '');
  if (a === 'ping') return { ok: true, version: VERSION_NUBE, formatos: VERSION_FORMATOS, ia: iaConfigurada() };
  if (a === 'entrar_admin') return entrarAdmin(b);
  if (a === 'apk_subir') return apkSubir(b);
  if (a === 'apk_ultima') return apkUltima();

  // Auditor (con su enlace) o administrador
  var q = quienEs(b);
  if (a === 'yo') return yo(q);
  if (a === 'foto_subir') return fotoSubir(q, b);
  if (a === 'registro_guardar') return conCandado(function () { return registroGuardar(q, b); });
  if (a === 'mis_registros') return { registros: registrosDe(q.auditor ? q.auditor.id : String(b.auditor_id || ''), 60) };
  if (a === 'registro') return registroVer(q, b);
  if (a === 'agente') return agente(q, b);
  if (a === 'escanear') return escanear(q, b);
  if (a === 'biblioteca_estado') return bibliotecaEstado();

  // Solo administrador
  if (!q.admin) throw err('Solo el administrador puede hacer esto', 403);
  if (a === 'auditores') return { auditores: auditoresLista(true) };
  if (a === 'auditor_guardar') return conCandado(function () { return auditorGuardar(b); });
  if (a === 'auditor_enlace') return conCandado(function () { return auditorEnlace(b); });
  if (a === 'tareas') return { tareas: tareasLista(b) };
  if (a === 'tarea_crear') return conCandado(function () { return tareaCrear(b); });
  if (a === 'tarea_estado') return conCandado(function () { return tareaEstado(b); });
  if (a === 'registros') return { registros: registrosLista(b) };
  if (a === 'tablero') return tableroNube(b);
  if (a === 'tablero_pdf') return tableroPdf(b);
  if (a === 'tablero_correo') return tableroCorreo(b);
  if (a === 'tablero_hoja') return tableroHoja(b);
  if (a === 'informe_doc') return informeDoc(b);
  if (a === 'plantillas') return plantillas();
  if (a === 'google') return googleConfig(b);
  if (a === 'exportar') return exportarDatos(b);
  if (a === 'config') return config(b);
  if (a === 'biblioteca_importar') return conCandado(function () { return importarBiblioteca(b.documentos || [], !!b.reemplazar, 'admin'); });
  if (a === 'biblioteca_listar') return { documentos: indiceBiblioteca().documentos.map(function (d) { return { nombre: d.nombre, titulo: d.titulo, bytes: d.bytes, actualizado: d.actualizado }; }) };
  throw err('Acción desconocida: ' + a, 400);
}

// ---------------------------------------------------------------- quién es
function entrarAdmin(b) {
  var pr = PropertiesService.getScriptProperties(), clave = pr.getProperty('ADMIN_CLAVE');
  if (!clave) throw err('La nube no está inicializada: ejecuta «inicializar» en el editor de Apps Script.', 503);
  var c = CacheService.getScriptCache(), k = 'fallos_admin', f = Number(c.get(k) || 0);
  if (f >= 8) throw err('Demasiados intentos. Espera 15 minutos.', 429);
  if (String(b.clave || '').trim() !== clave) { c.put(k, String(f + 1), 900); throw err('Clave incorrecta', 401); }
  var exp = Date.now() + 30 * 864e5;
  return { token: 'adm.' + exp + '.' + firma('adm.' + exp), expira: new Date(exp).toISOString(), pagina: pr.getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO };
}

function quienEs(b) {
  var t = String(b.token || '');
  if (/^adm\.\d+\./.test(t)) {
    var p = t.split('.'), exp = Number(p[1]);
    if (!(exp > Date.now()) || firma('adm.' + p[1]) !== p[2]) throw err('La sesión de administrador venció: vuelve a entrar con la clave.', 401);
    var aud = b.auditor_id ? auditorPorId(String(b.auditor_id)) : null;
    return { admin: true, auditor: aud, nombre: 'Administrador' };
  }
  if (t.length >= 20) {
    var a = auditorPorToken(t);
    if (!a) throw err('Este enlace ya no es válido. Pide uno nuevo al administrador.', 401);
    if (a.activo === false) throw err('Tu perfil está desactivado. Habla con el administrador.', 403);
    return { admin: false, auditor: a, nombre: a.nombre };
  }
  throw err('Falta el enlace o la clave', 401);
}

function yo(q) {
  var a = q.auditor;
  var tareas = a ? tareasLista({ auditor_id: a.id }).filter(function (t) { return t.estado !== 'cerrada'; }) : [];
  return { admin: q.admin, auditor: a ? publico(a) : null, tareas: tareas, registros: a ? registrosDe(a.id, 20) : [],
    pagina: PropertiesService.getScriptProperties().getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO, ia: iaConfigurada(), version: VERSION_NUBE };
}

// ---------------------------------------------------------------- auditores
function auditoresLista(conToken) {
  return tabla('auditores').filas().map(function (a) { a.activo = a.activo !== false && a.activo !== 'false'; return conToken ? a : publico(a); });
}
function publico(a) { return { id: a.id, nombre: a.nombre, sap: a.sap, cedula: a.cedula, nave: a.nave, turno: a.turno, telefono: a.telefono, correo: a.correo || '', activo: a.activo !== false && a.activo !== 'false' }; }
function auditorPorId(id) { return auditoresLista(true).filter(function (a) { return a.id === id; })[0] || null; }
function auditorPorToken(t) {
  var c = CacheService.getScriptCache(), id = c.get('tok_' + t);
  var lista = auditoresLista(true);
  var a = id ? lista.filter(function (x) { return x.id === id && x.token === t; })[0] : null;
  if (!a) a = lista.filter(function (x) { return x.token === t; })[0] || null;
  if (a) c.put('tok_' + t, a.id, 21600);
  return a;
}

function auditorGuardar(b) {
  var t = tabla('auditores'), d = b.auditor || {};
  var nombre = texto(d.nombre, 80).trim(), sap = texto(d.sap, 20).replace(/\D/g, '');
  if (nombre.length < 3) throw err('Escribe el nombre del auditor', 400);
  if (sap.length < 3) throw err('Escribe el código SAP (solo números)', 400);
  var lista = t.filas();
  var repetido = lista.filter(function (x) { return x.sap === sap && x.id !== d.id; })[0];
  if (repetido) throw err('Ya existe un auditor con el SAP ' + sap + ' (' + repetido.nombre + ')', 409);
  var ahora = new Date().toISOString();
  var campos = { nombre: nombre, sap: sap, cedula: texto(d.cedula, 20), nave: texto(d.nave, 20), turno: texto(d.turno, 20),
    telefono: texto(d.telefono, 20).replace(/[^\d+]/g, ''), correo: /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(d.correo || '').trim()) ? String(d.correo).trim().slice(0, 80) : '', activo: d.activo === false ? false : true, actualizado: ahora };
  var a;
  if (d.id) {
    a = lista.filter(function (x) { return x.id === d.id; })[0];
    if (!a) throw err('No encontré ese auditor', 404);
    for (var k in campos) a[k] = campos[k];
    t.actualizar(a);
  } else {
    a = campos; a.id = 'A' + aleatorio(8); a.token = tokenNuevo(); a.creado = ahora;
    t.agregar(a);
  }
  a.carpeta_id = carpetaAuditor(a).getId();
  t.actualizar(a);
  return { auditor: a, enlace: enlaceDe(a) };
}

function auditorEnlace(b) {
  var t = tabla('auditores'), a = t.filas().filter(function (x) { return x.id === String(b.id || ''); })[0];
  if (!a) throw err('No encontré ese auditor', 404);
  if (b.nuevo) { CacheService.getScriptCache().remove('tok_' + a.token); a.token = tokenNuevo(); a.actualizado = new Date().toISOString(); t.actualizar(a); }
  return { auditor: a, enlace: enlaceDe(a) };
}
function enlaceDe(a) {
  var p = PropertiesService.getScriptProperties().getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO;
  return p ? p.replace(/#.*$/, '') + '#a=' + a.token : '';
}

// ---------------------------------------------------------------- tareas
function tareasLista(b) {
  var l = tabla('tareas').filas().map(function (t) { t.formatos = json(t.formatos, []); t.hechos = json(t.hechos, {}); return t; });
  if (b && b.auditor_id) l = l.filter(function (t) { return t.auditor_id === b.auditor_id; });
  if (b && b.estado) l = l.filter(function (t) { return t.estado === b.estado; });
  return l.sort(function (x, y) { return String(y.creado).localeCompare(String(x.creado)); }).slice(0, 500);
}

function tareaCrear(b) {
  var ids = Array.isArray(b.auditores) ? b.auditores : [];
  var fs = (Array.isArray(b.formatos) ? b.formatos : []).filter(function (f) { return !!formato(f); });
  if (!ids.length) throw err('Elige al menos un auditor', 400);
  if (!fs.length) throw err('Elige al menos un formato', 400);
  var lista = auditoresLista(true), t = tabla('tareas'), ahora = new Date().toISOString(), creadas = [];
  ids.forEach(function (id) {
    var a = lista.filter(function (x) { return x.id === id && x.activo; })[0];
    if (!a) return;
    var tarea = { id: 'T' + aleatorio(8), auditor_id: a.id, formatos: JSON.stringify(fs), titulo: texto(b.titulo, 100) || 'Formatos de auditoría', nota: texto(b.nota, 500),
      vence: /^\d{4}-\d{2}-\d{2}$/.test(String(b.vence || '')) ? b.vence : '', estado: 'pendiente', hechos: '{}', creado: ahora, por: 'admin', actualizado: ahora };
    tarea.formatos = fs;
    var aviso = '';
    if (b.calendario !== false) { try { tarea.evento_id = eventoTarea(tarea, a, !!b.invitar); } catch (x) { aviso = 'Calendar: ' + x.message; } }
    tarea.formatos = JSON.stringify(fs);
    t.agregar(tarea);
    tarea.formatos = fs; tarea.hechos = {}; if (aviso) tarea.aviso = aviso;
    creadas.push({ tarea: tarea, auditor: publico(a), enlace: enlaceDe(a), telefono: a.telefono });
  });
  if (!creadas.length) throw err('Ninguno de los auditores elegidos está activo', 400);
  return { creadas: creadas };
}

function tareaEstado(b) {
  var t = tabla('tareas'), x = t.filas().filter(function (y) { return y.id === String(b.id || ''); })[0];
  if (!x) throw err('No encontré esa tarea', 404);
  if (['pendiente', 'en curso', 'completa', 'cerrada'].indexOf(b.estado) < 0) throw err('Estado inválido', 400);
  x.estado = b.estado; x.actualizado = new Date().toISOString(); t.actualizar(x);
  eventoMarcar(x, b.estado);
  return { ok: true };
}

// ---------------------------------------------------------------- utilidades
function config(b) {
  var pr = PropertiesService.getScriptProperties();
  if (b.pagina !== undefined) {
    var p = String(b.pagina || '').trim();
    if (p && !/^https:\/\/[\w.-]+\.[a-z]{2,}(\/[\w.\-\/]*)?$/i.test(p)) throw err('La página debe ser una dirección https://', 400);
    pr.setProperty('PAGINA_URL', p);
  }
  return { pagina: pr.getProperty('PAGINA_URL') || PAGINA_POR_DEFECTO, ia: iaConfigurada(), google: ajustesGoogle(), libro: libro().getUrl(), carpeta: carpetaRaiz().getUrl(), biblioteca: bibliotecaEstado() };
}
function iaConfigurada() { var pr = PropertiesService.getScriptProperties(); return { gemini: !!pr.getProperty('GEMINI_KEY'), groq: !!(pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY')) }; }

function firma(t) {
  var s = PropertiesService.getScriptProperties().getProperty('SECRETO');
  if (!s) throw err('La nube no está inicializada: ejecuta «inicializar».', 503);
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(t, s)).replace(/=+$/, '').slice(0, 32);
}
function aleatorio(n) {
  var letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now()), s = '';
  for (var i = 0; i < n; i++) s += letras.charAt(((b[i] + 256) % 256) % letras.length);
  return s;
}
function tokenNuevo() { return Utilities.base64EncodeWebSafe(Utilities.getUuid() + Utilities.getUuid()).replace(/[=_-]+/g, '').slice(0, 32); }
function conCandado(f) { var l = LockService.getScriptLock(); l.waitLock(25000); try { return f(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function texto(v, max) { return String(v === undefined || v === null ? '' : v).slice(0, max || 120); }
function json(v, def) { if (v && typeof v === 'object') return v; try { return JSON.parse(v); } catch (x) { return def; } }
function err(m, estado) { var e = new Error(m); e.estado = estado; return e; }
function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function hoyCol() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

// ---------------------------------------------------------------- libro y tablas
function libro() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('LIBRO_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (x) { /* se crea de nuevo */ } }
  var l = SpreadsheetApp.create(LIBRO);
  pr.setProperty('LIBRO_ID', l.getId());
  try { DriveApp.getFileById(l.getId()).moveTo(carpetaRaiz()); } catch (x) { /* queda en Mi unidad */ }
  return l;
}

function tabla(nombre) {
  var cols = TABLAS[nombre], l = libro(), h = l.getSheetByName(nombre);
  if (!h) { h = l.insertSheet(nombre); h.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold'); h.setFrozenRows(1); }
  else if (h.getLastColumn() < cols.length) h.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold'); // columnas nuevas de una versión nueva
  function aFila(o) { return cols.map(function (c) { var v = o[c]; if (v === undefined || v === null) return ''; if (typeof v === 'object') return JSON.stringify(v); return v; }); }
  return {
    filas: function () {
      var n = h.getLastRow();
      if (n < 2) return [];
      return h.getRange(2, 1, n - 1, cols.length).getValues().map(function (f, i) {
        var o = { _fila: i + 2 };
        cols.forEach(function (c, j) { o[c] = f[j] instanceof Date ? f[j].toISOString() : f[j]; });
        if (o.activo === 'false' || o.activo === false) o.activo = false;
        return o;
      }).filter(function (o) { return o.id || o.fecha; });
    },
    agregar: function (o) { h.getRange(h.getLastRow() + 1, 1, 1, cols.length).setValues([aFila(o)]); },
    actualizar: function (o) {
      var fila = o._fila;
      if (!fila) { var x = this.filas().filter(function (y) { return y.id === o.id; })[0]; fila = x && x._fila; }
      if (!fila) throw err('Fila no encontrada', 500);
      h.getRange(fila, 1, 1, cols.length).setValues([aFila(o)]);
    },
  };
}

// ---------------------------------------------------------------- carpetas
function carpetaRaiz() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* se busca o se crea */ } }
  var it = DriveApp.getFoldersByName(CARPETA_RAIZ);
  var c = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_RAIZ);
  pr.setProperty('CARPETA_ID', c.getId());
  return c;
}
function subcarpeta(padre, nombre) { var it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : padre.createFolder(nombre); }
function carpetaAuditor(a) {
  if (a.carpeta_id) { try { return DriveApp.getFolderById(a.carpeta_id); } catch (x) { /* se crea */ } }
  var nombre = String(a.sap) + ' - ' + String(a.nombre).replace(/[\\\/:*?"<>|]+/g, ' ').trim();
  return subcarpeta(subcarpeta(carpetaRaiz(), 'Auditores'), nombre);
}

// ---- google/nube/Agente.gs ----
// =====================================================================================
//  ARREGO · Senior en auditoría de despacho, inventarios, redacción, informes y diagnóstico.
//  Responde con los DATOS REALES de la nube (tablero, auditores, hallazgos, reclamos) y con la
//  biblioteca en Drive (la suya + la de THEMENDO). Con GEMINI_KEY y/o GROQ_KEY redacta con IA;
//  sin llaves igual responde con el diagnóstico por reglas y los trozos de la biblioteca.
//  Tareas complejas: diagnóstico del equipo, informe de un auditor, plan de acción, correo,
//  retroalimentación, análisis de reclamos. Las hace en pasos: junta datos → analiza → redacta.
// =====================================================================================

var INSTRUCCIONES_ARREGO = [
  'Eres ARREGO, auditor senior de despacho del CEDI de Jerónimo Martins / Tiendas ARA (Colombia).',
  'Eres experto en auditoría de despacho y cargue, inventarios, conteo ciego, FEFO, conformación de pallets, cadena de frío, causa raíz, redacción de informes y correos, diagnóstico con indicadores y planes de acción.',
  'Respondes en español de Colombia, claro, profesional y práctico. Usa viñetas y números cuando ayudan.',
  'Reglas: 1) Usa SOLO los DATOS DE LA NUBE y los FRAGMENTOS DE LA BIBLIOTECA que te dan. Si un número no está, no lo inventes: di qué dato falta.',
  '2) Los procedimientos internos de la compañía mandan; si no están en los datos, no los inventes.',
  '3) Hallazgos con evidencia, sin culpables: se corrige el proceso. Cada acción con responsable y fecha.',
  '4) Propones, no ejecutas: las decisiones las toma el administrador o el supervisor.',
  '5) Si falta un dato clave para la tarea, haz UNA pregunta corta al final.',
  '6) Si usaste la biblioteca, al final pon «Fuente: …» con el documento.',
].join('\n');

var TAREAS_ARREGO = {
  diagnostico: { titulo: 'Diagnóstico del equipo', pedido: 'Haz el DIAGNÓSTICO del periodo: 1) resumen ejecutivo en 3 líneas; 2) qué está bien; 3) problemas en orden de impacto (con cifras); 4) causas probables; 5) plan de acción de 5 puntos con responsable sugerido y plazo; 6) qué medir la próxima semana.', max: 1400 },
  informe_auditor: { titulo: 'Informe de un auditor', pedido: 'Redacta el INFORME DE DESEMPEÑO del auditor indicado: datos del periodo, fortalezas, oportunidades con evidencia (cifras y hallazgos), compromisos y plan de mejora individual con fechas, y cómo dar la retroalimentación en piso.', max: 1400 },
  plan_accion: { titulo: 'Plan de acción', pedido: 'Arma un PLAN DE ACCIÓN en tabla de texto (Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide) para los 3 a 6 problemas más importantes del periodo.', max: 1200 },
  correo: { titulo: 'Correo', pedido: 'Redacta un CORREO profesional (asunto, saludo, primera línea con el mensaje, datos, petición clara con fecha, cierre) sobre lo que pide el usuario, con las cifras del periodo.', max: 900 },
  reclamos: { titulo: 'Análisis de reclamos', pedido: 'Analiza los RECLAMOS DE TIENDA del periodo: tipos, críticos, abiertos, auditores y causas que se repiten; propone causa raíz probable (5 porqués) y acciones para que no se repitan.', max: 1200 },
  retroalimentacion: { titulo: 'Retroalimentación', pedido: 'Prepara la RETROALIMENTACIÓN EN PISO para el auditor indicado: qué reconocer, qué corregir (con evidencia), compromisos concretos y cuándo se vuelve a verificar. Tono respetuoso y directo.', max: 900 },
  pregunta: { titulo: 'Pregunta', pedido: 'Responde la pregunta del usuario.', max: 900 },
};

function detectarTarea(m) {
  var t = String(m || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/diagnost|como vamos|como va el equipo|estado general/.test(t)) return 'diagnostico';
  if (/informe|reporte/.test(t) && /auditor|de [a-z]+ [a-z]+|sap/.test(t)) return 'informe_auditor';
  if (/plan de accion|plan de mejora/.test(t)) return 'plan_accion';
  if (/correo|email|mensaje para/.test(t)) return 'correo';
  if (/reclamo|novedad de tienda/.test(t)) return 'reclamos';
  if (/retroaliment|feedback/.test(t)) return 'retroalimentacion';
  return 'pregunta';
}

function agente(q, b) {
  var mensaje = String(b.mensaje || '').trim().slice(0, 1500);
  if (mensaje.length < 2) throw err('Escribe la pregunta o la tarea', 400);
  limitarAgente(q);
  var tipo = TAREAS_ARREGO[b.tarea] ? b.tarea : detectarTarea(mensaje);
  if (!q.admin && tipo !== 'pregunta' && tipo !== 'correo') tipo = 'pregunta'; // el auditor no ve datos del equipo
  var pasos = [];

  // Paso 1: juntar los datos
  var hechos = '', tablero = null;
  if (q.admin) {
    var d = datosTablero();
    var desde = /^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || '')) ? b.desde : Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
    var aud = b.auditor_id ? String(b.auditor_id) : buscarAuditorEn(mensaje, d.auditores);
    tablero = armarTablero(d, { desde: desde, hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: (tipo === 'informe_auditor' || tipo === 'retroalimentacion') ? aud : '' });
    hechos = hechosDe(tablero, d, aud);
    pasos.push('Datos: ' + tablero.resumen.registros + ' formatos y ' + tablero.auditores.length + ' auditores del ' + desde + ' a hoy' + (aud ? ' (enfocado en un auditor)' : ''));
  } else if (q.auditor) {
    var mios = registrosDe(q.auditor.id, 40);
    var t2 = armarTablero({ registros: mios, auditores: [q.auditor], tareas: tareasLista({ auditor_id: q.auditor.id }) }, {});
    hechos = 'Auditor: ' + q.auditor.nombre + ' (SAP ' + q.auditor.sap + ')\n' + hechosDe(t2, { registros: mios, auditores: [q.auditor] }, q.auditor.id);
    pasos.push('Tus datos: ' + mios.length + ' formatos');
  }

  // Paso 2: buscar en la biblioteca
  var consulta = mensaje + ' ' + (tipo === 'pregunta' ? '' : TAREAS_ARREGO[tipo].titulo + ' auditoría despacho');
  var trozos = buscarBiblioteca(consulta, tipo === 'pregunta' ? 3 : 4);
  pasos.push('Biblioteca: ' + (trozos.length ? trozos.map(function (x) { return x.titulo; }).filter(function (v, i, l) { return l.indexOf(v) === i; }).join(' · ') : 'sin fragmentos pertinentes'));

  // Paso 3: redactar (IA) o responder con reglas
  var historial = (Array.isArray(b.historial) ? b.historial.slice(-8) : []).map(function (m) { return { de: m && m.de === 'agente' ? 'agente' : 'yo', texto: String((m && m.texto) || '').slice(0, 800) }; });
  var contexto = 'TAREA: ' + TAREAS_ARREGO[tipo].pedido + '\n\nDATOS DE LA NUBE (reales):\n' + (hechos || '(sin datos)') +
    '\n\nFRAGMENTOS DE LA BIBLIOTECA:\n' + (trozos.length ? trozos.map(function (t) { return '[' + t.titulo + ' › ' + t.seccion + ']\n' + t.texto; }).join('\n\n') : '(ninguno)');
  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  var errores = [], texto2 = '', modelo = '';
  if (gk) { try { texto2 = llamarGemini(gk, pr.getProperty('GEMINI_MODELO'), contexto, historial, mensaje, TAREAS_ARREGO[tipo].max); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
  if (!texto2 && qk) { try { texto2 = llamarGroq(qk, pr.getProperty('GROQ_MODELO'), contexto, historial, mensaje, TAREAS_ARREGO[tipo].max); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
  if (!texto2) {
    texto2 = sinIA(tipo, tablero, trozos, mensaje);
    modelo = gk || qk ? 'reglas (la IA no respondió: ' + errores.join(' · ').slice(0, 120) + ')' : 'reglas (sin llaves de IA en la nube)';
  }
  pasos.push('Redacción: ' + modelo);
  guardarLeccion(q, mensaje, texto2);
  return { texto: texto2, tarea: tipo, titulo: TAREAS_ARREGO[tipo].titulo, pasos: pasos, modelo: modelo, fuentes: trozos.map(function (t) { return t.titulo + ' › ' + t.seccion; }),
    diagnostico: tablero ? tablero.diagnostico : null };
}

function buscarAuditorEn(m, auditores) {
  var t = String(m || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  var sap = (t.match(/\b\d{4,10}\b/) || [])[0];
  var a = auditores.filter(function (x) { return (sap && String(x.sap) === sap) || (x.nombre && t.indexOf(String(x.nombre).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(' ')[0]) >= 0 && String(x.nombre).length > 2); })[0];
  return a ? a.id : '';
}

function hechosDe(t, d, aid) {
  var r = t.resumen, l = [];
  l.push('Periodo: ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || 'hoy') + (t.periodo.nave ? ' · nave ' + t.periodo.nave : ''));
  l.push('Formatos registrados: ' + r.registros + ' (' + Object.keys(r.porFormato).map(function (k) { return (NOMBRES_FORMATO[k] || k) + ' ' + r.porFormato[k]; }).join(', ') + ')');
  if (r.notaPromedio !== null) l.push('Nota promedio evaluación mensual: ' + r.notaPromedio + ' / 5');
  if (r.conformidad !== null) l.push('Conformidad en muelle: ' + r.conformidad + '% en ' + r.pallets + ' pallets; reprocesos: ' + r.reprocesos);
  if (r.exactitud !== null) l.push('Exactitud por conteo ciego: ' + r.exactitud + '% en ' + r.lineas + ' líneas');
  if (r.vehiculosAptos !== null) l.push('Vehículos aptos: ' + r.vehiculosAptos + '% de ' + r.vehiculos);
  l.push('Reclamos de tienda: ' + r.reclamos + ' (críticos ' + r.criticos + ', abiertos ' + r.abiertos + ')' + (Object.keys(r.tiposReclamo).length ? ' · tipos: ' + Object.keys(r.tiposReclamo).map(function (k) { return k + ' ' + r.tiposReclamo[k]; }).join(', ') : ''));
  if (r.tareas) l.push('Tareas asignadas: ' + r.tareas + ', cumplimiento ' + r.tareasCumplimiento + '%, vencidas ' + r.tareasVencidas);
  l.push('Auditores:');
  t.auditores.slice(0, 25).forEach(function (a) {
    l.push('- ' + a.nombre + ' (SAP ' + a.sap + ', ' + (a.nave || 'sin nave') + '): ' + a.registros + ' formatos; nota ' + (a.nota === null ? '—' : a.nota) + '; conformidad ' + (a.conformidad === null ? '—' : a.conformidad + '%') +
      '; exactitud ' + (a.exactitud === null ? '—' : a.exactitud + '%') + '; reclamos ' + a.reclamos + ' (críticos ' + a.criticos + '); tareas pendientes ' + a.tareasPend + '; semáforo ' + a.semaforo + (a.alertas.length ? ' (' + a.alertas.join(', ') + ')' : ''));
  });
  if (t.pareto.length) l.push('Pareto de hallazgos: ' + t.pareto.slice(0, 8).map(function (p) { return p.item + ' ' + p.n; }).join('; '));
  if (aid) {
    var mios = (d.registros || []).filter(function (x) { return x.auditor_id === aid; }).slice(0, 12);
    if (mios.length) {
      l.push('Últimos formatos del auditor:');
      mios.forEach(function (x) { l.push('- ' + x.fecha + ' ' + (NOMBRES_FORMATO[x.formato] || x.formato) + ': ' + x.resumen + ((x.metricas.hallazgos || []).length ? ' · hallazgos: ' + x.metricas.hallazgos.slice(0, 3).map(function (h) { return h.item + (h.texto ? ' (' + h.texto + ')' : ''); }).join('; ') : '')); });
    }
  }
  l.push('Diagnóstico por reglas: ' + t.diagnostico.map(function (x) { return '[' + x.nivel + '] ' + x.texto; }).join(' | '));
  return l.join('\n').slice(0, 9000);
}

function sinIA(tipo, t, trozos, mensaje) {
  var l = [];
  if (t && tipo !== 'pregunta' && tipo !== 'correo') {
    l.push(TAREAS_ARREGO[tipo].titulo + ' (por reglas, sin IA):');
    t.diagnostico.forEach(function (x, i) { l.push((i + 1) + '. ' + x.texto + '\n   Acción: ' + x.accion); });
  }
  if (trozos.length) {
    l.push((l.length ? '\n' : '') + 'De la biblioteca (' + trozos[0].titulo + ' › ' + trozos[0].seccion + '):');
    l.push(trozos[0].texto);
  }
  if (!l.length) l.push('No encontré información sobre eso en la biblioteca. Si la administración pega las llaves de IA (Gemini o Groq) en la nube, puedo redactar respuestas completas.');
  return l.join('\n');
}

function limitarAgente(q) {
  var c = CacheService.getScriptCache(), quien = q.admin ? 'admin' : (q.auditor ? q.auditor.id : 'x');
  var k = 'ia_' + quien + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd'), n = Number(c.get(k) || 0);
  var tope = q.admin ? 200 : 40;
  if (n >= tope) throw err('Se acabó el cupo de hoy para el agente (' + tope + ' consultas). Mañana se renueva.', 429);
  c.put(k, String(n + 1), 86400);
}

function guardarLeccion(q, pregunta, respuesta) {
  try { tabla('lecciones').agregar({ fecha: new Date().toISOString(), quien: q.admin ? 'admin' : (q.auditor ? q.auditor.sap : ''), pregunta: texto(pregunta, 500), respuesta: texto(respuesta, 2000), util: '' }); } catch (x) { /* no frena la respuesta */ }
}

// ---------------------------------------------------------------- proveedores de IA
function modeloGemini(clave, fijo) {
  if (fijo) return fijo;
  var c = CacheService.getScriptCache(), m = c.get('gemini_modelo');
  if (m) return m;
  m = 'gemini-2.5-flash';
  try {
    var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': clave }, muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      var lista = (JSON.parse(r.getContentText()).models || []).map(function (x) { return String(x.name || '').replace('models/', ''); })
        .filter(function (n) { return /^gemini-\d+(\.\d+)?-flash$/.test(n); });
      lista.sort(function (a, b) { return parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]); });
      if (lista.length) m = lista[0];
    }
  } catch (x) { /* se queda con el de siempre */ }
  c.put('gemini_modelo', m, 86400);
  return m;
}

function llamarGemini(clave, fijo, contexto, historial, pregunta, max) {
  var contenidos = historial.map(function (m) { return { role: m.de === 'agente' ? 'model' : 'user', parts: [{ text: m.texto }] }; });
  contenidos.push({ role: 'user', parts: [{ text: contexto + '\n\nPEDIDO DEL USUARIO: ' + pregunta }] });
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modeloGemini(clave, fijo) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': clave },
    payload: JSON.stringify({ systemInstruction: { parts: [{ text: INSTRUCCIONES_ARREGO }] }, contents: contenidos, generationConfig: { temperature: 0.3, maxOutputTokens: max || 900 } }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Gemini agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var c = (JSON.parse(r.getContentText()).candidates || [])[0];
  var t = c && c.content && (c.content.parts || []).map(function (p) { return p.text || ''; }).join('').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

function llamarGroq(clave, fijo, contexto, historial, pregunta, max) {
  var msgs = [{ role: 'system', content: INSTRUCCIONES_ARREGO }].concat(historial.map(function (m) { return { role: m.de === 'agente' ? 'assistant' : 'user', content: m.texto }; }));
  msgs.push({ role: 'user', content: contexto + '\n\nPEDIDO DEL USUARIO: ' + pregunta });
  var r = UrlFetchApp.fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + clave },
    payload: JSON.stringify({ model: fijo || 'llama-3.3-70b-versatile', messages: msgs, temperature: 0.3, max_tokens: max || 900 }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Groq agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var m = ((JSON.parse(r.getContentText()).choices || [])[0] || {}).message;
  var t = m && String(m.content || '').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

// ---- google/nube/Biblioteca.gs ----
// Biblioteca del agente Arrego en Drive (documentos .md partidos en trozos para buscar). Misma lógica que Paletizado 3D.

var CARPETA_BIB = 'Arrego - biblioteca (no borrar)';
var TROZO_MAX = 900;

function carpetaBiblioteca(crear) {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('BIB_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* la movieron o la borraron: se busca o se crea */ } }
  var it = DriveApp.getFoldersByName(CARPETA_BIB);
  var c = it.hasNext() ? it.next() : (crear ? DriveApp.createFolder(CARPETA_BIB) : null);
  if (c) pr.setProperty('BIB_CARPETA_ID', c.getId());
  return c;
}

function nombreDoc(n) {
  var x = String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.md$/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  if (x.length < 3) throw err('Nombre de documento inválido', 400);
  return x + '.md';
}

// Trozos: cada sección ## (o ###) es un trozo; los largos se parten por párrafos.
function trozosDe(nombre, contenido) {
  var titulo = (String(contenido).match(/^# (.+)$/m) || [null, nombre])[1].replace(/^Biblioteca:\s*/, '').trim();
  var partes = String(contenido).split(/\n(?=#{2,3} )/), out = [];
  partes.forEach(function (p) {
    var cab = (p.match(/^#{1,3} (.+)$/m) || [null, titulo])[1].trim();
    var cuerpo = p.replace(/^#{1,3} .+$/m, '').trim();
    if (cuerpo.length < 20) return;
    var acum = '';
    cuerpo.split(/\n\s*\n/).forEach(function (par) {
      if ((acum + '\n\n' + par).length > TROZO_MAX && acum) { out.push({ doc: nombre, titulo: titulo, seccion: cab, texto: acum.trim() }); acum = ''; }
      acum += (acum ? '\n\n' : '') + par.slice(0, TROZO_MAX);
    });
    if (acum.trim()) out.push({ doc: nombre, titulo: titulo, seccion: cab, texto: acum.trim() });
  });
  return { titulo: titulo, trozos: out };
}

function importarBiblioteca(docs, reemplazar, por) {
  var c = carpetaBiblioteca(true), ind = indiceBiblioteca(), porNombre = {}, n = 0, saltados = 0;
  ind.documentos.forEach(function (d) { porNombre[d.nombre] = d; });
  docs.forEach(function (d) {
    var nombre = nombreDoc(d && d.nombre), contenido = String((d && d.contenido) || '');
    if (contenido.length < 20) throw err('El documento ' + nombre + ' está vacío', 400);
    if (contenido.length > 200000) throw err('El documento ' + nombre + ' pasa de 200 KB: pártelo', 400);
    if (/AKfycb|AIza[0-9A-Za-z_-]{20}|gsk_[0-9A-Za-z]{20}|sb_secret_/.test(contenido)) throw err('El documento ' + nombre + ' parece traer una clave: no se guarda', 400);
    var previo = porNombre[nombre];
    if (previo && !reemplazar) { saltados++; return; }
    var archivo = null;
    var it = c.getFilesByName(nombre);
    if (it.hasNext()) { archivo = it.next(); archivo.setContent(contenido); }
    else archivo = c.createFile(nombre, contenido, 'text/markdown');
    var t = trozosDe(nombre, contenido);
    porNombre[nombre] = { nombre: nombre, id: archivo.getId(), titulo: t.titulo, bytes: contenido.length, actualizado: new Date().toISOString(), por: por || '', trozos: t.trozos };
    n++;
  });
  var nuevo = { version: 1, actualizado: new Date().toISOString(), documentos: Object.keys(porNombre).sort().map(function (k) { return porNombre[k]; }) };
  guardarIndice(nuevo);
  return { ok: true, guardados: n, saltados: saltados, documentos: nuevo.documentos.length, carpeta: c.getUrl() };
}

function guardarIndice(ind) {
  var c = carpetaBiblioteca(true), json = JSON.stringify(ind);
  var it = c.getFilesByName('indice.json');
  if (it.hasNext()) it.next().setContent(json); else c.createFile('indice.json', json, 'application/json');
  ponerEnCache('bib_indice', json);
}

function indiceBiblioteca() {
  var j = sacarDeCache('bib_indice');
  if (!j) {
    var c = carpetaBiblioteca(false);
    if (!c) return { version: 1, documentos: [] };
    var it = c.getFilesByName('indice.json');
    if (!it.hasNext()) return { version: 1, documentos: [] };
    j = it.next().getBlob().getDataAsString();
    ponerEnCache('bib_indice', j);
  }
  try { return JSON.parse(j); } catch (x) { return { version: 1, documentos: [] }; }
}

function leerDocumento(nombre) {
  var n = nombreDoc(nombre), d = indiceBiblioteca().documentos.filter(function (x) { return x.nombre === n; })[0];
  if (!d) throw err('No encontré ese documento en la biblioteca', 404);
  return { nombre: n, contenido: DriveApp.getFileById(d.id).getBlob().getDataAsString() };
}

function bibliotecaEstado() {
  var ind = indiceBiblioteca(), c = carpetaBiblioteca(false);
  return { documentos: ind.documentos.length, trozos: ind.documentos.reduce(function (s, d) { return s + (d.trozos || []).length; }, 0), actualizado: ind.actualizado || null,
    carpeta: c ? c.getUrl() : null, ia: iaConfigurada() };
}

var VACIAS_BIB = { como: 1, para: 1, que: 1, cual: 1, cuales: 1, donde: 1, cuando: 1, porque: 1, por: 1, una: 1, uno: 1, las: 1, los: 1, del: 1, con: 1, sin: 1, este: 1, esta: 1, esto: 1, hay: 1, hago: 1, puedo: 1, debo: 1, tiene: 1, tengo: 1, quiero: 1, sobre: 1, mas: 1, muy: 1, el: 1, la: 1, de: 1, en: 1, se: 1, me: 1, es: 1, un: 1, al: 1, lo: 1, le: 1, su: 1 };
function palabrasBib(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/)
    .filter(function (w) { return w.length >= 3 && !VACIAS_BIB[w]; })
    .map(function (w) { return w.length > 4 ? w.replace(/(ando|iendo|aron|ar|er|ir|as|es|os|a|o|e|s)$/, '').slice(0, 6) : w; });
}

function buscarBiblioteca(consulta, max) {
  var q = palabrasBib(consulta);
  if (!q.length) return [];
  var res = [];
  indiceBiblioteca().documentos.forEach(function (d) {
    (d.trozos || []).forEach(function (t) {
      var cab = palabrasBib(t.titulo + ' ' + t.seccion), cuerpo = {}, p = 0;
      palabrasBib(t.texto).forEach(function (w) { cuerpo[w] = (cuerpo[w] || 0) + 1; });
      q.forEach(function (w) { if (cab.indexOf(w) >= 0) p += 3; if (cuerpo[w]) p += 1 + Math.min(2, cuerpo[w] - 1) * 0.25; });
      if (p >= 2) res.push({ p: p, doc: t.doc, titulo: t.titulo, seccion: t.seccion, texto: t.texto });
    });
  });
  res.sort(function (a, c) { return c.p - a.p; });
  return res.slice(0, max || 3).map(function (r) { return { doc: r.doc, titulo: r.titulo, seccion: r.seccion, texto: r.texto, puntos: Math.round(r.p * 10) / 10 }; });
}

// Caché en trozos de 90 KB (CacheService guarda hasta 100 KB por clave), 6 horas.
function ponerEnCache(clave, texto) {
  var c = CacheService.getScriptCache(), partes = Math.ceil(texto.length / 90000), o = {};
  for (var i = 0; i < partes; i++) o[clave + '_' + i] = texto.slice(i * 90000, (i + 1) * 90000);
  o[clave + '_n'] = String(partes);
  try { c.putAll(o, 21600); } catch (x) { /* si no cabe, se lee de Drive */ }
}
function sacarDeCache(clave) {
  var c = CacheService.getScriptCache(), n = Number(c.get(clave + '_n') || 0);
  if (!n) return null;
  var ks = []; for (var i = 0; i < n; i++) ks.push(clave + '_' + i);
  var v = c.getAll(ks), s = '';
  for (var j = 0; j < n; j++) { if (v[ks[j]] === undefined || v[ks[j]] === null) return null; s += v[ks[j]]; }
  return s;
}


// ---- google/nube/Escaner.gs ----
// Escáner: la foto de un formato en papel (ya "virtualizada" por la app: recortada a 1600 px, gris y con contraste)
// se guarda en Drive y la IA la lee (Gemini con imagen; si falla, Groq con un modelo de visión).
// La app muestra lo leído para que la persona lo revise antes de enviar. Nunca se guarda un registro solo con la IA.

var MAX_ESCANEO = 2500000; // 2,5 MB
var MODELO_VISION_GROQ = 'meta-llama/llama-4-scout-17b-16e-instruct';

function escanear(q, b) {
  var b64 = String(b.base64 || '').replace(/^data:[^,]+,/, '');
  if (b64.length < 2000) throw err('Falta la foto del formato', 400);
  var bytes = Utilities.base64Decode(b64);
  if (bytes.length > MAX_ESCANEO) throw err('La foto es muy grande (máx. 2,5 MB)', 413);
  limitarAgente(q);
  var fid = formato(String(b.formato || '')) ? String(b.formato) : '';

  // 1) Guardar la imagen en Drive (carpeta del auditor › mes › Escaneos, o Escaneos general)
  var carpeta = q.auditor ? subcarpeta(subcarpeta(carpetaAuditor(q.auditor), mesDe(hoyCol())), 'Escaneos') : subcarpeta(carpetaRaiz(), 'Escaneos');
  var nombre = 'Escaneo ' + (fid || 'formato') + ' ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmmss') + '.jpg';
  var archivo = carpeta.createFile(Utilities.newBlob(bytes, 'image/jpeg', nombre));

  // 2) Leer con IA
  var instrucciones = [
    'Eres Arrego, auditor senior de despacho del CEDI Jerónimo Martins / Tiendas ARA.',
    'Te paso la FOTO de un formato de auditoría en papel, llenado a mano o impreso. Tu trabajo es transcribirlo a JSON, sin inventar.',
    fid ? 'El formato es "' + fid + '".' : 'Primero identifica cuál de los formatos es (por el título "FORMATO 1..5" o por su contenido).',
    'Reglas:',
    '- Copia exactamente lo que está escrito. Si algo no se lee o está vacío, NO lo pongas.',
    '- Casillas: una X, chulo o marca en la columna "Cumple"/"Sí" = "si"; en "No" = "no"; en "N/A" = "na".',
    '- Fechas en formato AAAA-MM-DD (en Colombia se escribe día/mes/año).',
    '- Números sin unidades (99,6 % → 99.6).',
    '- No incluyas nombre del auditor, SAP ni firmas: eso lo pone la app.',
    '- En "dudas" anota lo que no se lee bien o es ambiguo, para que la persona lo revise.',
    'Devuelve SOLO este JSON: {"formato": "f1".."f5", "confianza": número de 0 a 1, "datos": { ...campos del formato... }, "dudas": ["..."]}',
    '',
    'CAMPOS DE CADA FORMATO:',
    esquemaEscaneo(fid),
  ].join('\n');

  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  if (!gk && !qk) return { foto_id: archivo.getId(), formato: fid, datos: {}, cambios: 0, dudas: ['La nube no tiene llaves de IA: la foto quedó adjunta, pero hay que llenar el formato a mano.'], modelo: 'sin IA' };
  var errores = [], crudo = '', modelo = '';
  if (gk) { try { crudo = visionGemini(gk, pr.getProperty('GEMINI_MODELO'), b64, instrucciones); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
  if (!crudo && qk) { try { crudo = visionGroq(qk, pr.getProperty('GROQ_VISION') || MODELO_VISION_GROQ, b64, instrucciones); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
  if (!crudo) return { foto_id: archivo.getId(), formato: fid, datos: {}, cambios: 0, dudas: ['La IA no pudo leer la foto ahora (' + errores.join(' · ').slice(0, 160) + '). La foto quedó adjunta.'], modelo: 'sin respuesta' };

  var r = jsonDeTexto(crudo);
  var fLeido = fid || (formato(String(r.formato || '')) ? String(r.formato) : '');
  if (!fLeido) return { foto_id: archivo.getId(), formato: '', datos: {}, cambios: 0, dudas: ['No reconocí qué formato es. Elige el formato y vuelve a escanear.'], modelo: modelo };
  // Se valida todo lo leído con las mismas reglas de la app
  var base = datosIniciales(fLeido, q.auditor || {});
  var ap = aplicarEscaneo(fLeido, base, r.datos || {});
  var dudas = (Array.isArray(r.dudas) ? r.dudas : []).map(function (x) { return texto(x, 200); }).slice(0, 12);
  return { foto_id: archivo.getId(), formato: fLeido, leido: r.datos || {}, cambios: ap.cambios, campos: ap.campos, dudas: dudas,
    confianza: Math.max(0, Math.min(1, Number(r.confianza) || 0)), modelo: modelo };
}

function jsonDeTexto(t) {
  var s = String(t || '').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(s); } catch (x) { /* se busca el objeto */ }
  var i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i >= 0 && j > i) { try { return JSON.parse(s.slice(i, j + 1)); } catch (x) { /* nada */ } }
  return {};
}

function visionGemini(clave, fijo, b64, instrucciones) {
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modeloGemini(clave, fijo) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': clave },
    payload: JSON.stringify({ contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: instrucciones }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 4096, responseMimeType: 'application/json' } }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Gemini agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var c = (JSON.parse(r.getContentText()).candidates || [])[0];
  var t = c && c.content && (c.content.parts || []).map(function (p) { return p.text || ''; }).join('').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

function visionGroq(clave, modelo, b64, instrucciones) {
  var r = UrlFetchApp.fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + clave },
    payload: JSON.stringify({ model: modelo, temperature: 0.1, max_tokens: 4096, response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: [{ type: 'text', text: instrucciones }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b64 } }] }] }),
  });
  var code = r.getResponseCode();
  if (code === 429) throw err('cupo de Groq agotado por ahora', 429);
  if (code !== 200) throw err('respuesta ' + code, 502);
  var m = ((JSON.parse(r.getContentText()).choices || [])[0] || {}).message;
  var t = m && String(m.content || '').trim();
  if (!t) throw err('respuesta vacía', 502);
  return t;
}

// ---- google/nube/Google.gs ----
// Herramientas gratis de Google conectadas a la nube:
//   Gmail (avisos y PDF), Google Calendar (plazos de las tareas), Google Docs (informes de Arrego),
//   Google Sheets (tablero con gráficos, sirve también para Looker Studio), Drive (plantillas para imprimir)
//   y activadores automáticos (vencidas cada mañana y resumen semanal). Todo con la cuenta dueña de la nube.
// Nada de esto borra información: los eventos se marcan con ✔, los archivos se crean nuevos.

var NOMBRE_CALENDARIO = 'Auditorías de despacho';

function ajustesGoogle() {
  var pr = PropertiesService.getScriptProperties();
  return {
    correo: correoAdmin(),
    aviso_auditor: pr.getProperty('AVISO_AUDITOR') !== 'no',
    aviso_critico: pr.getProperty('AVISO_CRITICO') !== 'no',
    calendario: pr.getProperty('USAR_CALENDARIO') !== 'no',
    automaticos: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'revisarVencidas'; }),
    correos_restantes: (function () { try { return MailApp.getRemainingDailyQuota(); } catch (x) { return null; } })(),
  };
}

function googleConfig(b) {
  var pr = PropertiesService.getScriptProperties();
  if (b.correo !== undefined) {
    var c = String(b.correo || '').trim();
    if (c && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c)) throw err('Ese correo no se ve bien', 400);
    pr.setProperty('ADMIN_CORREO', c);
  }
  ['aviso_auditor', 'aviso_critico', 'calendario'].forEach(function (k) {
    var p = { aviso_auditor: 'AVISO_AUDITOR', aviso_critico: 'AVISO_CRITICO', calendario: 'USAR_CALENDARIO' }[k];
    if (b[k] !== undefined) pr.setProperty(p, b[k] ? 'si' : 'no');
  });
  if (b.automaticos !== undefined) automaticos(!!b.automaticos);
  return ajustesGoogle();
}

function correoAdmin() {
  var c = PropertiesService.getScriptProperties().getProperty('ADMIN_CORREO');
  if (c) return c;
  try { return Session.getEffectiveUser().getEmail() || ''; } catch (x) { return ''; }
}
var escH = function (v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

// ---------------------------------------------------------------- Gmail
// Después de guardar un formato: al auditor su PDF (si tiene correo) y al administrador si hay hallazgos críticos.
function avisosRegistro(a, fila, m, pdf) {
  var pr = PropertiesService.getScriptProperties(), hechos = [];
  var titulo = (NOMBRES_FORMATO[fila.formato] || fila.formato) + ' · ' + fila.fecha;
  try {
    if (a.correo && pr.getProperty('AVISO_AUDITOR') !== 'no') {
      MailApp.sendEmail({ to: a.correo, subject: 'Formato guardado: ' + titulo, name: 'Auditorías de despacho',
        htmlBody: '<p>Hola ' + escH(a.nombre) + ',</p><p>Tu formato <b>' + escH(titulo) + '</b> quedó guardado en tu carpeta (SAP ' + escH(a.sap) + ').</p><p>' + escH(fila.resumen) + '</p><p>Va adjunto el PDF.</p>',
        attachments: [pdf.getBlob()] });
      hechos.push('correo al auditor');
    }
  } catch (x) { hechos.push('correo al auditor falló: ' + x.message); }
  try {
    var criticos = (m.hallazgos || []).filter(function (h) { return h.critico; });
    if ((criticos.length || (fila.formato === 'f5' && m.critico)) && pr.getProperty('AVISO_CRITICO') !== 'no' && correoAdmin()) {
      MailApp.sendEmail({ to: correoAdmin(), subject: '⚠ Hallazgo crítico: ' + titulo + ' · ' + a.nombre, name: 'Auditorías de despacho',
        htmlBody: '<p><b>' + escH(a.nombre) + '</b> (SAP ' + escH(a.sap) + ') registró hallazgos críticos.</p><ul>' +
          (criticos.length ? criticos : [{ item: 'Reclamo crítico', texto: fila.resumen }]).slice(0, 10).map(function (h) { return '<li><b>' + escH(h.item) + ':</b> ' + escH(h.texto) + '</li>'; }).join('') +
          '</ul><p><a href="' + fila.pdf_url + '">Ver el PDF en Drive</a></p>' });
      hechos.push('aviso crítico al administrador');
    }
  } catch (x) { hechos.push('aviso crítico falló: ' + x.message); }
  return hechos;
}

function tableroCorreo(b) {
  var para = String(b.para || correoAdmin()).trim();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}(\s*,\s*[^@\s]+@[^@\s]+\.[a-z]{2,})*$/i.test(para)) throw err('Escribe un correo válido', 400);
  var r = tableroPdf(b);
  var f = DriveApp.getFileById(r.pdf_url.match(/\/d\/([\w-]+)/)[1]);
  MailApp.sendEmail({ to: para, subject: r.nombre.replace(/\.pdf$/, ''), name: 'Auditorías de despacho',
    htmlBody: '<p>Va adjunto el tablero de auditorías de despacho.</p>' + (b.analisis ? '<pre style="white-space:pre-wrap;font-family:Arial">' + escH(String(b.analisis).slice(0, 6000)) + '</pre>' : '') + '<p><a href="' + r.pdf_url + '">Abrir en Drive</a></p>',
    attachments: [f.getBlob()] });
  return { ok: true, para: para, pdf_url: r.pdf_url };
}

// ---------------------------------------------------------------- Google Calendar
function calendario() {
  var pr = PropertiesService.getScriptProperties(), id = pr.getProperty('CALENDARIO_ID');
  if (id) { var c = CalendarApp.getCalendarById(id); if (c) return c; }
  var l = CalendarApp.getCalendarsByName(NOMBRE_CALENDARIO);
  var cal = l.length ? l[0] : CalendarApp.createCalendar(NOMBRE_CALENDARIO, { summary: 'Plazos de los formatos de auditoría de despacho (lo llena la app)', color: CalendarApp.Color.BLUE });
  pr.setProperty('CALENDARIO_ID', cal.getId());
  return cal;
}

// Evento de todo el día en el plazo de la tarea; si el auditor tiene correo y se pidió, queda invitado.
function eventoTarea(tarea, a, invitar) {
  if (!tarea.vence || PropertiesService.getScriptProperties().getProperty('USAR_CALENDARIO') === 'no') return '';
  var p = tarea.vence.split('-').map(Number), dia = new Date(p[0], p[1] - 1, p[2]);
  var fs = (Array.isArray(tarea.formatos) ? tarea.formatos : json(tarea.formatos, [])).map(function (f) { return NOMBRES_FORMATO[f] || f; });
  var op = { description: 'Auditor: ' + a.nombre + ' (SAP ' + a.sap + ')\nFormatos: ' + fs.join(', ') + (tarea.nota ? '\nNota: ' + tarea.nota : '') + '\nTarea ' + tarea.id };
  if (invitar && a.correo) { op.guests = a.correo; op.sendInvites = true; }
  var ev = calendario().createAllDayEvent('Vence: ' + tarea.titulo + ' – ' + a.nombre, dia, op);
  try { ev.addPopupReminder(900); } catch (x) { /* sin recordatorio */ }
  return ev.getId();
}
function eventoMarcar(tarea, estado) {
  if (!tarea.evento_id) return;
  try {
    var ev = calendario().getEventById(tarea.evento_id);
    if (!ev) return;
    var t = ev.getTitle().replace(/^(✔|✖) /, '');
    ev.setTitle((estado === 'completa' ? '✔ ' : estado === 'cerrada' ? '✖ ' : '') + t);
  } catch (x) { /* el evento ya no existe */ }
}

// ---------------------------------------------------------------- Google Docs
// Guarda un texto (informe, plan de acción, correo de Arrego) como documento de Google en Drive › Informes.
function informeDoc(b) {
  var titulo = texto(b.titulo, 120) || ('Informe de auditoría ' + hoyCol());
  var cuerpo = String(b.texto || '').slice(0, 60000);
  if (cuerpo.length < 10) throw err('No hay texto para guardar', 400);
  var doc = DocumentApp.create(titulo), body = doc.getBody();
  body.appendParagraph(titulo).setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph(EMPRESA + ' · ' + hoyCol()).setItalic(true);
  cuerpo.split(/\n/).forEach(function (l) {
    var s = l.replace(/\*\*/g, '').replace(/\s+$/, '');
    if (!s.trim()) return;
    var h = s.match(/^(#{1,3})\s+(.*)$/);
    if (h) { body.appendParagraph(h[2]).setHeading([0, DocumentApp.ParagraphHeading.HEADING1, DocumentApp.ParagraphHeading.HEADING2, DocumentApp.ParagraphHeading.HEADING3][h[1].length]); return; }
    var li = s.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
    if (li) { body.appendListItem(li[1]).setGlyphType(/^\s*\d/.test(s) ? DocumentApp.GlyphType.NUMBER : DocumentApp.GlyphType.BULLET); return; }
    body.appendParagraph(s);
  });
  var p0 = body.getParagraphs()[0]; if (p0 && !p0.getText()) p0.removeFromParent();
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(subcarpeta(carpetaRaiz(), 'Informes'));
  return { url: doc.getUrl(), titulo: titulo };
}

// ---------------------------------------------------------------- Google Sheets (tablero con gráficos)
function tableroHoja(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  var hojas = hojasExcel(t, d.registros, d.auditores), l = libro();
  var urls = {};
  ['Tablero', 'Auditores', 'Pareto'].forEach(function (n) {
    var filas = hojas[n] || [];
    var nombre = 'Panel ' + n, h = l.getSheetByName(nombre) || l.insertSheet(nombre);
    h.clear(); h.getCharts().forEach(function (c) { h.removeChart(c); });
    if (!filas.length) return;
    var ancho = Math.max.apply(null, filas.map(function (f) { return f.length; }));
    var datos = filas.map(function (f) { var x = f.slice(); while (x.length < ancho) x.push(''); return x; });
    h.getRange(1, 1, datos.length, ancho).setValues(datos);
    h.getRange(1, 1, 1, ancho).setFontWeight('bold').setBackground('#16324f').setFontColor('#ffffff');
    h.setFrozenRows(1); h.autoResizeColumns(1, ancho);
    if (n === 'Pareto' && datos.length > 2) {
      h.insertChart(h.newChart().asColumnChart().addRange(h.getRange(1, 1, Math.min(datos.length, 11), 2)).setPosition(2, ancho + 2, 0, 0)
        .setOption('title', 'Pareto de hallazgos').setOption('legend', { position: 'none' }).build());
    }
    if (n === 'Auditores' && datos.length > 1) {
      var cols = datos[0], iNom = cols.indexOf('Auditor'), iConf = cols.indexOf('Conformidad muelle %'), iNota = cols.indexOf('Nota mensual');
      if (iNom >= 0 && (iConf >= 0 || iNota >= 0)) {
        var g = h.newChart().asBarChart().addRange(h.getRange(1, iNom + 1, datos.length, 1));
        if (iNota >= 0) g.addRange(h.getRange(1, iNota + 1, datos.length, 1));
        if (iConf >= 0) g.addRange(h.getRange(1, iConf + 1, datos.length, 1));
        h.insertChart(g.setPosition(datos.length + 3, 1, 0, 0).setOption('title', 'Nota y conformidad por auditor').build());
      }
      var iSem = cols.indexOf('Semáforo');
      if (iSem >= 0) {
        var rango = h.getRange(2, iSem + 1, datos.length - 1, 1);
        h.setConditionalFormatRules([['rojo', '#f4c7c3'], ['amarillo', '#fce8b2'], ['verde', '#b7e1cd']].map(function (c) {
          return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(c[0]).setBackground(c[1]).setRanges([rango]).build();
        }));
      }
    }
    urls[n] = l.getUrl() + '#gid=' + h.getSheetId();
  });
  return { url: urls.Tablero || l.getUrl(), hojas: urls, nota: 'Este libro también se puede conectar a Looker Studio (gratis) para tableros en línea.' };
}

// ---------------------------------------------------------------- Plantillas para imprimir (Drive)
// Los 5 formatos en blanco en PDF: se imprimen, se llenan a mano y luego se escanean con la app.
function plantillas() {
  var c = subcarpeta(carpetaRaiz(), 'Plantillas para imprimir'), out = [];
  FORMATOS.forEach(function (f) {
    var nombre = f.codigo + ' - ' + f.corto.replace(/[\\\/:*?"<>|]+/g, ' ') + ' (en blanco, v' + VERSION_FORMATOS + ').pdf';
    var it = c.getFilesByName(nombre), archivo;
    if (it.hasNext()) archivo = it.next();
    else {
      var html = htmlImpresion(f.id, datosEnBlanco(f.id), { auditor: {}, registro: { id: 'EN BLANCO' }, enBlanco: true });
      archivo = c.createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
    }
    out.push({ formato: f.id, nombre: nombre, url: 'https://drive.google.com/file/d/' + archivo.getId() + '/view' });
  });
  return { plantillas: out, carpeta: c.getUrl() };
}

// ---------------------------------------------------------------- automáticos (activadores de tiempo)
function automaticos(activar) {
  var nombres = ['revisarVencidas', 'resumenSemanal'];
  var existentes = ScriptApp.getProjectTriggers().filter(function (t) { return nombres.indexOf(t.getHandlerFunction()) >= 0; });
  if (!activar) { existentes.forEach(function (t) { ScriptApp.deleteTrigger(t); }); return false; }
  if (!existentes.some(function (t) { return t.getHandlerFunction() === 'revisarVencidas'; }))
    ScriptApp.newTrigger('revisarVencidas').timeBased().everyDays(1).atHour(6).inTimezone(TZ).create();
  if (!existentes.some(function (t) { return t.getHandlerFunction() === 'resumenSemanal'; }))
    ScriptApp.newTrigger('resumenSemanal').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).inTimezone(TZ).create();
  return true;
}

// Cada mañana: tareas vencidas y las que vencen hoy, con enlace de WhatsApp para recordar.
function revisarVencidas() {
  var para = correoAdmin(); if (!para) return 'sin correo';
  var hoy = hoyCol(), auds = {}; auditoresLista(true).forEach(function (a) { auds[a.id] = a; });
  var abiertas = tareasLista({}).filter(function (t) { return t.vence && t.vence <= hoy && ['completa', 'cerrada'].indexOf(t.estado) < 0; });
  if (!abiertas.length) return 'nada vencido';
  var filas = abiertas.map(function (t) {
    var a = auds[t.auditor_id] || {}, faltan = t.formatos.filter(function (f) { return !t.hechos[f]; }).map(function (f) { return NOMBRES_FORMATO[f]; });
    var tel = String(a.telefono || '').replace(/\D/g, ''); if (tel.length === 10) tel = '57' + tel;
    var wa = 'https://wa.me/' + tel + '?text=' + encodeURIComponent('Hola ' + (a.nombre || '') + ', te recuerdo los formatos pendientes de «' + t.titulo + '»: ' + faltan.join(', ') + '. ' + (enlaceDe(a) || ''));
    return '<tr><td>' + escH(a.nombre) + '</td><td>' + escH(t.titulo) + '</td><td>' + (t.vence < hoy ? '<b style="color:#b42318">' + t.vence + '</b>' : 'hoy') + '</td><td>' + escH(faltan.join(', ')) + '</td><td><a href="' + wa + '">WhatsApp</a></td></tr>';
  });
  MailApp.sendEmail({ to: para, subject: 'Tareas de auditoría vencidas o que vencen hoy (' + abiertas.length + ')', name: 'Auditorías de despacho',
    htmlBody: '<table border="1" cellpadding="5" style="border-collapse:collapse"><tr><th>Auditor</th><th>Tarea</th><th>Plazo</th><th>Faltan</th><th>Recordar</th></tr>' + filas.join('') + '</table>' });
  return abiertas.length + ' tareas';
}

// Cada lunes: tablero de los últimos 7 días en PDF y el diagnóstico.
function resumenSemanal() {
  var para = correoAdmin(); if (!para) return 'sin correo';
  var desde = Utilities.formatDate(new Date(Date.now() - 7 * 864e5), TZ, 'yyyy-MM-dd');
  var t = armarTablero(datosTablero(), { desde: desde });
  var diag = t.diagnostico.map(function (x) { return '• [' + x.nivel + '] ' + x.texto + ' → ' + x.accion; }).join('\n');
  return tableroCorreo({ desde: desde, para: para, analisis: 'Diagnóstico de la semana:\n' + diag });
}

// ---- google/nube/Registros.gs ----
// Registros: cada formato lleno queda en la carpeta del auditor (PDF con nombre y SAP + datos + fotos).

var MAX_FOTO = 1500000; // 1,5 MB por foto (la app ya las comprime a ~200–400 KB)

function fotoSubir(q, b) {
  var a = q.auditor;
  if (!a) throw err('Elige el auditor', 400);
  var datos = String(b.base64 || '').replace(/^data:image\/\w+;base64,/, '');
  if (!/^[A-Za-z0-9+\/=]+$/.test(datos) || datos.length < 100) throw err('La foto no llegó bien', 400);
  var bytes = Utilities.base64Decode(datos);
  if (bytes.length > MAX_FOTO) throw err('La foto pesa más de 1,5 MB: la app debe comprimirla', 413);
  var c = subcarpeta(subcarpeta(carpetaAuditor(a), mesDe(hoyCol())), 'fotos');
  var nombre = texto(b.nombre, 60).replace(/[^\w.\- ]+/g, '') || ('foto-' + Date.now() + '.jpg');
  var f = c.createFile(Utilities.newBlob(bytes, 'image/jpeg', nombre));
  return { id: f.getId(), bytes: bytes.length };
}

function registroGuardar(q, b) {
  var a = q.auditor;
  if (!a) throw err('Elige el auditor', 400);
  var fid = String(b.formato || ''), def = formato(fid);
  if (!def) throw err('Formato desconocido', 400);
  var d = b.datos || {};
  if (typeof d !== 'object') throw err('Datos inválidos', 400);
  // Lo que se llena solo no se puede cambiar desde fuera
  d.auditor = a.nombre; d.sap = a.sap;
  var faltan = validar(fid, d);
  if (faltan.length) throw err('Falta: ' + faltan.slice(0, 4).join('; '), 400);
  // Reintento de la app (sin señal): el mismo cliente_id no se guarda dos veces
  var cid = texto(b.cliente_id, 40), t = tabla('registros');
  if (cid) { var ya = t.filas().filter(function (r) { return r.cliente_id === cid; })[0]; if (ya) return { registro: limpiarRegistro(ya), repetido: true }; }

  var m = calcular(fid, d);
  var fecha = String(d.fecha || (d.periodo ? d.periodo + '-01' : '') || hoyCol()).slice(0, 10);
  var id = 'R' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-' + aleatorio(5);
  var carpeta = subcarpeta(carpetaAuditor(a), mesDe(fecha));
  var fotosIds = recogerFotos(d);
  var fotos = {};
  fotosIds.forEach(function (fid2) {
    try { var bl = DriveApp.getFileById(fid2).getBlob(); fotos[fid2] = 'data:image/jpeg;base64,' + Utilities.base64Encode(bl.getBytes()); } catch (x) { /* foto no encontrada */ }
  });
  var reg = { id: id, creado: new Date().toISOString() };
  var html = htmlImpresion(fid, d, { auditor: a, registro: reg, fotos: fotos });
  var nombre = nombreArchivo(fid, d, a);
  var pdf = carpeta.createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
  var datosArchivo = carpeta.createFile(Utilities.newBlob(JSON.stringify({ formato: fid, datos: d, metricas: m, auditor: publico(a), id: id }), 'application/json', nombre.replace(/\.pdf$/, '.json')));
  var fila = { id: id, tarea_id: texto(b.tarea_id, 20), auditor_id: a.id, formato: fid, fecha: fecha, resumen: m.resumen, metricas: JSON.stringify(recortar(m)),
    datos_id: datosArchivo.getId(), pdf_id: pdf.getId(), pdf_url: 'https://drive.google.com/file/d/' + pdf.getId() + '/view', fotos: JSON.stringify(fotosIds), creado: reg.creado, por: q.admin ? 'admin' : 'auditor', cliente_id: cid, escaneo_id: /^[\w-]{20,}$/.test(String(d.foto_escaneo || '')) ? d.foto_escaneo : '' };
  t.agregar(fila);
  if (fila.tarea_id) marcarTarea(fila.tarea_id, a.id, fid, id);
  var avisos = avisosRegistro(a, fila, m, pdf);
  return { registro: limpiarRegistro(fila), metricas: m, avisos: avisos };
}

function recogerFotos(d) {
  var ids = [];
  var mirar = function (v) { if (typeof v === 'string' && /^[\w-]{20,}$/.test(v) && !/^R\d/.test(v)) ids.push(v); };
  Object.keys(d).forEach(function (k) { if (/^foto/.test(k)) mirar(d[k]); });
  (d.pallets || []).forEach(function (p) { (p.items || []).forEach(function (it) { mirar(it.foto); }); });
  return ids.slice(0, 30);
}

function recortar(m) {
  var x = JSON.parse(JSON.stringify(m));
  if (x.hallazgos) { x.hallazgos = x.hallazgos.slice(0, 40).map(function (h) { return { item: texto(h.item, 120), texto: texto(h.texto, 240), critico: !!h.critico }; }); }
  return x;
}

function marcarTarea(tid, aid, fid, rid) {
  var t = tabla('tareas'), x = t.filas().filter(function (y) { return y.id === tid && y.auditor_id === aid; })[0];
  if (!x) return;
  var hechos = json(x.hechos, {}), fs = json(x.formatos, []);
  hechos[fid] = rid;
  x.hechos = JSON.stringify(hechos);
  x.estado = fs.every(function (f) { return hechos[f]; }) ? 'completa' : 'en curso';
  x.actualizado = new Date().toISOString();
  t.actualizar(x);
  if (x.estado === 'completa') eventoMarcar(x, 'completa');
}

function limpiarRegistro(r) {
  return { id: r.id, tarea_id: r.tarea_id, auditor_id: r.auditor_id, formato: r.formato, fecha: String(r.fecha).slice(0, 10), resumen: r.resumen,
    metricas: json(r.metricas, {}), pdf_url: r.pdf_url, creado: r.creado, por: r.por };
}

function registrosLista(b) {
  var l = tabla('registros').filas().map(limpiarRegistro);
  if (b.desde) l = l.filter(function (r) { return r.fecha >= b.desde; });
  if (b.hasta) l = l.filter(function (r) { return r.fecha <= b.hasta; });
  if (b.auditor_id) l = l.filter(function (r) { return r.auditor_id === b.auditor_id; });
  if (b.formato) l = l.filter(function (r) { return r.formato === b.formato; });
  return l.sort(function (x, y) { return String(y.creado).localeCompare(String(x.creado)); }).slice(0, Math.min(5000, Number(b.max) || 2000));
}
function registrosDe(aid, max) { return registrosLista({ auditor_id: aid, max: max || 60 }); }

function registroVer(q, b) {
  var r = tabla('registros').filas().filter(function (x) { return x.id === String(b.id || ''); })[0];
  if (!r) throw err('No encontré ese registro', 404);
  if (!q.admin && (!q.auditor || q.auditor.id !== r.auditor_id)) throw err('Ese registro no es tuyo', 403);
  var datos = null;
  try { datos = JSON.parse(DriveApp.getFileById(r.datos_id).getBlob().getDataAsString()); } catch (x) { /* sin datos */ }
  return { registro: limpiarRegistro(r), datos: datos && datos.datos };
}

function mesDe(f) { return String(f || hoyCol()).slice(0, 7); }

// ---------------------------------------------------------------- tablero
function datosTablero() {
  return { registros: tabla('registros').filas().map(limpiarRegistro), auditores: auditoresLista(false), tareas: tareasLista({}) };
}
function tableroNube(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  return { tablero: t };
}
function tableroPdf(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  var html = htmlTablero(t, 'Tablero de auditorías de despacho');
  if (b.analisis) html = html.replace('</body>', '<h2>Análisis de Arrego</h2><div style="white-space:pre-wrap">' + String(b.analisis).slice(0, 8000).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</div></body>');
  var nombre = 'Tablero ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || hoyCol()) + (t.periodo.nave ? ' ' + t.periodo.nave : '') + '.pdf';
  var f = subcarpeta(carpetaRaiz(), 'Tableros').createFile(HtmlService.createHtmlOutput(html).getBlob().getAs('application/pdf').setName(nombre));
  return { pdf_url: 'https://drive.google.com/file/d/' + f.getId() + '/view', nombre: nombre };
}
function exportarDatos(b) {
  var d = datosTablero();
  var t = armarTablero(d, { desde: texto(b.desde, 10), hasta: texto(b.hasta, 10), nave: texto(b.nave, 20), auditor: texto(b.auditor, 20) });
  var regs = d.registros.filter(function (r) { return (!b.desde || r.fecha >= b.desde) && (!b.hasta || r.fecha <= b.hasta); });
  return { hojas: hojasExcel(t, regs, d.auditores) };
}

// ---------------------------------------------------------------- APK (la sube GitHub; la app la busca)
function apkSubir(b) {
  var pr = PropertiesService.getScriptProperties(), clave = pr.getProperty('SUBIR_APK');
  if (!clave || String(b.clave || '') !== clave) throw err('No autorizado', 401);
  var datos = Utilities.base64Decode(String(b.base64 || ''));
  if (datos.length < 100000) throw err('APK muy pequeña', 400);
  var c = subcarpeta(carpetaRaiz(), 'APK');
  var nombre = 'auditorias-despacho-' + texto(b.version, 20).replace(/[^\d.]/g, '') + '.apk';
  var f = c.createFile(Utilities.newBlob(datos, 'application/vnd.android.package-archive', nombre));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  pr.setProperty('APK_ULTIMA', JSON.stringify({ version: texto(b.version, 20), codigo: Number(b.codigo) || 0, id: f.getId(), url: 'https://drive.google.com/uc?export=download&id=' + f.getId(), fecha: new Date().toISOString() }));
  return { ok: true, id: f.getId() };
}
function apkUltima() { return json(PropertiesService.getScriptProperties().getProperty('APK_ULTIMA'), {}); }
