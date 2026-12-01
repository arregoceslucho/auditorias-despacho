// Formatos de auditoría de despacho — CEDI Jerónimo Martins / Tiendas ARA.
// Este archivo lo usan IGUAL la app (llenar y ver), la nube de Apps Script (calcular y hacer el PDF)
// y las pruebas. Por eso no usa nada del navegador: solo datos y funciones puras.
// (Al publicar la nube, google/publicar/armar.js le quita las palabras «export».)

export const VERSION_FORMATOS = 1;
export const EMPRESA = 'Operación Logística Centro de Distribución (CEDI) – Jerónimo Martins / Tiendas ARA';
export const NAVES = ['Secos', 'Fríos', 'Fruver'];
export const TURNOS = ['Mañana', 'Tarde', 'Noche'];

// Escala del Formato 1 (tal como viene en el formato del CEDI)
export const ESCALA = [
  { p: 5, nombre: 'Sobresaliente', texto: 'Supera la meta consistentemente y detecta errores críticos antes del despacho.' },
  { p: 4, nombre: 'Bueno', texto: 'Cumple con la meta establecida sin novedades relevantes.' },
  { p: 3, nombre: 'Aceptable / En desarrollo', texto: 'Cumple parcialmente; requiere seguimiento en velocidad o detalle.' },
  { p: 2, nombre: 'Bajo', texto: 'Genera reclamos recurrentes de tiendas o retrasa la salida de rutas.' },
  { p: 1, nombre: 'Crítico', texto: 'Incumple protocolos de calidad, seguridad o registro.' },
];
export function nivelDeNota(n) {
  if (!(n > 0)) return '';
  if (n >= 4.5) return 'Sobresaliente';
  if (n >= 3.5) return 'Bueno';
  if (n >= 2.5) return 'Aceptable / En desarrollo';
  if (n >= 1.5) return 'Bajo';
  return 'Crítico';
}

// KPIs del Formato 1. sugerir(resultado) → puntaje 1..5 (el supervisor lo confirma o lo cambia).
// Con meta «0» o «100 %» no se puede «superar»: la app sugiere 4 y el 5 lo decide el supervisor.
export const KPIS = [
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
export const ITEMS_PALLET = [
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
export const ITEMS_VEHICULO = [
  { n: 1, titulo: 'Carrocería limpia', texto: 'Unidad de carga limpia, seca, sin residuos de cargas anteriores.', critico: true },
  { n: 2, titulo: 'Sin olores ni plagas', texto: 'Sin olores extraños, sin rastros de plagas ni de químicos.', critico: true },
  { n: 3, titulo: 'Hermeticidad', texto: 'Sin huecos, filtraciones ni entradas de agua o luz; empaques de puertas en buen estado.', critico: true },
  { n: 4, titulo: 'Piso y estructura', texto: 'Piso firme y sin daños que afecten las estibas o la carga.', critico: false },
  { n: 5, titulo: 'Unidad de frío (solo Fríos)', texto: 'Equipo de frío encendido, preenfriado y con registro de temperatura.', critico: true, soloFrios: true },
  { n: 6, titulo: 'Orden de cargue', texto: 'Estibas cargadas según la secuencia de entrega de la ruta (la última tienda, al fondo).', critico: false },
  { n: 7, titulo: 'Carga asegurada', texto: 'Estibas firmes, sin desplazamiento; separación de químicos y alimentos.', critico: true },
  { n: 8, titulo: 'Documentos', texto: 'Manifiesto/remisión de la ruta completo y entregado al conductor.', critico: false },
];

export const TIPOS_NOVEDAD = ['Faltante', 'Sobrante', 'Trocado', 'Avería / aplastado', 'Vencido / próximo a vencer', 'Mal paletizado', 'Otro'];
export const RESPONSABLES = ['Picking', 'Auditoría de despacho', 'Cargue', 'Transporte', 'Proveedor', 'Tienda', 'Por definir'];

// ---------------------------------------------------------------------------------------------
// Definición de cada formato. Tipos de campo: texto, numero, fecha, hora, mes, opciones, area, foto, firma, auto.
// «auto» se llena solo con el perfil del auditor (nombre, sap, nave, turno).
export const FORMATOS = [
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

export const formato = (id) => FORMATOS.find((f) => f.id === id) || null;

// ---------------------------------------------------------------------------------------------
// Datos vacíos de un formato para un auditor (con lo que se llena solo).
export function datosIniciales(fid, auditor = {}, hoy = new Date()) {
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
export function datosEnBlanco(fid) {
  const f = formato(fid), d = datosIniciales(fid, {});
  for (const c of f.encabezado) d[c.id] = '';
  for (const s of f.secciones) {
    if (s.tipo === 'pallets') d.pallets = Array.from({ length: s.max }, (_, i) => ({ ...palletVacio(i + 1), id: `Pallet ${i + 1}: ____________` }));
    if (s.tipo === 'campos') for (const c of s.campos) d[c.id] = '';
  }
  return d;
}
export const palletVacio = (n) => ({ id: 'Pallet ' + n, items: ITEMS_PALLET.map((it) => ({ n: it.n, valor: '', obs: '', foto: '' })) });
export const lineaVacia = () => ({ sku: '', descripcion: '', contado: '', sistema: '', trocado: false, obs: '' });

const numero = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

// ---------------------------------------------------------------------------------------------
// Cálculos de cada formato. Devuelve { resumen (texto corto), nota, nivel, conformidad, ... , hallazgos: [] }
export function calcular(fid, d) {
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
export function validar(fid, d) {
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

export function htmlImpresion(fid, d, { auditor = {}, registro = {}, fotos = {}, enBlanco = false } = {}) {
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
export function nombreArchivo(fid, d, auditor = {}) {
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
export function esquemaEscaneo(fid) {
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
export function aplicarEscaneo(fid, datos, leido) {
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
