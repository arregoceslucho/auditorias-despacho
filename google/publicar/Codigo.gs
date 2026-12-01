// Archivo armado automáticamente por google/publicar/armar.js — no lo edites a mano.
// Pega TODO este contenido en el archivo Código.gs del proyecto de Apps Script.

// ---- movil/js/formatos.js (compartido con la app) ----
var __formatos = (function () {
// Formatos de auditoría de despacho — CEDI.
// Este archivo lo usan IGUAL la app (llenar y ver), la nube de Apps Script (calcular y hacer el PDF)
// y las pruebas. Por eso no usa nada del navegador: solo datos y funciones puras.
// (Al publicar la nube, google/publicar/armar.js le quita las palabras «export».)

const VERSION_FORMATOS = 1;
const EMPRESA = 'Operación Logística Centro de Distribución (CEDI): ______________________________';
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

// ---------------------------------------------------------------------------------------------
// FORMATOS PERSONALIZADOS: el administrador copia un formato en papel desde una foto (la IA arma su
// estructura), lo revisa y queda igual que los 5 fijos (se llena, se asigna, sale en PDF y en el tablero).
// Se guardan en la nube (hoja «plantillas») y en el celular (para llenar sin señal).
// Esquema: { id: 'p-xxxxxx', codigo, titulo, subtitulo, corto, descripcion, instrucciones, version, activo,
//   encabezado: [campos], secciones: [checklist | campos | lineas (con columnas) | area], firmas: [] }
const PERSONALIZADOS = [];
const formato = (id) => FORMATOS.find((f) => f.id === id) || PERSONALIZADOS.find((f) => f.id === id) || null;
const esPersonalizado = (id) => /^p-[a-z0-9]{4,12}$/.test(String(id || ''));
// Carga (o recarga) los personalizados. lista: definiciones, o filas { id, version, activo, definicion }.
function registrarFormatos(lista = []) {
  const nuevos = [];
  for (const x of Array.isArray(lista) ? lista : []) {
    try {
      const def = x && x.definicion && typeof x.definicion === 'object' ? { ...x.definicion, id: x.id, version: x.version ?? x.definicion.version, activo: x.activo } : x;
      const f = limpiarPlantilla(def).formato;
      if (f.id && !nuevos.some((y) => y.id === f.id)) nuevos.push(f);
    } catch { /* la definición dañada se ignora */ }
  }
  PERSONALIZADOS.splice(0, PERSONALIZADOS.length, ...nuevos);
  return PERSONALIZADOS.length;
}
// Los 5 fijos + los personalizados activos (con todos: true, también los desactivados)
const formatosDisponibles = ({ todos = false } = {}) => FORMATOS.concat(PERSONALIZADOS.filter((f) => todos || f.activo !== false));

const TIPOS_CAMPO = ['texto', 'numero', 'fecha', 'hora', 'mes', 'opciones', 'area', 'foto'];
const TIPOS_COLUMNA = ['texto', 'numero', 'fecha', 'hora', 'opciones', 'sino'];
const AUTOMATICOS = { nombre: { id: 'auditor', etiqueta: 'Nombre del auditor', tipo: 'auto' }, sap: { id: 'sap', etiqueta: 'SAP del auditor', tipo: 'auto' }, nave: { id: 'nave', etiqueta: 'Nave', tipo: 'opciones' }, turno: { id: 'turno', etiqueta: 'Turno', tipo: 'opciones' } };
const txtP = (v, max = 120) => (v === null || v === undefined || typeof v === 'object' ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));
const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
const verdad = (v) => v === true || v === 'true' || v === 'si' || v === 'sí' || v === 1;
// ¿Este campo del encabezado es uno de los que pone la app sola (nombre, SAP, nave, turno)?
function automaticoDe(c, etiqueta) {
  if (AUTOMATICOS[c.de]) return c.de;
  if (c.tipo && !['texto', 'auto', 'opciones'].includes(c.tipo)) return '';
  const e = etiqueta.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (/supervisor|firma|evaluador|jefe|conductor|operador/.test(e)) return '';
  if (/\bsap\b|id empleado|codigo del auditor/.test(e)) return 'sap';
  if (/\bauditor\b/.test(e) && !/cedula/.test(e)) return 'nombre';
  if (/^(cedi \/ )?nave\b/.test(e)) return 'nave';
  if (/^turno\b/.test(e)) return 'turno';
  return '';
}

// Valida y limpia la estructura que propone la IA (o la que edita el administrador). Función pura:
// la usan la nube (antes de guardar) y la app (al cargar y al revisar). Devuelve { formato, avisos }.
function limpiarPlantilla(x, { id = '' } = {}) {
  const avisos = [];
  const src = x && typeof x === 'object' ? (x.formato && typeof x.formato === 'object' ? x.formato : x) : {};
  const usados = new Set(['auditor', 'sap', 'nave', 'turno', 'fecha', 'kpis', 'pallets', 'lineas', 'reproceso', 'liberado', 'foto_escaneo']);
  const unico = (base, pref) => { let b = slug(base) || pref; if (/^\d/.test(b)) b = pref + '_' + b; let k = b, i = 2; while (usados.has(k)) k = `${b}_${i++}`; usados.add(k); return k; };
  const vistos = new Set();
  const numeroP = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? undefined : Number(v));
  const campoLimpio = (c, enEncabezado) => {
    if (typeof c === 'string') c = { etiqueta: c };
    if (!c || typeof c !== 'object') return null;
    const etiqueta = txtP(c.etiqueta || c.nombre || c.label, 80);
    if (!etiqueta) return null;
    if (enEncabezado) {
      const de = automaticoDe(c, etiqueta);
      if (de) {
        const a = AUTOMATICOS[de];
        if (vistos.has(a.id)) return null;
        vistos.add(a.id);
        return a.tipo === 'auto' ? { id: a.id, etiqueta, tipo: 'auto', de } : { id: a.id, etiqueta, tipo: 'opciones', opciones: de === 'nave' ? NAVES : TURNOS, de };
      }
    }
    const o = { id: '', etiqueta, tipo: TIPOS_CAMPO.includes(c.tipo) ? c.tipo : 'texto' };
    if (o.tipo === 'foto' && enEncabezado) o.tipo = 'texto';
    if (o.tipo === 'opciones') {
      const ops = [...new Set((Array.isArray(c.opciones) ? c.opciones : String(c.opciones || '').split(/[,;|]/)).map((z) => txtP(z, 40)).filter(Boolean))].slice(0, 20);
      if (ops.length < 2) o.tipo = 'texto'; else o.opciones = ops;
    }
    if (enEncabezado && o.tipo === 'fecha' && !vistos.has('fecha')) { vistos.add('fecha'); o.id = 'fecha'; o.hoy = true; }
    else o.id = unico(c.id || etiqueta, 'campo');
    if (verdad(c.requerido)) o.requerido = true;
    if (o.tipo === 'numero') { const mi = numeroP(c.min), ma = numeroP(c.max); if (mi !== undefined) o.min = mi; if (ma !== undefined) o.max = ma; if (verdad(c.decimales) || Number(c.decimales) > 0) o.decimales = 1; }
    if (o.tipo === 'texto' && verdad(c.mayusculas)) o.mayusculas = true;
    return o;
  };

  // Encabezado: siempre con fecha, nombre y SAP del auditor (los dos últimos los pone la app)
  const enc = (Array.isArray(src.encabezado) ? src.encabezado : []).slice(0, 24).map((c) => campoLimpio(c, true)).filter(Boolean).slice(0, 20);
  if (!vistos.has('fecha')) enc.unshift({ id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true, hoy: true });
  if (!vistos.has('auditor')) enc.splice(enc.findIndex((c) => c.id === 'fecha') + 1, 0, { id: 'auditor', etiqueta: 'Nombre del auditor', tipo: 'auto', de: 'nombre' });
  if (!vistos.has('sap')) enc.splice(enc.findIndex((c) => c.id === 'auditor') + 1, 0, { id: 'sap', etiqueta: 'SAP del auditor', tipo: 'auto', de: 'sap' });

  const secciones = [];
  for (const s of (Array.isArray(src.secciones) ? src.secciones : []).slice(0, 12)) {
    if (!s || typeof s !== 'object') continue;
    if (s.tipo === 'checklist') {
      const items = (Array.isArray(s.items) ? s.items : []).slice(0, 80).map((it) => (typeof it === 'string' ? { titulo: it } : it)).filter((it) => it && typeof it === 'object')
        .map((it) => {
          const titulo = txtP(it.titulo || it.texto || it.detalle, 120);
          const texto = txtP(it.detalle !== undefined ? it.detalle : it.texto, 300);
          return titulo ? { titulo, texto: texto === titulo ? '' : texto, critico: verdad(it.critico) } : null;
        }).filter(Boolean).slice(0, 60).map((it, i) => ({ n: i + 1, ...it }));
      if (!items.length) { avisos.push(`Se quitó la lista «${txtP(s.titulo, 60) || 'sin título'}» porque no tenía ítems.`); continue; }
      secciones.push({ tipo: 'checklist', id: unico(s.id || s.titulo || 'lista', 'lista'), titulo: txtP(s.titulo, 100) || 'Lista de chequeo', escala: s.escala === 'puntaje' ? 'puntaje' : 'sino', items });
    } else if (s.tipo === 'campos') {
      const campos = (Array.isArray(s.campos) ? s.campos : []).slice(0, 40).map((c) => campoLimpio(c, false)).filter(Boolean).slice(0, 30);
      if (campos.length) secciones.push({ tipo: 'campos', titulo: txtP(s.titulo, 100) || 'Datos', campos });
    } else if (s.tipo === 'lineas') {
      const ids = new Set();
      const columnas = (Array.isArray(s.columnas) ? s.columnas : []).slice(0, 10).map((c) => (typeof c === 'string' ? { etiqueta: c } : c)).filter((c) => c && typeof c === 'object').map((c) => {
        const etiqueta = txtP(c.etiqueta || c.nombre, 60); if (!etiqueta) return null;
        let cid = slug(c.id || etiqueta) || 'col'; if (/^\d/.test(cid)) cid = 'c_' + cid; let k = cid, i = 2; while (ids.has(k)) k = `${cid}_${i++}`; ids.add(k);
        const o = { id: k, etiqueta, tipo: TIPOS_COLUMNA.includes(c.tipo) ? c.tipo : 'texto' };
        if (o.tipo === 'opciones') { const ops = [...new Set((Array.isArray(c.opciones) ? c.opciones : String(c.opciones || '').split(/[,;|]/)).map((z) => txtP(z, 40)).filter(Boolean))].slice(0, 20); if (ops.length < 2) o.tipo = 'texto'; else o.opciones = ops; }
        if (o.tipo === 'sino' && verdad(c.critico)) o.critico = true;
        return o;
      }).filter(Boolean).slice(0, 8);
      if (!columnas.length) { avisos.push(`Se quitó la tabla «${txtP(s.titulo, 60) || 'sin título'}» porque no tenía columnas.`); continue; }
      const max = Math.max(1, Math.min(60, Math.floor(Number(s.max)) || 30));
      secciones.push({ tipo: 'lineas', id: unico(s.id || s.titulo || 'tabla', 'tabla'), titulo: txtP(s.titulo, 100) || 'Tabla', columnas, min: Math.max(0, Math.min(max, Math.floor(Number(s.min)) || 0)), max, filas: Math.max(1, Math.min(30, Math.floor(Number(s.filas)) || 10)) });
    } else if (s.tipo === 'area') {
      const etiqueta = txtP(s.etiqueta || s.titulo, 100) || 'Observaciones';
      secciones.push({ tipo: 'area', id: unico(s.id || etiqueta, 'texto'), etiqueta });
    }
  }
  if (!secciones.length) { avisos.push('No se encontraron secciones: se dejó un espacio de observaciones.'); secciones.push({ tipo: 'area', id: unico('observaciones', 'texto'), etiqueta: 'Observaciones' }); }

  let firmas = (Array.isArray(src.firmas) ? src.firmas : []).slice(0, 4).map((fi) => (typeof fi === 'string' ? { etiqueta: fi } : fi)).filter((fi) => fi && typeof fi === 'object' && txtP(fi.etiqueta, 80))
    .map((fi) => ({ id: unico(fi.id && /^firma/.test(fi.id) ? fi.id : 'firma_' + slug(fi.etiqueta).replace(/^firma_?(de(l)?_)?/, ''), 'firma'), etiqueta: txtP(fi.etiqueta, 80), pie: txtP(fi.pie, 60) || 'Nombre y cargo' }));
  if (!firmas.length) firmas = [{ id: unico('firma_auditor', 'firma'), etiqueta: 'Firma del auditor', pie: 'Nombre y SAP' }];

  const pid = esPersonalizado(src.id) ? src.id : esPersonalizado(id) ? id : '';
  const titulo = txtP(src.titulo, 120) || 'FORMATO PERSONALIZADO';
  const f = {
    id: pid, personalizado: true,
    codigo: txtP(src.codigo, 40) || (pid ? 'FORMATO ' + pid.slice(2).toUpperCase() : 'FORMATO NUEVO'),
    titulo, subtitulo: txtP(src.subtitulo, 120),
    corto: txtP(src.corto, 60) || (titulo.length > 60 ? titulo.slice(0, 57) + '…' : titulo),
    descripcion: txtP(src.descripcion, 300) || 'Formato copiado desde una foto del papel.',
    instrucciones: txtP(src.instrucciones, 500),
    version: Math.max(1, Math.floor(Number(src.version)) || 1),
    activo: src.activo !== false && src.activo !== 'false',
    encabezado: enc, secciones, firmas,
  };
  if (!f.instrucciones) delete f.instrucciones;
  if (!f.subtitulo) delete f.subtitulo;
  return { formato: f, avisos };
}

// Pone en los datos lo que le falte según la definición (p. ej. un borrador de una versión anterior del formato)
function completarDatos(fid, d) {
  const f = formato(fid); if (!f || !d) return d;
  const base = datosIniciales(fid, {});
  for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
  for (const s of f.secciones) {
    if (s.tipo === 'checklist') d[s.id] = s.items.map((it) => (Array.isArray(d[s.id]) ? d[s.id].find((x) => x && x.n === it.n) : null) || { n: it.n, valor: '', obs: '' });
    if (s.tipo === 'lineas' && s.columnas && !Array.isArray(d[s.id])) d[s.id] = [filaVacia(s)];
  }
  return d;
}
const filaVacia = (s) => Object.fromEntries((s.columnas || []).map((c) => [c.id, '']));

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
    if (s.tipo === 'lineas') { if (s.columnas) d[s.id] = Array.from({ length: Math.max(1, s.min || 0) }, () => filaVacia(s)); else d.lineas = [lineaVacia()]; }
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
    if (s.tipo === 'lineas' && s.columnas) d[s.id] = Array.from({ length: s.filas || 10 }, () => filaVacia(s));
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
  const fp = formato(fid);
  if (fp && fp.personalizado) return calcularPersonalizado(fp, d || {});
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

// Formatos personalizados: % de cumplimiento de sus listas de chequeo (Sí/No o puntaje 1 a 5),
// hallazgos de cada «No cumple» o puntaje de 1 o 2 (crítico si el ítem es crítico) y de los «No» de sus tablas.
function calcularPersonalizado(f, d) {
  const m = { hallazgos: [] };
  let aplica = 0, cumple = 0, filas = 0;
  for (const s of f.secciones) {
    if (s.tipo === 'checklist') {
      for (const it of d[s.id] || []) {
        const def = s.items.find((x) => x.n === it.n); if (!def) continue;
        if (s.escala === 'puntaje') {
          const p = numero(it.valor); if (p === null || p < 1 || p > 5) continue;
          aplica++; cumple += p / 5;
          if (p <= 2) m.hallazgos.push({ item: `${it.n}. ${def.titulo}`, texto: it.obs || `Puntaje ${p} de 5`, critico: !!def.critico });
        } else {
          if (it.valor !== 'si' && it.valor !== 'no') continue;
          aplica++;
          if (it.valor === 'si') cumple++;
          else m.hallazgos.push({ item: `${it.n}. ${def.titulo}`, texto: it.obs || def.texto || '', critico: !!def.critico });
        }
      }
    }
    if (s.tipo === 'lineas' && s.columnas) {
      for (const fila of d[s.id] || []) {
        if (!fila || !s.columnas.some((c) => String(fila[c.id] ?? '').trim() !== '')) continue;
        filas++;
        const quien = s.columnas.filter((c) => c.tipo !== 'sino').map((c) => fila[c.id]).filter((v) => String(v ?? '').trim()).slice(0, 2).join(' · ');
        for (const c of s.columnas) if (c.tipo === 'sino' && fila[c.id] === 'no') m.hallazgos.push({ item: `${s.titulo} · ${c.etiqueta}`, texto: quien || 'No', critico: !!c.critico });
      }
    }
  }
  const criticos = m.hallazgos.filter((h) => h.critico).length;
  m.items = aplica; m.filas = filas; m.criticos = criticos;
  m.conformidad = aplica ? r1((cumple / aplica) * 100) : null;
  m.apto = criticos === 0;
  const hall = m.hallazgos.length ? ` · ${m.hallazgos.length} hallazgo(s)${criticos ? ` (${criticos} crítico(s))` : ''}` : ' · sin hallazgos';
  m.resumen = aplica ? `${m.conformidad}% de cumplimiento${hall}` : filas ? `${filas} fila(s) registradas${hall}` : 'Formato diligenciado';
  return m;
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
      const malo = (it) => it.valor === 'no' || (s.escala === 'puntaje' && Number(it.valor) >= 1 && Number(it.valor) <= 2);
      for (const it of d[s.id] || []) if (malo(it) && vacio(it.obs)) faltan.push(`${s.titulo} · ítem ${it.n}: escribir el hallazgo`);
    }
    if (s.tipo === 'lineas' && s.columnas) {
      const con = (d[s.id] || []).filter((fila) => fila && s.columnas.some((c) => !vacio(fila[c.id])));
      if (con.length < (s.min || 0)) faltan.push(`${s.titulo}: llenar al menos ${s.min} fila(s)`);
    } else if (s.tipo === 'lineas') {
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
      const pts = s.escala === 'puntaje';
      partes.push(`<table class="t"><tr><th colspan="4">${esc(s.titulo)}</th></tr><tr><th>N°</th><th>Aspecto</th><th>${pts ? 'Puntaje (1 a 5)' : 'Cumple'}</th><th>Observaciones</th></tr>
        ${(d[s.id] || []).map((it) => { const def = s.items.find((x) => x.n === it.n); if (!def) return ''; const mal = it.valor === 'no' || (pts && Number(it.valor) >= 1 && Number(it.valor) <= 2); return `<tr><td class="c">${it.n}</td><td><b>${esc(def.titulo)}${def.texto ? ':' : ''}</b> ${esc(def.texto)}${def.critico && f.personalizado ? ' <small>(crítico)</small>' : ''}</td><td class="c ${mal ? 'mal' : ''}">${enBlanco ? (pts ? '1 · 2 · 3 · 4 · 5' : '☐ Sí ☐ No ☐ N/A') : pts ? esc(it.valor) : marca(it.valor)}</td><td>${esc(it.obs)}</td></tr>`; }).join('')}</table>`);
    }
    if (s.tipo === 'campos') {
      partes.push(`<table class="t"><tr><th colspan="2">${esc(s.titulo)}</th></tr>${s.campos.map((c) => c.tipo === 'foto'
        ? `<tr><td><b>${esc(c.etiqueta)}</b></td><td>${img(foto(d[c.id]), 180) || '—'}</td></tr>`
        : `<tr><td><b>${esc(c.etiqueta)}</b></td><td>${esc(d[c.id]).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`);
    }
    if (s.tipo === 'lineas' && s.columnas) {
      const filas = (d[s.id] || []).filter((x) => x && (enBlanco || s.columnas.some((c) => String(x[c.id] ?? '').trim() !== '')));
      const celda = (c, v) => (c.tipo === 'sino' ? (enBlanco ? '☐ Sí ☐ No' : marca(v)) : esc(v));
      partes.push(`<table class="t"><tr><th colspan="${s.columnas.length + 1}">${esc(s.titulo)}</th></tr><tr><th>N°</th>${s.columnas.map((c) => `<th>${esc(c.etiqueta)}</th>`).join('')}</tr>
        ${filas.map((x, i) => `<tr><td class="c">${i + 1}</td>${s.columnas.map((c) => `<td class="${c.tipo === 'sino' || c.tipo === 'numero' ? 'c' : ''} ${c.tipo === 'sino' && x[c.id] === 'no' ? 'mal' : ''}">${celda(c, x[c.id])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${s.columnas.length + 1}">Sin filas</td></tr>`}</table>`);
    } else if (s.tipo === 'lineas') {
      partes.push(f.instrucciones ? `<p><i>${esc(f.instrucciones)}</i></p>` : '');
      partes.push(`<table class="t"><tr><th>Código</th><th>Descripción</th><th>Contado</th><th>Sistema</th><th>Diferencia</th><th>Trocado</th><th>Obs.</th></tr>
        ${(enBlanco ? Array.from({ length: 15 }, lineaVacia) : (d.lineas || []).filter((l) => l.sku || l.contado !== '')).map((l) => { const dif = numero(l.contado) !== null && numero(l.sistema) !== null ? numero(l.contado) - numero(l.sistema) : ''; return `<tr><td>${esc(l.sku)}</td><td>${esc(l.descripcion)}</td><td class="c">${esc(l.contado)}</td><td class="c">${esc(l.sistema)}</td><td class="c ${dif ? 'mal' : ''}">${dif === '' ? '' : dif > 0 ? '+' + dif : dif}</td><td class="c">${l.trocado ? '✘' : ''}</td><td>${esc(l.obs)}</td></tr>`; }).join('')}
        <tr><td colspan="7"><b>Exactitud por línea:</b> ${m.exactitud ?? '—'}% · Faltantes ${m.faltantes} · Sobrantes ${m.sobrantes} · Trocados ${m.trocados}</td></tr></table>`);
    }
    if (s.tipo === 'liberacion') partes.push(`<p><b>¿Pallet liberado?</b> ${enBlanco ? '[ ] Sí [ ] No, reproceso' : esc(d.liberado)}</p>`);
    if (s.tipo === 'reproceso') { /* va en la tabla de totales */ }
    if (s.tipo === 'area') partes.push(`<div class="caja"><b>${esc(s.etiqueta)}:</b><br>${esc(d[s.id]).replace(/\n/g, '<br>') || '&nbsp;'}</div>`);
  }
  if ((fid === 'f3' || f.personalizado) && !enBlanco) partes.push(`<p><b>Resultado:</b> ${esc(m.resumen)}</p>`);
  if (f.personalizado && f.instrucciones) partes.unshift(`<p><i>Instrucciones: ${esc(f.instrucciones)}</i></p>`);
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
<h1>${esc(f.titulo)}</h1><h2>${esc(EMPRESA)}</h2><h3>${esc(f.codigo)}${f.subtitulo ? ': ' + esc(f.subtitulo) : f.personalizado ? ' · versión ' + esc(f.version) : ''}</h3>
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
  const lista = fid ? [formato(fid)].filter(Boolean) : formatosDisponibles();
  const desc = (c) => `"${c.id}": ${c.tipo === 'numero' ? 'número' : c.tipo === 'fecha' ? '"AAAA-MM-DD"' : c.tipo === 'hora' ? '"HH:MM"' : c.tipo === 'mes' ? '"AAAA-MM"' : c.tipo === 'opciones' ? c.opciones.map((o) => JSON.stringify(o)).join(' | ') : 'texto'} (${c.etiqueta})`;
  return lista.map((f) => {
    const l = [`FORMATO "${f.id}" = ${f.codigo}: ${f.titulo}${f.subtitulo ? ` (${f.subtitulo})` : ''}${f.personalizado ? ' [formato propio del CEDI]' : ''}`, 'Campos del encabezado:'];
    camposLegibles(f.encabezado).forEach((c) => l.push('  ' + desc(c)));
    for (const s of f.secciones) {
      if (s.tipo === 'kpis') l.push('"kpis": lista de 5 objetos {"id", "resultado": número leído, "puntaje": 1 a 5 si está marcado} con id ' + KPIS.map((k) => `"${k.id}" = ${k.nombre}`).join('; '));
      if (s.tipo === 'pallets') l.push(`"pallets": lista de ${s.min} a ${s.max} objetos {"id": identificación del pallet, "items": [{"n": 1 a 8, "valor": "si" | "no", "obs": texto del hallazgo}]}. Ítems: ` + s.items.map((it) => `${it.n} = ${it.titulo}`).join('; '));
      if (s.tipo === 'reproceso') l.push('"reproceso": "Sí" | "No"');
      if (s.tipo === 'checklist') l.push(`"${s.id}": lista de {"n", "valor": ${s.escala === 'puntaje' ? 'número de 1 a 5 (el puntaje marcado)' : '"si" | "no" | "na"'}, "obs"}. Ítems: ` + s.items.map((it) => `${it.n} = ${it.titulo}`).join('; '));
      if (s.tipo === 'campos') camposLegibles(s.campos).forEach((c) => l.push('  ' + desc(c)));
      if (s.tipo === 'lineas' && s.columnas) l.push(`"${s.id}": lista de filas (${s.titulo}), cada una {${s.columnas.map((c) => `"${c.id}": ${c.tipo === 'numero' ? 'número' : c.tipo === 'sino' ? '"si" | "no" | "na"' : c.tipo === 'fecha' ? '"AAAA-MM-DD"' : c.tipo === 'hora' ? '"HH:MM"' : c.tipo === 'opciones' ? c.opciones.map((o) => JSON.stringify(o)).join(' | ') : 'texto'} (${c.etiqueta})`).join(', ')}}`);
      else if (s.tipo === 'lineas') l.push('"lineas": lista de {"sku", "descripcion", "contado": número, "sistema": número, "trocado": true | false, "obs"}');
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
      x[s.id].forEach((it, k) => {
        const n = Number(it?.n) || k + 1, t = (d[s.id] || []).find((y) => y.n === n); if (!t) return;
        if (s.escala === 'puntaje') { const p = Number(it?.valor); if (Number.isInteger(p) && p >= 1 && p <= 5) { t.valor = p; n2++; } }
        else { const v = sinoDe(it?.valor, true); if (v) { t.valor = v; n2++; } }
        const o = textoLeido(it?.obs); if (o) t.obs = o;
      });
      if (n2) llenos.push(`${s.titulo} (${n2} ítems)`);
    }
    if (s.tipo === 'lineas' && s.columnas && Array.isArray(x[s.id])) {
      const ls = x[s.id].slice(0, s.max || 30).filter((fila) => fila && typeof fila === 'object').map((fila) => Object.fromEntries(s.columnas.map((c) => {
        const v = fila[c.id];
        if (c.tipo === 'sino') return [c.id, sinoDe(v, true)];
        if (c.tipo === 'texto') return [c.id, textoLeido(v, 200)];
        return [c.id, valorCampo(c, v)];
      }))).filter((fila) => s.columnas.some((c) => fila[c.id] !== ''));
      if (ls.length) { d[s.id] = ls; llenos.push(`${s.titulo} (${ls.length} fila(s))`); }
    } else if (s.tipo === 'lineas' && Array.isArray(x.lineas)) {
      const ls = x.lineas.slice(0, s.max || 40).map((l) => ({ sku: textoLeido(l?.sku, 30), descripcion: textoLeido(l?.descripcion, 120), contado: String(numeroLeido(l?.contado)), sistema: String(numeroLeido(l?.sistema)), trocado: l?.trocado === true || sinoDe(l?.trocado) === 'si', obs: textoLeido(l?.obs, 200) }))
        .filter((l) => l.sku || l.contado !== '');
      if (ls.length) { d.lineas = ls; llenos.push(`${ls.length} línea(s)`); }
    }
    if (s.tipo === 'liberacion') { const v = String(x.liberado ?? '').toLowerCase(); if (/^s[ií]/.test(v)) d.liberado = 'Sí'; else if (/^no/.test(v)) d.liberado = 'No, reproceso'; }
    if (s.tipo === 'area') { const v = textoLeido(x[s.id], 1500); if (v) { d[s.id] = v; llenos.push(s.etiqueta); } }
  }
  return { datos: d, cambios: llenos.length, campos: llenos };
}

return { VERSION_FORMATOS, EMPRESA, NAVES, TURNOS, ESCALA, nivelDeNota, KPIS, ITEMS_PALLET, ITEMS_VEHICULO, TIPOS_NOVEDAD, RESPONSABLES, FORMATOS, PERSONALIZADOS, formato, esPersonalizado, registrarFormatos, formatosDisponibles, limpiarPlantilla, completarDatos, filaVacia, datosIniciales, datosEnBlanco, palletVacio, lineaVacia, calcular, validar, htmlImpresion, nombreArchivo, esquemaEscaneo, aplicarEscaneo };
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
var PERSONALIZADOS = __formatos.PERSONALIZADOS;
var formato = __formatos.formato;
var esPersonalizado = __formatos.esPersonalizado;
var registrarFormatos = __formatos.registrarFormatos;
var formatosDisponibles = __formatos.formatosDisponibles;
var limpiarPlantilla = __formatos.limpiarPlantilla;
var completarDatos = __formatos.completarDatos;
var filaVacia = __formatos.filaVacia;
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

// Nombres cortos de los 5 fijos; los formatos personalizados (p-xxxxxx) se resuelven con su nombre corto.
const NOMBRES_FIJOS = { f1: 'Evaluación mensual', f2: 'Chequeo en muelle', f3: 'Cargue de vehículo', f4: 'Conteo ciego', f5: 'Reclamo de tienda' };
const nombrePersonalizado = (k) => { const f = typeof k === 'string' && /^p-/.test(k) ? formato(k) : null; return f ? f.corto : undefined; };
const NOMBRES_FORMATO = new Proxy(NOMBRES_FIJOS, {
  get: (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : nombrePersonalizado(k)),
  has: (o, k) => Object.prototype.hasOwnProperty.call(o, k) || !!nombrePersonalizado(k),
});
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
<h1>${esc(titulo)}</h1><div>CEDI: ______________________ · Periodo: ${esc(t.periodo.desde || 'inicio')} a ${esc(t.periodo.hasta || 'hoy')}${t.periodo.nave ? ' · ' + esc(t.periodo.nave) : ''}</div>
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
//  NUBE · Seguimiento de Auditorías de Despacho (CEDI)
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
  plantillas: ['id', 'codigo', 'titulo', 'definicion', 'version', 'activo', 'creado', 'actualizado', 'por', 'foto_id'],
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
  cargarPlantillas(); // formatos personalizados (hoja «plantillas») para validar, PDF, tablero y escáner
  if (a === 'plantillas_lista') return plantillasLista(q);
  if (a === 'yo') return yo(q);
  if (a === 'foto_subir') return fotoSubir(q, b);
  if (a === 'registro_guardar') return conCandado(function () { return registroGuardar(q, b); });
  if (a === 'mis_registros') return { registros: registrosDe(q.auditor ? q.auditor.id : String(b.auditor_id || ''), 60) };
  if (a === 'registro') return registroVer(q, b);
  if (a === 'agente') return agente(q, b);
  if (/^agente_/.test(a)) return agenteAccion(q, a, b); // valorar 👍/👎, aprender, cronograma en Sheets, habilidades, lecciones (Habilidades.gs)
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
  if (a === 'plantilla_desde_foto') return plantillaDesdeFoto(q, b);
  if (a === 'plantilla_guardar') return conCandado(function () { return plantillaGuardar(b); });
  if (a === 'plantilla_estado') return conCandado(function () { return plantillaEstado(b); });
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
  // Formatos permitidos: los 5 fijos + los personalizados activos
  var permitidos = formatosDisponibles().map(function (f) { return f.id; });
  var fs = (Array.isArray(b.formatos) ? b.formatos : []).filter(function (f) { return permitidos.indexOf(f) >= 0; });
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
//  Responde con los DATOS REALES de la nube (tablero, auditores, hallazgos, reclamos), con la
//  biblioteca en Drive (la suya + la de THEMENDO) y con lo que ha APRENDIDO (tabla «lecciones»).
//  Con GEMINI_KEY y/o GROQ_KEY redacta con IA (Gemini → Groq); sin llaves, sin cupo o sin tiempo
//  responde con REGLAS (habilidades de Habilidades.gs).
//  Tareas complejas: un planificador parte el pedido en pasos (máx. 5), ejecuta cada paso con la
//  habilidad adecuada (datos → biblioteca → redacción) y entrega el resultado integrado.
// =====================================================================================

var INSTRUCCIONES_ARREGO = [
  'Eres ARREGO, auditor senior de despacho de un CEDI (centro de distribución) en Colombia. No menciones nombres de empresas: di «el CEDI».',
  'Eres experto en auditoría de despacho y cargue, inventarios, conteo ciego, FEFO, conformación de pallets, cadena de frío, causa raíz, redacción de informes y correos, diagnóstico con indicadores, planes de acción, planes de seguimiento de auditorías y diseño de listas de chequeo.',
  'Respondes en español de Colombia, claro, profesional y práctico. Usa títulos (#), viñetas y números cuando ayudan.',
  'Reglas: 1) Usa SOLO los DATOS DE LA NUBE, el PROGRAMA o la COMPARACIÓN calculados y los FRAGMENTOS DE LA BIBLIOTECA que te dan. Si un número no está, no lo inventes: di qué dato falta.',
  '2) Los procedimientos internos de la compañía mandan; si no están en los datos, no los inventes.',
  '3) Hallazgos con evidencia, sin culpables: se corrige el proceso. Cada acción con responsable y fecha.',
  '4) Propones, no ejecutas: las decisiones las toma el administrador o el supervisor.',
  '5) Si falta un dato clave para la tarea, haz UNA pregunta corta al final.',
  '6) Si usaste la biblioteca, al final pon «Fuente: …» con el documento.',
  '7) Las LECCIONES APRENDIDAS (correcciones del administrador y patrones de los registros) tienen prioridad sobre tu criterio general.',
].join('\n');

// Compatibilidad: el catálogo completo vive en Habilidades.gs (HABILIDADES)
function detectarTarea(m) { return detectarHabilidad(m); }

var LIMITE_AGENTE_MS = 240000; // Apps Script corta a los 6 min: Arrego deja de llamar a la IA a los 4 min

function agente(q, b) {
  var inicio = Date.now();
  var mensaje = String(b.mensaje || '').trim().slice(0, 1500);
  if (mensaje.length < 2) throw err('Escribe la pregunta o la tarea', 400);
  limitarAgente(q);
  var plan = q.admin ? planificar(mensaje, b.tarea) : [{ habilidad: b.tarea === 'correo' || detectarHabilidad(mensaje) === 'correo' ? 'correo' : 'pregunta', pedido: mensaje }];
  plan.forEach(function (p) { if (!HABILIDADES[p.habilidad] || (!q.admin && HABILIDADES[p.habilidad].admin)) p.habilidad = 'pregunta'; }); // el auditor no ve datos del equipo
  var tipo = plan[0].habilidad, pasos = [];

  // Paso 1: juntar los datos (una sola vez para todos los pasos)
  var ctx = { q: q, b: b, d: null, tablero: null, hechos: '', aud: '', desde: '', hasta: texto(b.hasta, 10), nave: texto(b.nave, 20) };
  if (q.admin) {
    ctx.d = datosTablero();
    ctx.desde = /^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || '')) ? b.desde : Utilities.formatDate(new Date(Date.now() - 30 * 864e5), TZ, 'yyyy-MM-dd');
    ctx.aud = b.auditor_id ? String(b.auditor_id) : buscarAuditorEn(mensaje, ctx.d.auditores);
    var enfocar = plan.some(function (p) { return HABILIDADES[p.habilidad].auditor; }) ? ctx.aud : '';
    ctx.tablero = armarTablero(ctx.d, { desde: ctx.desde, hasta: ctx.hasta, nave: ctx.nave, auditor: enfocar });
    ctx.hechos = hechosDe(ctx.tablero, ctx.d, ctx.aud);
    pasos.push('Datos: ' + ctx.tablero.resumen.registros + ' formatos y ' + ctx.tablero.auditores.length + ' auditores del ' + ctx.desde + ' a hoy' + (enfocar ? ' (enfocado en un auditor)' : ''));
  } else if (q.auditor) {
    var mios = registrosDe(q.auditor.id, 40);
    var t2 = armarTablero({ registros: mios, auditores: [q.auditor], tareas: tareasLista({ auditor_id: q.auditor.id }) }, {});
    ctx.hechos = 'Auditor: ' + q.auditor.nombre + ' (SAP ' + q.auditor.sap + ')\n' + hechosDe(t2, { registros: mios, auditores: [q.auditor] }, q.auditor.id);
    pasos.push('Tus datos: ' + mios.length + ' formatos');
  }

  // Lo aprendido (correcciones, patrones y respuestas útiles) que tenga que ver con el pedido
  if (q.admin) aprenderSiToca();
  var lecciones = leccionesRelevantes(mensaje, 4);
  if (lecciones.length) pasos.push('Lecciones: ' + lecciones.length + ' (' + lecciones.map(function (x) { return x.tipo; }).join(', ') + ')');

  // Pasos 2 y 3 por cada parte del plan: biblioteca → redacción (IA) o reglas
  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  var historial = (Array.isArray(b.historial) ? b.historial.slice(-8) : []).map(function (m) { return { de: m && m.de === 'agente' ? 'agente' : 'yo', texto: String((m && m.texto) || '').slice(0, 800) }; });
  var resultados = [], fuentes = [], modelos = [], extra = { tareas_propuestas: null, plantilla: null, tendencia: null, programa: null };
  var varios = plan.length > 1;
  if (varios) pasos.push('Plan: ' + plan.length + ' pasos → ' + plan.map(function (p, i) { return (i + 1) + ') ' + HABILIDADES[p.habilidad].titulo; }).join(' · '));

  plan.forEach(function (p, i) {
    var h = HABILIDADES[p.habilidad], pedido = varios ? p.pedido : mensaje;
    var trozos = buscarBiblioteca(pedido + ' ' + (p.habilidad === 'pregunta' ? '' : h.titulo + ' auditoría despacho'), p.habilidad === 'pregunta' ? 3 : 4);
    var ex = prepararHabilidad(p.habilidad, ctx, pedido);
    var anteriores = resultados.map(function (r) { return '[' + r.titulo + ']\n' + r.texto.slice(0, 1500); }).join('\n\n');
    var contexto = 'TAREA: ' + h.pedido + (varios ? '\n(Este es el paso ' + (i + 1) + ' de ' + plan.length + ' de un pedido más grande: «' + mensaje + '»)' : '') +
      '\n\nDATOS DE LA NUBE (reales):\n' + (ctx.hechos || '(sin datos)') +
      (ex.paraIA ? '\n\n' + ex.paraIA : '') +
      (lecciones.length ? '\n\nLECCIONES APRENDIDAS:\n' + leccionesTexto(lecciones) : '') +
      (anteriores ? '\n\nRESULTADOS DE LOS PASOS ANTERIORES:\n' + anteriores : '') +
      '\n\nFRAGMENTOS DE LA BIBLIOTECA:\n' + (trozos.length ? trozos.map(function (t) { return '[' + t.titulo + ' › ' + t.seccion + ']\n' + t.texto; }).join('\n\n') : '(ninguno)');
    var errores = [], txt = '', modelo = '';
    var hayTiempo = Date.now() - inicio < LIMITE_AGENTE_MS - 60000;
    var hayCupo = true;
    if (i > 0 && (gk || qk) && hayTiempo) { try { limitarAgente(q); } catch (x) { hayCupo = false; errores.push(x.message); } }
    if (hayTiempo && hayCupo) {
      if (gk) { try { txt = llamarGemini(gk, pr.getProperty('GEMINI_MODELO'), contexto, i === 0 ? historial : [], pedido, h.max); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
      if (!txt && qk) { try { txt = llamarGroq(qk, pr.getProperty('GROQ_MODELO'), contexto, i === 0 ? historial : [], pedido, h.max); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
    } else if (!hayTiempo) errores.push('sin tiempo para la IA');
    // La plantilla de la IA tiene que ser un JSON válido; si no, se usa la de reglas
    if (p.habilidad === 'plantilla') {
      ex.plantilla = txt ? normalizarPlantilla(jsonDeTexto(txt), pedido) : null;
      if (!ex.plantilla) { if (txt) errores.push('la IA no devolvió una plantilla válida'); ex.plantilla = ex.base; txt = ''; }
      else txt = plantillaTexto(ex.plantilla);
    }
    if (!txt) {
      txt = reglasHabilidad(p.habilidad, ctx, ex, trozos, pedido);
      modelo = gk || qk ? 'reglas (' + (/plantilla válida|sin tiempo/.test(errores.join()) ? '' : 'la IA no respondió: ') + errores.join(' · ').slice(0, 120) + ')' : 'reglas (sin llaves de IA en la nube)';
    } else if (ex.programa) {
      txt += '\n\n## Tareas propuestas (se crean con el botón «Crear estas tareas»)\n' + ex.programa.tareas.map(function (t) { return '- ' + t.vence + ' · ' + t.auditor + ': ' + nombresFormatos(t.formatos); }).join('\n');
    }
    if (ex.programa) { extra.tareas_propuestas = ex.programa.tareas; extra.programa = { inicio: ex.programa.inicio, fin: ex.programa.fin, semanas: ex.programa.semanas, auditores: ex.programa.auditores.map(function (a) { return { auditor: a.auditor, riesgo: a.riesgo, motivo: a.motivo }; }) }; }
    if (ex.plantilla) extra.plantilla = ex.plantilla;
    if (ex.tendencia) extra.tendencia = { actual: ex.tendencia.actual, previo: ex.tendencia.previo, cambios: ex.tendencia.cambios, reincidencias: ex.tendencia.reincidencias };
    trozos.forEach(function (t) { var f = t.titulo + ' › ' + t.seccion; if (fuentes.indexOf(f) < 0) fuentes.push(f); });
    if (modelos.indexOf(modelo.split(' (')[0]) < 0) modelos.push(modelo.split(' (')[0]);
    resultados.push({ habilidad: p.habilidad, titulo: h.titulo, pedido: p.pedido, texto: txt, modelo: modelo });
    pasos.push((varios ? 'Paso ' + (i + 1) + ' · ' + h.titulo + ': ' : 'Biblioteca: ' + (trozos.length ? trozos.map(function (x) { return x.titulo; }).filter(function (v, k, l) { return l.indexOf(v) === k; }).join(' · ') : 'sin fragmentos pertinentes') + ' · Redacción: ') + modelo);
  });

  var texto2 = varios
    ? '# Resultado integrado (' + resultados.length + ' pasos)\n' + resultados.map(function (r, i) { return (i + 1) + '. ' + r.titulo; }).join('\n') + '\n\n' +
      resultados.map(function (r, i) { return '## Paso ' + (i + 1) + ' · ' + r.titulo + '\n' + r.texto.replace(/^# .*\n?/, ''); }).join('\n\n')
    : resultados[0].texto;
  var acciones = [];
  if (q.admin) {
    if (extra.tareas_propuestas && extra.tareas_propuestas.length) acciones.push('tareas', 'hoja');
    if (extra.plantilla) acciones.push('formato');
    if (texto2.length > 80) acciones.push('doc');
  }
  var id = guardarLeccion(q, mensaje, texto2);
  return { texto: texto2, tarea: tipo, habilidad: tipo, titulo: varios ? 'Tarea de ' + resultados.length + ' pasos' : HABILIDADES[tipo].titulo, pasos: pasos,
    plan: resultados.map(function (r, i) { return { n: i + 1, habilidad: r.habilidad, titulo: r.titulo, pedido: r.pedido, modelo: r.modelo }; }),
    modelo: modelos.join(' + '), fuentes: fuentes, diagnostico: ctx.tablero ? ctx.tablero.diagnostico : null, id: id, acciones: acciones,
    tareas_propuestas: extra.tareas_propuestas, plantilla: extra.plantilla, programa: extra.programa, tendencia: extra.tendencia,
    lecciones: lecciones.length, segundos: Math.round((Date.now() - inicio) / 100) / 10 };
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
    l.push(((HABILIDADES[tipo] || {}).titulo || 'Resultado') + ' (por reglas, sin IA):');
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

// Cada respuesta queda en «lecciones» (util vacío); su fecha es el id para valorarla con 👍/👎.
function guardarLeccion(q, pregunta, respuesta) {
  var fecha = new Date().toISOString();
  try { tabla('lecciones').agregar({ fecha: fecha, quien: q.admin ? 'admin' : (q.auditor ? q.auditor.sap : ''), pregunta: texto(pregunta, 500), respuesta: texto(respuesta, 2000), util: '' }); } catch (x) { return ''; /* no frena la respuesta */ }
  return fecha;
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
    'Eres Arrego, auditor senior de despacho de un CEDI (centro de distribución) en Colombia.',
    'Te paso la FOTO de un formato de auditoría en papel, llenado a mano o impreso. Tu trabajo es transcribirlo a JSON, sin inventar.',
    fid ? 'El formato es "' + fid + '".' : 'Primero identifica cuál de los formatos es (por su título y código, p. ej. "FORMATO 1..5" o el código de un formato propio del CEDI, o por su contenido).',
    'Reglas:',
    '- Copia exactamente lo que está escrito. Si algo no se lee o está vacío, NO lo pongas.',
    '- Casillas: una X, chulo o marca en la columna "Cumple"/"Sí" = "si"; en "No" = "no"; en "N/A" = "na".',
    '- Fechas en formato AAAA-MM-DD (en Colombia se escribe día/mes/año).',
    '- Números sin unidades (99,6 % → 99.6).',
    '- No incluyas nombre del auditor, SAP ni firmas: eso lo pone la app.',
    '- En "dudas" anota lo que no se lee bien o es ambiguo, para que la persona lo revise.',
    'Devuelve SOLO este JSON: {"formato": ' + (fid ? '"' + fid + '"' : 'el id del formato ("f1".."f5" o "p-…")') + ', "confianza": número de 0 a 1, "datos": { ...campos del formato... }, "dudas": ["..."]}',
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
// Los 5 formatos (y los personalizados activos) en blanco en PDF: se imprimen, se llenan a mano y luego se escanean con la app.
function plantillas() {
  cargarPlantillas();
  var c = subcarpeta(carpetaRaiz(), 'Plantillas para imprimir'), out = [];
  formatosDisponibles().forEach(function (f) {
    var nombre = (f.codigo + ' - ' + f.corto).replace(/[\\\/:*?"<>|]+/g, ' ') + ' (en blanco, v' + (f.personalizado ? f.version : VERSION_FORMATOS) + ').pdf';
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
  cargarPlantillas();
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
  cargarPlantillas();
  try { aprenderSemanal(); } catch (x) { /* el aprendizaje no frena el resumen */ }
  var desde = Utilities.formatDate(new Date(Date.now() - 7 * 864e5), TZ, 'yyyy-MM-dd');
  var t = armarTablero(datosTablero(), { desde: desde });
  var diag = t.diagnostico.map(function (x) { return '• [' + x.nivel + '] ' + x.texto + ' → ' + x.accion; }).join('\n');
  return tableroCorreo({ desde: desde, para: para, analisis: 'Diagnóstico de la semana:\n' + diag });
}

// ---- google/nube/Habilidades.gs ----
// =====================================================================================
//  HABILIDADES de Arrego · lo que sabe HACER (no solo responder).
//  Cada habilidad tiene: título, descripción, cuándo usarla, el pedido para la IA y una función de
//  REGLAS que arma el resultado con los datos reales y la biblioteca cuando no hay IA (sin llaves,
//  sin cupo o sin tiempo). Algunas devuelven además datos para botones de la app:
//    plan_seguimiento → tareas_propuestas (botón «Crear estas tareas», usa tarea_crear)
//    plantilla        → plantilla JSON con el esquema de FORMATOS (botón «Usar como formato»)
//  Aprendizaje: valoraciones 👍/👎, correcciones del administrador y patrones semanales quedan en la
//  tabla «lecciones» (nada se borra) y agente() las lee antes de responder.
// =====================================================================================

var HABILIDADES = {
  diagnostico: { titulo: 'Diagnóstico del equipo', admin: true, max: 1400, guardar: 'doc',
    descripcion: 'Estado del periodo con cifras: qué va bien, problemas por impacto, causas y plan corto.',
    cuando: '«¿Cómo vamos?», «diagnóstico del equipo», «estado general».',
    pedido: 'Haz el DIAGNÓSTICO del periodo: 1) resumen ejecutivo en 3 líneas; 2) qué está bien; 3) problemas en orden de impacto (con cifras); 4) causas probables; 5) plan de acción de 5 puntos con responsable sugerido y plazo; 6) qué medir la próxima semana.' },
  informe_completo: { titulo: 'Informe completo', admin: true, max: 2000, guardar: 'doc',
    descripcion: 'Informe gerencial del periodo: resumen, indicadores contra meta, auditores, Pareto, reclamos, tendencia, plan de acción y próximos pasos.',
    cuando: '«Informe completo», «informe mensual / semanal / del equipo», «reporte general».',
    pedido: 'Redacta el INFORME COMPLETO del periodo con títulos (#): 1) Resumen ejecutivo (resultado, problema principal, decisión que se pide); 2) Indicadores contra meta (tabla de texto); 3) Auditores en rojo y amarillo con su plan; 4) Pareto de hallazgos y causas; 5) Reclamos de tienda; 6) Tendencia frente al periodo anterior y reincidencias; 7) Plan de acción (Qué · Quién · Cuándo · Cómo se mide); 8) Próximos pasos.' },
  informe_auditor: { titulo: 'Informe de un auditor', admin: true, max: 1400, guardar: 'doc', auditor: true,
    descripcion: 'Desempeño de un auditor con evidencia, fortalezas, oportunidades y plan individual.',
    cuando: '«Informe del auditor Ana», «reporte de SAP 500…».',
    pedido: 'Redacta el INFORME DE DESEMPEÑO del auditor indicado: datos del periodo, fortalezas, oportunidades con evidencia (cifras y hallazgos), compromisos y plan de mejora individual con fechas, y cómo dar la retroalimentación en piso.' },
  plan_accion: { titulo: 'Plan de acción', admin: true, max: 1300, guardar: 'doc',
    descripcion: 'Tabla Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide para los problemas del periodo.',
    cuando: '«Plan de acción», «plan de mejora».',
    pedido: 'Arma un PLAN DE ACCIÓN en tabla de texto (Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide) para los 3 a 6 problemas más importantes del periodo. Cada acción con fecha concreta y un indicador de cierre.' },
  plan_seguimiento: { titulo: 'Plan de seguimiento', admin: true, max: 2000, guardar: 'hoja',
    descripcion: 'Plan completo de seguimiento de auditorías: objetivo, alcance, programa por semanas, qué formato aplica cada auditor y con qué frecuencia según riesgo y desempeño, metas, responsables, calibración y revisión. Devuelve las tareas para crearlas.',
    cuando: '«Plan de seguimiento», «programa de auditorías», «cronograma de auditorías».',
    pedido: 'Redacta el PLAN DE SEGUIMIENTO DE AUDITORÍAS DE DESPACHO con títulos (#): 1) Objetivo; 2) Alcance; 3) Metas; 4) Criterios de frecuencia según riesgo y desempeño; 5) Programa por semanas y por auditor (usa EXACTAMENTE el PROGRAMA CALCULADO que te doy, no inventes otro); 6) Responsables; 7) Calibración entre auditores y supervisor; 8) Revisión y ajuste del plan; 9) Riesgos a vigilar (Pareto y reincidencias).' },
  plantilla: { titulo: 'Plantilla nueva', admin: true, max: 1600, guardar: 'formato',
    descripcion: 'Crea una lista de chequeo nueva (título, encabezado, ítems con críticos) lista para usarse como formato.',
    cuando: '«Crea una plantilla / lista de chequeo / formato nuevo para …».',
    pedido: 'Crea una PLANTILLA_JSON de lista de chequeo para lo que pide el usuario. Responde SOLO con un JSON (sin texto antes ni después) así: {"titulo":"…","descripcion":"…","instrucciones":"…","encabezado":[{"id":"ruta","etiqueta":"Ruta / Área","tipo":"texto|numero|fecha|hora|opciones","opciones":[],"requerido":true}],"items":[{"titulo":"…","texto":"qué se verifica y cómo","critico":true}],"observaciones":"Hallazgos y acciones"}. Entre 8 y 15 ítems verificables (sí/no), al menos 3 críticos, en español de Colombia. No incluyas auditor ni SAP ni fecha en el encabezado: la app los pone sola.' },
  analisis_tendencia: { titulo: 'Análisis de tendencia', admin: true, max: 1500, guardar: 'doc',
    descripcion: 'Compara el periodo con el anterior: indicadores que suben o bajan, hallazgos nuevos o que se repiten y reincidencias por ítem y auditor.',
    cuando: '«Tendencia», «compara con el mes anterior», «reincidencias», «evolución».',
    pedido: 'Haz el ANÁLISIS DE TENDENCIA con la COMPARACIÓN DE PERIODOS que te doy: 1) qué mejoró y qué empeoró (con cifras antes → ahora); 2) hallazgos nuevos y los que se repiten; 3) reincidencias por ítem y por auditor; 4) qué significa para la operación; 5) 3 a 5 acciones con responsable y fecha.' },
  reclamos: { titulo: 'Análisis de reclamos', admin: true, max: 1200, guardar: 'doc',
    descripcion: 'Reclamos de tienda: tipos, críticos, abiertos, causa raíz probable y acciones.',
    cuando: '«Reclamos», «novedades de tienda».',
    pedido: 'Analiza los RECLAMOS DE TIENDA del periodo: tipos, críticos, abiertos, auditores y causas que se repiten; propone causa raíz probable (5 porqués) y acciones para que no se repitan.' },
  retroalimentacion: { titulo: 'Retroalimentación', admin: true, max: 1000, guardar: 'doc', auditor: true,
    descripcion: 'Guion de retroalimentación en piso para un auditor: reconocer, corregir con evidencia, compromisos y verificación.',
    cuando: '«Retroalimentación para Beto», «feedback».',
    pedido: 'Prepara la RETROALIMENTACIÓN EN PISO para el auditor indicado: qué reconocer, qué corregir (con evidencia), compromisos concretos y cuándo se vuelve a verificar. Tono respetuoso y directo.' },
  correo: { titulo: 'Correo', admin: false, max: 900, guardar: 'doc',
    descripcion: 'Correo profesional con asunto, mensaje, cifras del periodo y petición con fecha.',
    cuando: '«Redacta un correo», «mensaje para el jefe».',
    pedido: 'Redacta un CORREO profesional (asunto, saludo, primera línea con el mensaje, datos, petición clara con fecha, cierre) sobre lo que pide el usuario, con las cifras del periodo.' },
  pregunta: { titulo: 'Pregunta', admin: false, max: 900,
    descripcion: 'Responde dudas de auditoría, inventarios, redacción y procesos con la biblioteca.',
    cuando: 'Cualquier otra pregunta.',
    pedido: 'Responde la pregunta del usuario.' },
};

// Lista pública del catálogo (para la app y para que Arrego explique qué sabe hacer)
function habilidadesLista() {
  return Object.keys(HABILIDADES).map(function (k) { var h = HABILIDADES[k]; return { id: k, titulo: h.titulo, descripcion: h.descripcion, cuando: h.cuando, solo_admin: !!h.admin }; });
}

function sinTildes(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

// ¿Qué habilidad pide este texto? (el orden importa: lo más específico primero)
function detectarHabilidad(m) {
  var t = sinTildes(m);
  if (/plantilla/.test(t)) return 'plantilla';
  if (/plan (completo )?de seguimiento|seguimiento (completo )?(a|de) (las )?auditorias|programa de auditoria|cronograma|plan de auditorias/.test(t)) return 'plan_seguimiento';
  if (/(crea|crear|arma|armar|haz|hazme|disena|disenar|elabora|genera|nueva|nuevo|propon).{0,30}(lista de (chequeo|verificacion)|checklist|formato)|formato nuevo/.test(t)) return 'plantilla';
  if (/tendencia|reincidenc|evolucion|compar(a|ar|acion|e)\b.*(periodo|mes|semana)|(mes|semana|periodo) anterior/.test(t)) return 'analisis_tendencia';
  if (/(informe|reporte) (completo|general|gerencial|mensual|semanal|del equipo|del periodo|del mes)/.test(t)) return 'informe_completo';
  if (/diagnost|como vamos|como va el equipo|estado general/.test(t)) return 'diagnostico';
  if (/informe|reporte/.test(t) && /auditor|de [a-z]+ [a-z]+|sap/.test(t)) return 'informe_auditor';
  if (/plan de accion|plan de mejora/.test(t)) return 'plan_accion';
  if (/correo|email|mensaje para/.test(t)) return 'correo';
  if (/reclamo|novedad(es)? de tienda/.test(t)) return 'reclamos';
  if (/retroaliment|feedback/.test(t)) return 'retroalimentacion';
  return 'pregunta';
}

// ---------------------------------------------------------------- planificador de tareas complejas
// Parte el pedido en pasos (máx. 5) cuando trae varias cosas: «haz el diagnóstico y luego un plan de acción
// y redacta el correo». Si todo es una sola habilidad, es un solo paso.
var MAX_PASOS = 5;
function planificar(mensaje, forzada) {
  if (forzada && HABILIDADES[forzada]) return [{ habilidad: forzada, pedido: mensaje }];
  var partes = String(mensaje || '')
    .split(/\n+|;|\s*(?:^|\s)\d[.)]\s+|\s+(?:y luego|luego|despu[eé]s|adem[aá]s|tambi[eé]n|y por [uú]ltimo|por [uú]ltimo|y finalmente|finalmente)[\s,:]+/i)
    .map(function (p) { return String(p || '').trim(); }).filter(function (p) { return p.length >= 4; });
  var finas = [];
  partes.forEach(function (p) {
    p.split(/,?\s+y\s+(?=(?:haz|hazme|has|arma|armar|crea|crear|redacta|redactar|prepara|preparar|genera|generar|elabora|analiza|compara|escribe|propon|prop[oó]n|dame|saca|env[ií]a|un |una |el |la )\b)/i)
      .forEach(function (x) { if (x.trim().length >= 4) finas.push(x.trim()); });
  });
  var pasos = [];
  finas.forEach(function (p) {
    var h = detectarHabilidad(p);
    var ultimo = pasos[pasos.length - 1];
    if (ultimo && (ultimo.habilidad === h || h === 'pregunta')) { ultimo.pedido += ' · ' + p; return; }
    pasos.push({ habilidad: h, pedido: p });
  });
  var utiles = pasos.filter(function (p) { return p.habilidad !== 'pregunta'; });
  if (utiles.length <= 1) return [{ habilidad: utiles.length ? utiles[0].habilidad : detectarHabilidad(mensaje), pedido: mensaje }];
  return pasos.slice(0, MAX_PASOS);
}

// ---------------------------------------------------------------- fechas (texto AAAA-MM-DD)
function sumarDias(f, n) { var d = new Date(String(f).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function diaSemana(f) { return new Date(String(f).slice(0, 10) + 'T12:00:00Z').getUTCDay(); }
function diasEntre(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }
function proximoLunes(f) { var d = diaSemana(f); return sumarDias(f, d === 1 ? 7 : (8 - d) % 7 || 7); }

// ---------------------------------------------------------------- análisis que comparten las habilidades
function claveHallazgo(r, h) {
  var m = r.metricas || {};
  var c = r.formato === 'f2' ? String(h.item).replace(/^Pallet \d+ · /, '') : r.formato === 'f5' ? (m.tipo || 'Reclamo') : String(h.item || '');
  return (NOMBRES_FORMATO[r.formato] || r.formato) + ' · ' + c.slice(0, 80);
}

// Hallazgos que el MISMO auditor repite (2 o más veces) en el rango
function reincidencias(registros, auditores, desde, hasta) {
  var nombres = {}; (auditores || []).forEach(function (a) { nombres[a.id] = a.nombre; });
  var cuenta = {};
  (registros || []).forEach(function (r) {
    var f = String(r.fecha || '').slice(0, 10);
    if ((desde && f < desde) || (hasta && f > hasta)) return;
    ((r.metricas || {}).hallazgos || []).forEach(function (h) {
      var k = r.auditor_id + '|' + claveHallazgo(r, h);
      cuenta[k] = cuenta[k] || { auditor_id: r.auditor_id, auditor: nombres[r.auditor_id] || '(sin perfil)', item: claveHallazgo(r, h), n: 0, criticos: 0, ultima: '' };
      cuenta[k].n++; if (h.critico) cuenta[k].criticos++; if (f > cuenta[k].ultima) cuenta[k].ultima = f;
    });
  });
  return Object.keys(cuenta).map(function (k) { return cuenta[k]; }).filter(function (x) { return x.n >= 2; })
    .sort(function (a, b) { return b.n - a.n || b.criticos - a.criticos; }).slice(0, 15);
}

// Periodo actual contra el anterior de igual duración
var INDICADORES_TENDENCIA = [
  ['registros', 'Formatos registrados', 1, ''], ['notaPromedio', 'Nota mensual promedio', 1, ' / 5'], ['conformidad', 'Conformidad en muelle', 1, '%'],
  ['exactitud', 'Exactitud por conteo ciego', 1, '%'], ['vehiculosAptos', 'Vehículos aptos', 1, '%'], ['reclamos', 'Reclamos de tienda', -1, ''],
  ['criticos', 'Reclamos críticos', -1, ''], ['reprocesos', 'Reprocesos en muelle', -1, ''], ['tareasCumplimiento', 'Cumplimiento de tareas', 1, '%'],
];
function compararPeriodos(d, desde, hasta, nave) {
  var fin = hasta || hoyCol(), largo = Math.max(1, diasEntre(desde, fin) + 1);
  var pDesde = sumarDias(desde, -largo), pHasta = sumarDias(desde, -1);
  var ahora = armarTablero(d, { desde: desde, hasta: hasta || '', nave: nave || '' });
  var antes = armarTablero({ registros: d.registros, auditores: d.auditores, tareas: [] }, { desde: pDesde, hasta: pHasta, nave: nave || '' });
  var cambios = INDICADORES_TENDENCIA.map(function (x) {
    var a = antes.resumen[x[0]], b = ahora.resumen[x[0]];
    if (a === null || a === undefined || b === null || b === undefined) return { id: x[0], indicador: x[1], antes: a === undefined ? null : a, ahora: b === undefined ? null : b, delta: null, estado: 'sin dato', unidad: x[3] };
    var delta = Math.round((b - a) * 10) / 10;
    return { id: x[0], indicador: x[1], antes: a, ahora: b, delta: delta, unidad: x[3], estado: delta === 0 ? 'igual' : (delta * x[2] > 0 ? 'mejora' : 'empeora') };
  });
  var pa = {}, pb = {};
  antes.pareto.forEach(function (p) { pa[p.item] = p.n; });
  ahora.pareto.forEach(function (p) { pb[p.item] = p.n; });
  var items = Object.keys(pb).concat(Object.keys(pa).filter(function (k) { return !(k in pb); }));
  var pareto = items.map(function (k) { var a = pa[k] || 0, b = pb[k] || 0; return { item: k, antes: a, ahora: b, estado: !a ? 'nuevo' : !b ? 'desapareció' : b > a ? 'sube' : b < a ? 'baja' : 'se repite' }; })
    .sort(function (x, y) { return y.ahora - x.ahora || y.antes - x.antes; }).slice(0, 12);
  var porId = {}; antes.auditores.forEach(function (a) { porId[a.id] = a; });
  var auds = ahora.auditores.map(function (a) { var p = porId[a.id] || {}; return { nombre: a.nombre, semaforoAntes: p.semaforo || 'gris', semaforo: a.semaforo, confAntes: p.conformidad === undefined ? null : p.conformidad, conf: a.conformidad, notaAntes: p.nota === undefined ? null : p.nota, nota: a.nota, reclamos: a.reclamos, reclamosAntes: p.reclamos || 0 }; });
  return { actual: { desde: desde, hasta: fin, resumen: ahora.resumen }, previo: { desde: pDesde, hasta: pHasta, resumen: antes.resumen }, cambios: cambios, pareto: pareto, auditores: auds,
    reincidencias: reincidencias(d.registros, d.auditores, pDesde, fin), tablero: ahora };
}
function tendenciaTexto(c) {
  var l = ['COMPARACIÓN DE PERIODOS: ahora ' + c.actual.desde + ' a ' + c.actual.hasta + ' · antes ' + c.previo.desde + ' a ' + c.previo.hasta];
  c.cambios.forEach(function (x) { l.push('- ' + x.indicador + ': ' + (x.antes === null ? '—' : x.antes + x.unidad) + ' → ' + (x.ahora === null ? '—' : x.ahora + x.unidad) + (x.delta === null ? '' : ' (' + (x.delta > 0 ? '+' : '') + x.delta + ', ' + x.estado + ')')); });
  if (c.pareto.length) l.push('Hallazgos (antes → ahora): ' + c.pareto.map(function (p) { return p.item + ' ' + p.antes + '→' + p.ahora + ' (' + p.estado + ')'; }).join('; '));
  if (c.reincidencias.length) l.push('Reincidencias (mismo auditor y mismo ítem): ' + c.reincidencias.map(function (r) { return r.auditor + ' · ' + r.item + ' ×' + r.n; }).join('; '));
  var cambiaron = c.auditores.filter(function (a) { return a.semaforo !== a.semaforoAntes; });
  if (cambiaron.length) l.push('Auditores que cambiaron de semáforo: ' + cambiaron.map(function (a) { return a.nombre + ' ' + a.semaforoAntes + '→' + a.semaforo; }).join('; '));
  return l.join('\n');
}

// ---------------------------------------------------------------- plan de seguimiento (programa y tareas)
var FESTIVOS_FIJOS = ['01-01', '05-01', '07-20', '08-07', '12-08', '12-25']; // festivos de fecha fija en Colombia
var RIESGO_DE = { rojo: 'alto', amarillo: 'medio', verde: 'bajo', gris: 'sin datos' };
// Cada cuántas semanas aplica cada formato según el riesgo (0 = no se programa; f5 es reactivo)
var FRECUENCIAS = {
  alto: { f2: 1, f4: 1, f3: 2 },
  medio: { f2: 1, f4: 2, f3: 2 },
  bajo: { f2: 2, f4: 4, f3: 4 },
  'sin datos': { f2: 1, f4: 2, f3: 4 },
};
function semanasDe(texto, def) {
  var t = sinTildes(texto), m = t.match(/(\d{1,2})\s*semanas?/), mm = t.match(/(\d{1,2})\s*mes(es)?/);
  var n = m ? Number(m[1]) : mm ? Number(mm[1]) * 4 : /trimestr/.test(t) ? 12 : /\bmes\b|mensual/.test(t) ? 4 : (def || 4);
  return Math.max(1, Math.min(12, n));
}
function programaSeguimiento(t, d, opciones) {
  var semanas = opciones.semanas || 4, inicio = opciones.inicio || proximoLunes(hoyCol());
  var activos = {}; (d.auditores || []).forEach(function (a) { if (a.activo !== false) activos[a.id] = a; });
  var reinc = reincidencias(d.registros, d.auditores, sumarDias(hoyCol(), -60), '');
  var auds = t.auditores.filter(function (a) { return activos[a.id]; });
  var existe = function (f) { try { return !!formato(f); } catch (x) { return false; } };
  var porAuditor = [], tareas = [];
  auds.forEach(function (a, idx) {
    var riesgo = RIESGO_DE[a.semaforo] || 'sin datos', fr = JSON.parse(JSON.stringify(FRECUENCIAS[riesgo]));
    var motivos = a.alertas.slice();
    if (a.criticos) { fr.f4 = 1; motivos.push('reclamos críticos: conteo ciego cada semana'); }
    if (/fr[ií]o/i.test(a.nave || '')) { fr.f3 = Math.min(fr.f3, riesgo === 'alto' ? 1 : 2); motivos.push('nave de fríos: cargue y temperatura más seguido'); }
    var rein = reinc.filter(function (r) { return r.auditor_id === a.id; });
    if (rein.length) { fr.f2 = 1; motivos.push('reincide en: ' + rein.slice(0, 2).map(function (r) { return r.item; }).join(', ')); }
    if (!a.registros) motivos.push('sin formatos: se toma línea base');
    var plan = { auditor_id: a.id, auditor: a.nombre, sap: a.sap, nave: a.nave, riesgo: riesgo, semaforo: a.semaforo, frecuencia: fr, motivo: motivos.join('; ') || 'desempeño dentro de meta', semanas: [] };
    for (var s = 0; s < semanas; s++) {
      var lunes = sumarDias(inicio, s * 7), viernes = sumarDias(lunes, 4), fs = [];
      if (FESTIVOS_FIJOS.indexOf(viernes.slice(5)) >= 0) viernes = sumarDias(viernes, -1); // festivo: vence el jueves
      ['f2', 'f4', 'f3'].forEach(function (f) { var c = fr[f]; if (c && (s + idx) % c === 0 && existe(f)) fs.push(f); });
      if (sumarDias(lunes, 11).slice(0, 7) !== sumarDias(lunes, 4).slice(0, 7) && existe('f1')) fs.unshift('f1'); // último viernes del mes: evaluación mensual
      if (!fs.length) continue;
      plan.semanas.push({ semana: s + 1, vence: viernes, formatos: fs });
      tareas.push({ auditor_id: a.id, auditor: a.nombre, sap: a.sap, nave: a.nave || '', riesgo: riesgo, semana: s + 1, vence: viernes, formatos: fs,
        titulo: 'Seguimiento S' + (s + 1) + ' (' + lunes.slice(5) + ' a ' + viernes.slice(5) + ')', nota: 'Plan de seguimiento · riesgo ' + riesgo + '. ' + (plan.motivo || '') });
    }
    porAuditor.push(plan);
  });
  return { inicio: inicio, fin: sumarDias(inicio, semanas * 7 - 3), semanas: semanas, auditores: porAuditor, tareas: tareas.slice(0, 80), reincidencias: reinc };
}
function nombresFormatos(fs) { return (fs || []).map(function (f) { return NOMBRES_FORMATO[f] || f; }).join(', '); }
function programaTexto(p) {
  var l = ['PROGRAMA CALCULADO: ' + p.semanas + ' semana(s), del ' + p.inicio + ' al ' + p.fin + ' · ' + p.tareas.length + ' tareas'];
  p.auditores.forEach(function (a) {
    l.push('- ' + a.auditor + ' (SAP ' + a.sap + ', ' + (a.nave || 'sin nave') + ') · riesgo ' + a.riesgo + ' · ' + a.motivo);
    a.semanas.forEach(function (s) { l.push('   S' + s.semana + ' (vence ' + s.vence + '): ' + nombresFormatos(s.formatos)); });
  });
  return l.join('\n');
}

// ---------------------------------------------------------------- plantillas (esquema de FORMATOS)
var BANCOS_PLANTILLA = [
  { re: /devoluc|averia|retorno|logistica inversa/, tema: 'Devoluciones y averías', items: [
    ['Documento de devolución', 'La devolución llega con soporte (remisión o acta) firmado por la tienda y el transportador.', true],
    ['Cantidades contra soporte', 'Las unidades recibidas coinciden con el soporte; las diferencias quedan anotadas.', true],
    ['Clasificación', 'Se separa lo apto para reingreso, lo averiado y lo vencido en zonas marcadas.', true],
    ['Producto vencido o próximo a vencer', 'Se identifica y bloquea en el sistema; no vuelve a picking.', true],
    ['Estado de empaques', 'Se registran cajas rotas, húmedas o aplastadas con foto.', false],
    ['Causa de la devolución', 'Se anota la causa (faltante, trocado, avería, vencido, pedido errado).', false],
    ['Registro en sistema', 'La devolución queda registrada el mismo día.', false],
    ['Orden y señalización', 'La zona de devoluciones está ordenada y señalizada.', false] ] },
  { re: /recib|recepcion|proveedor|descargue/, tema: 'Recibo de mercancía', items: [
    ['Cita y documentos', 'El vehículo llega con cita, orden de compra y factura o remisión.', false],
    ['Estado del vehículo', 'Carrocería limpia, sin olores ni plagas; precinto íntegro y coincide con el documento.', true],
    ['Conteo ciego', 'Se cuenta sin ver la orden y luego se compara; diferencias anotadas.', true],
    ['Fechas de vencimiento', 'Vida útil mínima de recibo cumplida (FEFO).', true],
    ['Temperatura (fríos)', 'Producto refrigerado o congelado dentro de rango al abrir.', true],
    ['Empaques e integridad', 'Sin cajas rotas, húmedas o aplastadas; averías con foto.', false],
    ['Rotulado y lote', 'Cada pallet queda rotulado con lote y vencimiento.', false],
    ['Registro en sistema', 'El recibo se cierra en el sistema con las cantidades reales.', false] ] },
  { re: /frio|temperatura|refriger|congel|cadena de frio/, tema: 'Cadena de frío', items: [
    ['Preenfriado del vehículo', 'Unidad de frío encendida y en rango antes de cargar.', true],
    ['Temperatura de producto', 'Muestra de producto dentro del rango de la ficha técnica.', true],
    ['Tiempo fuera de frío', 'El producto no supera el tiempo máximo en muelle.', true],
    ['Puertas y cortinas', 'Puertas cerradas entre maniobras; cortinas en buen estado.', false],
    ['Registro de temperatura', 'Se anota la temperatura del vehículo y del producto con hora.', false],
    ['Separación', 'Congelados y refrigerados separados según ruta.', false],
    ['Termómetro', 'Termómetro calibrado y limpio.', false],
    ['Precinto', 'Precinto puesto y anotado antes de salir.', true] ] },
  { re: /cargue|vehicul|camion|precinto|transport/, tema: 'Cargue de vehículo', fuente: 'ITEMS_VEHICULO' },
  { re: /pallet|muelle|estiba|paletiz|liberacion|despacho/, tema: 'Verificación de pallets en muelle', fuente: 'ITEMS_PALLET' },
  { re: /5s|orden|aseo|limpieza|seguridad|sst|epp|montacarga/, tema: 'Orden, aseo y seguridad (5S y SST)', items: [
    ['Uso de EPP', 'Todo el personal usa botas, chaleco y guantes según la tarea.', true],
    ['Equipos de manejo', 'Montacargas y estibadoras con prealistamiento del día y operador autorizado.', true],
    ['Pasillos despejados', 'Pasillos y salidas de emergencia libres.', true],
    ['Orden en precargue', 'Pallets en su zona, sin invadir pasillos.', false],
    ['Aseo', 'Sin derrames, plástico ni residuos en el piso.', false],
    ['Señalización', 'Zonas y muelles señalizados y visibles.', false],
    ['Extintores y botiquín', 'Accesibles, cargados y con inspección al día.', false],
    ['Disposición de residuos', 'Vinipel, cartón y madera en sus puntos.', false] ] },
  { re: /inventario|conteo|picking|ubicacion|exactitud/, tema: 'Conteo e inventario', items: [
    ['Conteo ciego', 'Se cuenta sin ver la cantidad del sistema.', true],
    ['Referencia correcta', 'El código del producto coincide con la ubicación y la etiqueta.', true],
    ['Diferencias anotadas', 'Toda diferencia queda con faltante/sobrante/trocado y causa.', true],
    ['Presentaciones parecidas', 'Se verifica sabor, tamaño y gramaje en referencias parecidas.', false],
    ['Vencimientos', 'Se revisa FEFO en la ubicación contada.', false],
    ['Ubicación ordenada', 'Una referencia por ubicación, sin mezcla de lotes.', false],
    ['Registro inmediato', 'El ajuste o novedad se reporta el mismo turno.', false],
    ['Firma del responsable', 'El conteo queda firmado por quien contó y quien verificó.', false] ] },
];
function slugPlantilla(t) { return sinTildes(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'plantilla'; }
function temaDe(mensaje) {
  var t = sinTildes(mensaje), m = t.match(/(?:plantilla|lista de (?:chequeo|verificacion)|checklist|formato)(?: nuevo| nueva)?(?: de (?:chequeo|verificacion))?\s+(?:para|de|sobre|del|de la|en)\s+(.{3,80})/);
  var tema = m ? m[1].replace(/[.?!].*$/, '').trim() : '';
  return tema ? tema.charAt(0).toUpperCase() + tema.slice(1) : '';
}
function plantillaPorReglas(mensaje) {
  // Se elige el banco de ítems con más palabras del pedido (a igualdad, el primero de la lista)
  var t = sinTildes(mensaje), b = BANCOS_PLANTILLA[4], mejor = 0;
  BANCOS_PLANTILLA.forEach(function (x) { var n = (t.match(new RegExp(x.re.source, 'g')) || []).length; if (n > mejor) { mejor = n; b = x; } });
  var items = b.fuente === 'ITEMS_VEHICULO' ? ITEMS_VEHICULO.map(function (i) { return [i.titulo, i.texto, i.critico]; })
    : b.fuente === 'ITEMS_PALLET' ? ITEMS_PALLET.map(function (i) { return [i.titulo, i.texto, i.critico]; }) : b.items;
  var tema = temaDe(mensaje) || b.tema;
  return normalizarPlantilla({ titulo: 'Lista de chequeo – ' + tema, descripcion: 'Lista de chequeo de ' + b.tema.charAt(0).toLowerCase() + b.tema.slice(1) + ' en el CEDI (creada por Arrego).',
    instrucciones: 'Marque Sí / No / N/A en cada ítem. Todo «No» lleva el hallazgo escrito y, si es crítico, se corrige antes de liberar.',
    items: items.map(function (i) { return { titulo: i[0], texto: i[1], critico: i[2] }; }), observaciones: 'Hallazgos, acciones y compromisos' }, mensaje);
}
var TIPOS_CAMPO = ['texto', 'numero', 'fecha', 'hora', 'mes', 'opciones', 'area'];
// Lleva lo que venga (de la IA o de reglas) al esquema de FORMATOS. Devuelve null si no hay ítems.
function normalizarPlantilla(p, mensaje) {
  if (!p || typeof p !== 'object') return null;
  var cl = (p.secciones || []).filter(function (s) { return s && s.tipo === 'checklist'; })[0];
  var crudos = Array.isArray(p.items) ? p.items : cl ? cl.items : [];
  var items = (crudos || []).filter(function (i) { return i && (i.titulo || i.texto); }).slice(0, 30).map(function (i, k) {
    return { n: k + 1, titulo: texto(i.titulo || i.texto, 80).trim(), texto: texto(i.texto || i.titulo, 220).trim(), critico: i.critico === true || i.critico === 'true' || i.critico === 'si' };
  });
  if (items.length < 3) return null;
  if (!items.some(function (i) { return i.critico; })) items[0].critico = true;
  var titulo = texto(p.titulo || ('Lista de chequeo – ' + (temaDe(mensaje) || 'despacho')), 90).trim();
  var usados = { fecha: 1, auditor: 1, sap: 1, nave: 1, turno: 1 };
  var extra = (Array.isArray(p.encabezado) ? p.encabezado : []).filter(function (c) { return c && (c.etiqueta || c.id); }).map(function (c) {
    var id = slugPlantilla(c.id || c.etiqueta).replace(/-/g, '_').slice(0, 24), tipo = TIPOS_CAMPO.indexOf(c.tipo) >= 0 ? c.tipo : 'texto';
    var o = { id: id, etiqueta: texto(c.etiqueta || c.id, 60), tipo: tipo };
    if (tipo === 'opciones') { o.opciones = (Array.isArray(c.opciones) ? c.opciones : []).map(function (x) { return texto(x, 40); }).filter(String).slice(0, 12); if (o.opciones.length < 2) { o.tipo = 'texto'; delete o.opciones; } }
    if (c.requerido) o.requerido = true;
    return o;
  }).filter(function (c) { if (usados[c.id]) return false; usados[c.id] = 1; return true; }).slice(0, 6);
  if (!extra.length) extra.push({ id: 'ruta', etiqueta: 'Ruta / Área auditada', tipo: 'texto', requerido: true });
  var corto = titulo.replace(/^lista de chequeo\s*[–-]\s*/i, '').slice(0, 40);
  return {
    id: 'p-' + slugPlantilla(corto), codigo: 'PLANTILLA', titulo: titulo.toUpperCase(), subtitulo: 'LISTA DE CHEQUEO', corto: corto.charAt(0).toUpperCase() + corto.slice(1),
    descripcion: texto(p.descripcion || 'Lista de chequeo creada por Arrego.', 200), instrucciones: texto(p.instrucciones || 'Marque Sí / No / N/A; todo «No» lleva el hallazgo escrito.', 300),
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'auditor', etiqueta: 'Auditor', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'nave', etiqueta: 'Nave', tipo: 'opciones', opciones: NAVES, de: 'nave' },
      { id: 'turno', etiqueta: 'Turno', tipo: 'opciones', opciones: TURNOS, de: 'turno' },
    ].concat(extra),
    secciones: [
      { tipo: 'checklist', id: 'items', titulo: texto(p.titulo_items || 'Ítems a verificar', 80), escala: 'sino', items: items },
      { tipo: 'area', id: 'observaciones', etiqueta: texto(p.observaciones || 'Hallazgos, acciones y compromisos', 80) },
    ],
    firmas: [{ id: 'firma_auditor', etiqueta: 'Firma del Auditor', pie: 'Nombre y SAP' }, { id: 'firma_supervisor', etiqueta: 'Firma del Supervisor', pie: 'Nombre y Cargo' }],
    personalizado: true, creado_por: 'Arrego',
  };
}
// Revisión del esquema (la usan las pruebas y la nube antes de devolver la plantilla)
function validarPlantilla(p) {
  var e = [];
  if (!p || typeof p !== 'object') return ['no es un objeto'];
  ['id', 'codigo', 'titulo', 'corto'].forEach(function (k) { if (!p[k] || typeof p[k] !== 'string') e.push('falta ' + k); });
  if (!Array.isArray(p.encabezado) || !p.encabezado.length) e.push('falta encabezado');
  (p.encabezado || []).forEach(function (c) { if (!c.id || !c.etiqueta || ['auto'].concat(TIPOS_CAMPO).indexOf(c.tipo) < 0) e.push('campo inválido ' + c.id); if (c.tipo === 'opciones' && !(c.opciones || []).length) e.push('opciones vacías ' + c.id); });
  if (!(p.encabezado || []).some(function (c) { return c.tipo === 'auto' && c.de === 'nombre'; })) e.push('sin auditor automático');
  var cl = (p.secciones || []).filter(function (s) { return s.tipo === 'checklist'; });
  if (!cl.length) e.push('sin sección checklist');
  cl.forEach(function (s) {
    if (!s.id || !s.titulo) e.push('checklist sin id o título');
    (s.items || []).forEach(function (i, k) { if (i.n !== k + 1 || !i.titulo || !i.texto || typeof i.critico !== 'boolean') e.push('ítem inválido ' + (k + 1)); });
    if ((s.items || []).length < 3) e.push('menos de 3 ítems');
  });
  (p.secciones || []).forEach(function (s) { if (['checklist', 'area', 'campos'].indexOf(s.tipo) < 0) e.push('sección desconocida ' + s.tipo); if (s.tipo === 'area' && (!s.id || !s.etiqueta)) e.push('área sin id o etiqueta'); });
  return e;
}
function plantillaTexto(p) {
  var l = ['# ' + p.titulo, p.descripcion, '', 'Encabezado: ' + p.encabezado.map(function (c) { return c.etiqueta + (c.tipo === 'auto' ? ' (automático)' : ''); }).join(' · '), '', '## Ítems (Sí / No / N/A)'];
  p.secciones.forEach(function (s) {
    if (s.tipo === 'checklist') s.items.forEach(function (i) { l.push(i.n + '. ' + i.titulo + (i.critico ? ' [CRÍTICO]' : '') + ': ' + i.texto); });
    if (s.tipo === 'area') l.push('', '## ' + s.etiqueta);
  });
  l.push('', 'Instrucciones: ' + p.instrucciones, 'Críticos: ' + p.secciones[0].items.filter(function (i) { return i.critico; }).length + ' de ' + p.secciones[0].items.length + '. Con el botón «Usar como formato» queda disponible para llenar en la app.');
  return l.join('\n');
}

// ---------------------------------------------------------------- preparar (datos extra por habilidad, antes de la IA)
function prepararHabilidad(h, ctx, pedido) {
  var ex = {};
  if (h === 'plan_seguimiento' && ctx.tablero) {
    ex.programa = programaSeguimiento(ctx.tablero, ctx.d, { semanas: semanasDe(pedido, 4) });
    ex.paraIA = programaTexto(ex.programa);
  }
  if ((h === 'analisis_tendencia' || h === 'informe_completo') && ctx.d) {
    ex.tendencia = compararPeriodos(ctx.d, ctx.desde, ctx.hasta, ctx.nave);
    ex.paraIA = tendenciaTexto(ex.tendencia);
  }
  if (h === 'plantilla') ex.base = plantillaPorReglas(pedido);
  return ex;
}

// ---------------------------------------------------------------- resultados por REGLAS (sin IA)
var QUIEN_ACCION = [[/picking|referenc|exactitud/i, 'Líder de picking'], [/transporte|vehicul|frio/i, 'Coordinador de transporte'], [/reclamo|FEFO|causa raiz|causa raíz/i, 'Analista de calidad y supervisor'],
  [/tarea|WhatsApp|carga de formatos/i, 'Administrador de la app'], [/auditor|retroaliment|evaluaci/i, 'Supervisor de auditoría']];
function quienPara(t) { for (var i = 0; i < QUIEN_ACCION.length; i++) if (QUIEN_ACCION[i][0].test(t)) return QUIEN_ACCION[i][1]; return 'Supervisor de despacho'; }
function medidaPara(t) {
  if (/conformidad/i.test(t)) return 'Conformidad en muelle ≥ ' + METAS.conformidad + '%';
  if (/exactitud/i.test(t)) return 'Exactitud por conteo ciego ≥ ' + METAS.exactitud + '%';
  if (/reclamo/i.test(t)) return '0 reclamos críticos y abiertos cerrados';
  if (/veh[ií]culo/i.test(t)) return 'Vehículos aptos ≥ ' + METAS.aptos + '%';
  if (/tarea/i.test(t)) return 'Cumplimiento de tareas ≥ ' + METAS.tareas + '%';
  if (/auditor/i.test(t)) return 'Semáforo del auditor en verde y nota ≥ ' + METAS.nota;
  return 'Hallazgo cerrado y verificado en piso';
}
function filasPlanAccion(t) {
  var hoy = hoyCol();
  return (t ? t.diagnostico : []).filter(function (x) { return x.nivel !== 'bien'; }).slice(0, 6).map(function (x) {
    return { que: x.accion, porque: x.texto, quien: quienPara(x.texto + ' ' + x.accion), cuando: sumarDias(hoy, x.nivel === 'alto' ? 7 : 14), medida: medidaPara(x.texto) };
  });
}
function resumenCifras(r) {
  var l = ['Formatos registrados: ' + r.registros];
  if (r.notaPromedio !== null) l.push('Nota mensual promedio: ' + r.notaPromedio + ' / 5 (meta ' + METAS.nota + ')');
  if (r.conformidad !== null) l.push('Conformidad en muelle: ' + r.conformidad + '% en ' + r.pallets + ' pallets (meta ' + METAS.conformidad + '%)');
  if (r.exactitud !== null) l.push('Exactitud por conteo ciego: ' + r.exactitud + '% (meta ' + METAS.exactitud + '%)');
  if (r.vehiculosAptos !== null) l.push('Vehículos aptos: ' + r.vehiculosAptos + '% de ' + r.vehiculos + ' (meta ' + METAS.aptos + '%)');
  l.push('Reclamos de tienda: ' + r.reclamos + ' (críticos ' + r.criticos + ', abiertos ' + r.abiertos + ')');
  if (r.tareas) l.push('Cumplimiento de tareas: ' + r.tareasCumplimiento + '% (vencidas ' + r.tareasVencidas + ')');
  return l;
}
function auditorEnfocado(ctx) { return ctx.tablero && ctx.aud ? ctx.tablero.auditores.filter(function (a) { return a.id === ctx.aud; })[0] : null; }

function reglasHabilidad(h, ctx, ex, trozos, pedido) {
  var t = ctx.tablero, l = [], hoy = hoyCol();
  var pie = function () { if (trozos.length) l.push('', 'Fuente: ' + trozos[0].titulo + ' › ' + trozos[0].seccion); };
  if (h === 'plantilla') { return plantillaTexto(ex.plantilla || ex.base); }
  if (!t || h === 'pregunta') return sinIA(h, t, trozos, pedido);

  if (h === 'diagnostico') {
    l.push('# Diagnóstico del equipo (por reglas, sin IA)', 'Periodo: ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || 'hoy'), '');
    l.push('## Cifras'); resumenCifras(t.resumen).forEach(function (x) { l.push('- ' + x); });
    var bien = t.diagnostico.filter(function (x) { return x.nivel === 'bien'; }), mal = t.diagnostico.filter(function (x) { return x.nivel !== 'bien'; });
    if (bien.length) { l.push('', '## Qué está bien'); bien.forEach(function (x) { l.push('- ' + x.texto); }); }
    l.push('', '## Problemas en orden de impacto'); (mal.length ? mal : [{ texto: 'Sin alertas en el periodo.', accion: 'Mantener el muestreo.' }]).forEach(function (x, i) { l.push((i + 1) + '. ' + x.texto + '\n   Acción: ' + x.accion); });
    l.push('', '## Qué medir la próxima semana', '- Conformidad en muelle y exactitud por auditor en rojo.', '- Reclamos críticos y cierre de abiertos.', '- Cumplimiento de tareas asignadas.');
  } else if (h === 'plan_accion') {
    l.push('# Plan de acción (por reglas, sin IA)', '', 'Qué · Por qué (dato) · Quién · Cuándo · Cómo se mide');
    var fl = filasPlanAccion(t);
    (fl.length ? fl : [{ que: 'Mantener el muestreo aleatorio de 3 a 5 pallets por auditor', porque: 'Sin alertas en el periodo', quien: 'Supervisor de auditoría', cuando: sumarDias(hoy, 14), medida: 'Conformidad ≥ ' + METAS.conformidad + '%' }])
      .forEach(function (f, i) { l.push((i + 1) + '. ' + f.que + ' · ' + f.porque + ' · ' + f.quien + ' · ' + f.cuando + ' · ' + f.medida); });
  } else if (h === 'plan_seguimiento') {
    var p = ex.programa, r = t.resumen;
    l.push('# Plan de seguimiento de auditorías de despacho', 'Del ' + p.inicio + ' al ' + p.fin + ' (' + p.semanas + ' semanas). Base: ' + r.registros + ' formatos y ' + t.auditores.length + ' auditores desde ' + (t.periodo.desde || 'el inicio') + '.', '');
    l.push('## 1. Objetivo', 'Asegurar que lo que sale del CEDI llegue completo, correcto y en buen estado a cada tienda, verificando el trabajo de los auditores de despacho con evidencia y corrigiendo el proceso a tiempo.', '');
    l.push('## 2. Alcance', 'Auditores de despacho activos (' + p.auditores.length + '), naves ' + (NAVES || []).join(', ') + ', formatos: ' + nombresFormatos(['f1', 'f2', 'f3', 'f4', 'f5']) + '. El reclamo de tienda (Formato 5) se registra cada vez que llega uno.', '');
    l.push('## 3. Metas', '- Conformidad en muelle ≥ ' + METAS.conformidad + '% · exactitud por conteo ciego ≥ ' + METAS.exactitud + '% · vehículos aptos ≥ ' + METAS.aptos + '%', '- Nota mensual ≥ ' + METAS.nota + ' · cumplimiento de tareas ≥ ' + METAS.tareas + '% · 0 reclamos críticos', '');
    l.push('## 4. Frecuencia según riesgo y desempeño', '- Riesgo alto (semáforo rojo): chequeo en muelle y conteo ciego cada semana; cargue cada 2 semanas.', '- Riesgo medio (amarillo): chequeo en muelle cada semana; conteo ciego y cargue cada 2 semanas.', '- Riesgo bajo (verde): chequeo en muelle cada 2 semanas; conteo ciego y cargue cada 4 semanas.', '- Sin datos: chequeo en muelle cada semana para tomar línea base.', '- Ajustes: reclamos críticos → conteo ciego semanal; nave de fríos → cargue y temperatura más seguido; reincidencia → chequeo semanal.', '- Evaluación mensual (Formato 1): la semana del último viernes del mes, a todos.', '');
    l.push('## 5. Programa por auditor');
    p.auditores.forEach(function (a) { l.push('- ' + a.auditor + ' (SAP ' + a.sap + ') · riesgo ' + a.riesgo + ' · ' + a.motivo); a.semanas.forEach(function (s) { l.push('   S' + s.semana + ' (vence ' + s.vence + '): ' + nombresFormatos(s.formatos)); }); });
    if (!p.auditores.length) l.push('- No hay auditores activos: créalos en la pestaña Auditores.');
    l.push('', '## 6. Programa por semana');
    for (var s = 1; s <= p.semanas; s++) { var ts = p.tareas.filter(function (x) { return x.semana === s; }); if (ts.length) l.push('- Semana ' + s + ' (vence ' + ts[0].vence + '): ' + ts.length + ' tareas · ' + ts.reduce(function (n, x) { return n + x.formatos.length; }, 0) + ' formatos'); }
    l.push('', '## 7. Responsables', '- Administrador: crea las tareas (botón «Crear estas tareas»), comparte los enlaces y revisa el tablero cada lunes.', '- Supervisor de auditoría: hace los chequeos en muelle, la retroalimentación en piso y la evaluación mensual.', '- Auditor: llena sus formatos en el plazo y cierra sus hallazgos.', '- Líder de picking y transporte: cierran las acciones que les toquen.', '');
    l.push('## 8. Calibración', '- Cada 2 semanas el supervisor repite el chequeo de 1 pallet ya auditado por cada auditor; si difieren en más de 1 ítem, se hace calibración ese mismo día.', '- Una vez al mes, 2 auditores cuentan a ciegas el mismo pallet y se comparan los resultados.', '');
    l.push('## 9. Revisión y ajuste', '- Cada lunes: tablero de la semana (resumen automático) y tareas vencidas.', '- Al cierre de cada mes: evaluación mensual y nuevo plan; quien pase a verde baja la frecuencia, quien pase a rojo la sube.', '');
    l.push('## 10. Riesgos a vigilar');
    if (t.pareto.length) l.push('- Hallazgos que más se repiten: ' + t.pareto.slice(0, 3).map(function (x) { return x.item + ' (' + x.n + ')'; }).join('; '));
    if (p.reincidencias.length) l.push('- Reincidencias: ' + p.reincidencias.slice(0, 4).map(function (x) { return x.auditor + ' · ' + x.item + ' ×' + x.n; }).join('; '));
    t.diagnostico.filter(function (x) { return x.nivel === 'alto'; }).slice(0, 3).forEach(function (x) { l.push('- ' + x.texto); });
  } else if (h === 'analisis_tendencia') {
    var c = ex.tendencia;
    l.push('# Análisis de tendencia (por reglas, sin IA)', 'Ahora: ' + c.actual.desde + ' a ' + c.actual.hasta + ' · antes: ' + c.previo.desde + ' a ' + c.previo.hasta, '');
    var mej = c.cambios.filter(function (x) { return x.estado === 'mejora'; }), emp = c.cambios.filter(function (x) { return x.estado === 'empeora'; });
    var lin = function (x) { return '- ' + x.indicador + ': ' + x.antes + x.unidad + ' → ' + x.ahora + x.unidad + ' (' + (x.delta > 0 ? '+' : '') + x.delta + ')'; };
    l.push('## Mejoró'); l.push.apply(l, mej.length ? mej.map(lin) : ['- Nada medible mejoró (o no hay datos del periodo anterior).']);
    l.push('', '## Empeoró'); l.push.apply(l, emp.length ? emp.map(lin) : ['- Ningún indicador empeoró.']);
    var sin = c.cambios.filter(function (x) { return x.estado === 'sin dato'; }).map(function (x) { return x.indicador; });
    if (sin.length) l.push('', 'Sin dato para comparar: ' + sin.join(', ') + '.');
    l.push('', '## Hallazgos');
    var nuevos = c.pareto.filter(function (x) { return x.estado === 'nuevo'; }), rep = c.pareto.filter(function (x) { return x.antes && x.ahora; });
    l.push('- Nuevos: ' + (nuevos.length ? nuevos.slice(0, 5).map(function (x) { return x.item + ' (' + x.ahora + ')'; }).join('; ') : 'ninguno'));
    l.push('- Se repiten de un periodo a otro: ' + (rep.length ? rep.slice(0, 5).map(function (x) { return x.item + ' ' + x.antes + '→' + x.ahora; }).join('; ') : 'ninguno'));
    l.push('', '## Reincidencias por ítem y auditor');
    l.push.apply(l, c.reincidencias.length ? c.reincidencias.slice(0, 8).map(function (x) { return '- ' + x.auditor + ' · ' + x.item + ': ' + x.n + ' veces' + (x.criticos ? ' (' + x.criticos + ' críticas)' : '') + ', última ' + x.ultima; }) : ['- Ningún auditor repite el mismo hallazgo.']);
    var camb = c.auditores.filter(function (a) { return a.semaforo !== a.semaforoAntes; });
    if (camb.length) { l.push('', '## Auditores que cambiaron de semáforo'); camb.forEach(function (a) { l.push('- ' + a.nombre + ': ' + a.semaforoAntes + ' → ' + a.semaforo); }); }
    l.push('', '## Acciones');
    var acc = [];
    if (c.reincidencias.length) acc.push('Retroalimentación en piso a ' + c.reincidencias[0].auditor + ' sobre «' + c.reincidencias[0].item + '» y chequeo semanal hasta cerrar (' + sumarDias(hoy, 7) + ').');
    emp.slice(0, 3).forEach(function (x) { acc.push('Revisar la causa de la baja en ' + x.indicador.toLowerCase() + ' (' + quienPara(x.indicador) + ', ' + sumarDias(hoy, 7) + ').'); });
    if (nuevos.length) acc.push('Explicar en la charla de inicio de turno el hallazgo nuevo «' + nuevos[0].item + '».');
    if (!acc.length) acc.push('Mantener la frecuencia actual y repetir el análisis en 2 semanas (' + sumarDias(hoy, 14) + ').');
    acc.forEach(function (x, i) { l.push((i + 1) + '. ' + x); });
  } else if (h === 'informe_completo') {
    var c2 = ex.tendencia, r2 = t.resumen;
    l.push('# Informe completo de auditorías de despacho', 'Periodo: ' + (t.periodo.desde || 'inicio') + ' a ' + (t.periodo.hasta || hoy) + ' · ' + hoy, '');
    var alto = t.diagnostico.filter(function (x) { return x.nivel === 'alto'; });
    l.push('## 1. Resumen ejecutivo', '- Resultado: ' + r2.registros + ' formatos de ' + t.auditores.length + ' auditores' + (r2.conformidad !== null ? '; conformidad en muelle ' + r2.conformidad + '%' : '') + '.', '- Problema principal: ' + (alto[0] ? alto[0].texto : 'sin alertas altas.'), '- Decisión que se pide: ' + (alto[0] ? alto[0].accion : 'mantener el plan de seguimiento.'), '');
    l.push('## 2. Indicadores contra meta'); resumenCifras(r2).forEach(function (x) { l.push('- ' + x); });
    l.push('', '## 3. Auditores');
    var foco = t.auditores.filter(function (a) { return a.semaforo === 'rojo' || a.semaforo === 'amarillo'; });
    l.push.apply(l, foco.length ? foco.map(function (a) { return '- ' + a.nombre + ' (' + a.semaforo + '): ' + a.alertas.join(', ') + '. Plan: retroalimentación en piso y chequeo ' + (a.semaforo === 'rojo' ? 'semanal' : 'cada 2 semanas') + '.'; }) : ['- Todos los auditores con datos están en verde.']);
    l.push('', '## 4. Pareto de hallazgos');
    l.push.apply(l, t.pareto.length ? t.pareto.slice(0, 5).map(function (p2) { return '- ' + p2.item + ': ' + p2.n + ' (' + p2.acumulado + '% acumulado)'; }) : ['- Sin hallazgos.']);
    l.push('', '## 5. Reclamos de tienda', '- ' + r2.reclamos + ' reclamos, ' + r2.criticos + ' críticos, ' + r2.abiertos + ' abiertos' + (Object.keys(r2.tiposReclamo).length ? ' · tipos: ' + Object.keys(r2.tiposReclamo).map(function (k) { return k + ' ' + r2.tiposReclamo[k]; }).join(', ') : ''));
    l.push('', '## 6. Tendencia y reincidencias');
    c2.cambios.filter(function (x) { return x.delta !== null && x.delta !== 0; }).forEach(function (x) { l.push('- ' + x.indicador + ': ' + x.antes + x.unidad + ' → ' + x.ahora + x.unidad + ' (' + x.estado + ')'); });
    c2.reincidencias.slice(0, 4).forEach(function (x) { l.push('- Reincide: ' + x.auditor + ' · ' + x.item + ' ×' + x.n); });
    l.push('', '## 7. Plan de acción (Qué · Quién · Cuándo · Cómo se mide)');
    filasPlanAccion(t).forEach(function (f, i) { l.push((i + 1) + '. ' + f.que + ' · ' + f.quien + ' · ' + f.cuando + ' · ' + f.medida); });
    l.push('', '## 8. Próximos pasos', '- Revisar el tablero el próximo lunes.', '- Actualizar el plan de seguimiento según el semáforo.', '- Cerrar los reclamos abiertos con causa raíz.');
  } else if (h === 'retroalimentacion' || h === 'informe_auditor') {
    var a = auditorEnfocado(ctx);
    if (!a) return sinIA(h, t, trozos, pedido) + '\n\n¿De qué auditor? Escribe el nombre o el SAP.';
    var mios = (ctx.d.registros || []).filter(function (x) { return x.auditor_id === a.id; });
    var hall = {}; mios.forEach(function (r) { ((r.metricas || {}).hallazgos || []).forEach(function (hh) { var k = claveHallazgo(r, hh); hall[k] = (hall[k] || 0) + 1; }); });
    var top = Object.keys(hall).sort(function (x, y) { return hall[y] - hall[x]; }).slice(0, 3);
    var fuertes = [];
    if (a.conformidad !== null && a.conformidad >= METAS.conformidad) fuertes.push('conformidad en muelle de ' + a.conformidad + '%');
    if (a.exactitud !== null && a.exactitud >= METAS.exactitud) fuertes.push('exactitud de ' + a.exactitud + '%');
    if (a.nota !== null && a.nota >= METAS.nota) fuertes.push('nota mensual ' + a.nota);
    if (a.registros) fuertes.push(a.registros + ' formatos registrados');
    l.push('# ' + (h === 'retroalimentacion' ? 'Retroalimentación en piso' : 'Informe de desempeño') + ': ' + a.nombre + ' (SAP ' + a.sap + ') — por reglas', 'Semáforo: ' + a.semaforo, '');
    l.push('## Reconocer'); l.push('- ' + (fuertes.length ? fuertes.join('; ') : 'su disposición; aún no hay cifras suficientes del periodo') + '.');
    l.push('', '## Corregir (con evidencia)');
    l.push.apply(l, a.alertas.length || top.length ? a.alertas.map(function (x) { return '- ' + x; }).concat(top.map(function (k) { return '- Hallazgo repetido: ' + k + ' (' + hall[k] + ' veces)'; })) : ['- Sin alertas en el periodo.']);
    l.push('', '## Compromisos', '- Revisar en piso los ítems con hallazgo antes de liberar cada pallet.', '- Registrar cada novedad el mismo turno.', '', '## Verificación', '- Nuevo chequeo en muelle el ' + sumarDias(hoy, 7) + ' y revisión con el supervisor el ' + sumarDias(hoy, 14) + '.');
  } else if (h === 'correo') {
    l.push('Asunto: Seguimiento de auditorías de despacho – ' + hoy, '', 'Buen día,', '', 'Comparto el estado de las auditorías de despacho del periodo:');
    resumenCifras(t.resumen).forEach(function (x) { l.push('- ' + x); });
    var al = t.diagnostico.filter(function (x) { return x.nivel === 'alto'; })[0];
    l.push('', al ? 'Punto principal: ' + al.texto + ' Propuesta: ' + al.accion : 'No hay alertas altas en el periodo.', '', 'Solicito su apoyo para revisar estos puntos a más tardar el ' + sumarDias(hoy, 3) + '.', '', 'Quedo atento.', 'Saludos,');
  } else return sinIA(h, t, trozos, pedido);
  pie();
  return l.join('\n');
}

// ---------------------------------------------------------------- Google Sheets: cronograma del plan
// Escribe una hoja NUEVA (nunca borra otra) en el libro de datos con las tareas del plan.
function cronogramaHoja(b) {
  var tareas = (Array.isArray(b.tareas) ? b.tareas : []).slice(0, 300), lineas = String(b.texto || '').split('\n').slice(0, 300);
  if (!tareas.length && lineas.join('').length < 10) throw err('No hay cronograma ni texto para guardar', 400);
  var l = libro(), base = texto(b.titulo, 60).replace(/[\[\]\*\?\/\\:]+/g, ' ').trim() || ('Cronograma ' + hoyCol()), nombre = base, i = 2;
  while (l.getSheetByName(nombre)) nombre = base + ' (' + (i++) + ')';
  var h = l.insertSheet(nombre), filas = [['Semana', 'Vence', 'Auditor', 'SAP', 'Nave', 'Riesgo', 'Formatos', 'Título', 'Nota', 'Estado']];
  tareas.forEach(function (t) { filas.push([t.semana || '', texto(t.vence, 10), texto(t.auditor, 80), texto(t.sap, 20), texto(t.nave, 20), texto(t.riesgo, 20), nombresFormatos(Array.isArray(t.formatos) ? t.formatos : []), texto(t.titulo, 100), texto(t.nota, 300), 'por crear']); });
  h.getRange(1, 1, filas.length, 10).setValues(filas);
  h.getRange(1, 1, 1, 10).setFontWeight('bold').setBackground('#16324f').setFontColor('#ffffff');
  h.setFrozenRows(1);
  var txt = lineas.filter(function (x) { return x.trim(); }).map(function (x) { return [texto(x.replace(/\*\*/g, ''), 5000), '', '', '', '', '', '', '', '', '']; });
  if (txt.length) h.getRange(filas.length + 2, 1, txt.length, 10).setValues(txt);
  try { h.autoResizeColumns(1, 10); } catch (x) { /* no es grave */ }
  return { url: l.getUrl() + '#gid=' + h.getSheetId(), hoja: nombre, filas: tareas.length };
}

// ---------------------------------------------------------------- APRENDIZAJE
// Tipos en la columna «util» de la tabla lecciones:  '' respuesta normal · 'si' / 'no' valoración ·
// 'leccion' corrección del administrador · 'patron' lo que aprendió solo de los registros.
function leccionesTodas() { try { return tabla('lecciones').filas(); } catch (x) { return []; } }

function leccionesRelevantes(consulta, max) {
  var q = palabrasBib(consulta);
  if (!q.length) return [];
  var filas = leccionesTodas().slice(-800), res = [];
  filas.forEach(function (f) {
    var tipo = String(f.util || '');
    if (['leccion', 'patron', 'si'].indexOf(tipo) < 0) return;
    var ws = palabrasBib(f.pregunta + ' ' + String(f.respuesta || '').slice(0, 400)), p = 0;
    q.forEach(function (w) { if (ws.indexOf(w) >= 0) p++; });
    if (p < 2) return;
    res.push({ tipo: tipo, puntos: p * (tipo === 'leccion' ? 3 : tipo === 'patron' ? 2 : 1), fecha: f.fecha, pregunta: String(f.pregunta || '').slice(0, 200), respuesta: String(f.respuesta || '').slice(0, tipo === 'si' ? 300 : 600) });
  });
  res.sort(function (a, b) { return b.puntos - a.puntos || String(b.fecha).localeCompare(String(a.fecha)); });
  return res.slice(0, max || 4);
}
function leccionesTexto(ls) {
  return ls.map(function (x) {
    return x.tipo === 'leccion' ? '- CORRECCIÓN del administrador a «' + x.pregunta + '»: ' + x.respuesta
      : x.tipo === 'patron' ? '- PATRÓN de los registros (' + x.pregunta + '): ' + x.respuesta
        : '- Respuesta que el administrador marcó como útil para «' + x.pregunta + '»: ' + x.respuesta;
  }).join('\n');
}

function mismaFecha(a, b) { var x = new Date(a).getTime(), y = new Date(b).getTime(); return String(a) === String(b) || (isFinite(x) && isFinite(y) && Math.abs(x - y) < 1500); }

// 👍 / 👎 de una respuesta; con corrección del administrador queda una lección nueva.
function agenteValorar(q, b) {
  var valor = b.valor === 'si' || b.valor === true || b.valor === 'up' ? 'si' : b.valor === 'no' || b.valor === false || b.valor === 'down' ? 'no' : '';
  if (!valor) throw err('Valoración inválida (si / no)', 400);
  var quien = q.admin ? 'admin' : (q.auditor ? q.auditor.sap : '');
  // Se busca la respuesta por su fecha exacta; si la hoja la guardó como fecha, la más cercana (< 1,5 s)
  var t = tabla('lecciones'), cand = t.filas().filter(function (f) { return mismaFecha(f.fecha, b.id) && String(f.quien) === String(quien) && ['', 'si', 'no'].indexOf(String(f.util || '')) >= 0; });
  var dist = function (f) { return String(f.fecha) === String(b.id) ? -1 : Math.abs(new Date(f.fecha).getTime() - new Date(b.id).getTime()); };
  var fila = cand.sort(function (x, y) { return dist(x) - dist(y); })[0];
  if (fila) { fila.util = valor; t.actualizar(fila); }
  var correccion = String(b.correccion || '').trim().slice(0, 1500), leccion = false;
  if (correccion.length >= 5 && q.admin) {
    t.agregar({ fecha: new Date().toISOString(), quien: 'correccion', pregunta: texto((fila && fila.pregunta) || b.pregunta || '', 500), respuesta: correccion, util: 'leccion' });
    leccion = true;
  }
  return { ok: true, valorada: !!fila, leccion: leccion, mensaje: leccion ? 'Gracias: la corrección quedó como lección y Arrego la usará.' : 'Gracias: quedó anotado.' };
}

// Revisa los registros de las últimas 4 semanas y guarda los patrones como lecciones (corre cada lunes).
function aprenderSemanal() {
  PropertiesService.getScriptProperties().setProperty('ARREGO_APRENDIO', hoyCol());
  var d = datosTablero(), hoy = hoyCol(), desde = sumarDias(hoy, -28);
  var c = compararPeriodos(d, desde, '', '');
  var t = c.tablero, pats = [];
  t.pareto.filter(function (p) { return p.n >= 2; }).slice(0, 3).forEach(function (p) {
    var antes = (c.pareto.filter(function (x) { return x.item === p.item; })[0] || {}).antes || 0;
    pats.push(['hallazgo repetido ' + p.item, 'En las últimas 4 semanas «' + p.item + '» salió ' + p.n + ' veces (antes ' + antes + '). Sugerencia: reforzarlo en la charla de turno y revisarlo primero en el chequeo en muelle.']);
  });
  c.reincidencias.slice(0, 3).forEach(function (r) { pats.push(['reincidencia ' + r.auditor + ' ' + r.item, r.auditor + ' repite «' + r.item + '» ' + r.n + ' veces (última ' + r.ultima + '). Sugerencia: retroalimentación en piso y chequeo semanal hasta cerrar.']); });
  t.auditores.filter(function (a) { return a.semaforo === 'rojo' || a.semaforo === 'amarillo'; }).slice(0, 5).forEach(function (a) {
    pats.push(['auditor con alertas ' + a.nombre, a.nombre + ' (SAP ' + a.sap + ') está en ' + a.semaforo + ': ' + a.alertas.join(', ') + '. Sugerencia: plan de seguimiento con frecuencia ' + (a.semaforo === 'rojo' ? 'semanal' : 'quincenal') + '.']);
  });
  var r = t.resumen;
  if (r.reclamos) pats.push(['reclamos de tienda', r.reclamos + ' reclamos en 4 semanas (críticos ' + r.criticos + ', abiertos ' + r.abiertos + ')' + (Object.keys(r.tiposReclamo).length ? '; tipos: ' + Object.keys(r.tiposReclamo).map(function (k) { return k + ' ' + r.tiposReclamo[k]; }).join(', ') : '') + '. Sugerencia: causa raíz con 5 porqués para cada crítico.']);
  c.cambios.filter(function (x) { return x.estado === 'empeora'; }).forEach(function (x) { pats.push(['indicador que empeora ' + x.indicador, x.indicador + ' pasó de ' + x.antes + x.unidad + ' a ' + x.ahora + x.unidad + '. Sugerencia: buscar la causa con el Pareto y el auditor que más pesa.']); });
  var vals = leccionesTodas().filter(function (f) { return f.util === 'no' && String(f.fecha).slice(0, 10) >= desde; });
  if (vals.length) pats.push(['respuestas que no sirvieron', 'Al administrador no le sirvieron ' + vals.length + ' respuesta(s) sobre: ' + vals.slice(-5).map(function (f) { return '«' + String(f.pregunta).slice(0, 60) + '»'; }).join(', ') + '. Sugerencia: ser más concreto, con cifras y responsables.']);
  var t2 = tabla('lecciones'), ya = {}, guardadas = 0;
  leccionesTodas().forEach(function (f) { if (f.util === 'patron') ya[f.pregunta] = 1; });
  pats.forEach(function (p) {
    var preg = 'Semana ' + hoy + ' · ' + p[0];
    if (ya[preg]) return;
    t2.agregar({ fecha: new Date().toISOString(), quien: 'aprendizaje', pregunta: texto(preg, 500), respuesta: texto(p[1], 2000), util: 'patron' });
    ya[preg] = 1; guardadas++;
  });
  return { guardadas: guardadas, patrones: pats.map(function (p) { return p[1]; }) };
}

// Aprendizaje autónomo sin activador propio: la primera consulta del administrador de cada semana
// corre aprenderSemanal() (si el lunes ya lo corrió el resumen semanal, no se repite).
function aprenderSiToca() {
  var pr = PropertiesService.getScriptProperties(), ult = pr.getProperty('ARREGO_APRENDIO') || '';
  if (ult && diasEntre(ult, hoyCol()) < 7) return null;
  pr.setProperty('ARREGO_APRENDIO', hoyCol());
  try { return aprenderSemanal(); } catch (x) { return null; /* aprender no frena la respuesta */ }
}

// ---------------------------------------------------------------- acciones «agente_…» (una línea en el despachador)
function agenteAccion(q, a, b) {
  if (a === 'agente_valorar') return conCandado(function () { return agenteValorar(q, b); });
  if (a === 'agente_habilidades') return { habilidades: habilidadesLista().filter(function (h) { return q.admin || !h.solo_admin; }) };
  if (!q.admin) throw err('Solo el administrador puede hacer esto', 403);
  if (a === 'agente_aprender') return conCandado(aprenderSemanal);
  if (a === 'agente_hoja') return cronogramaHoja(b);
  if (a === 'agente_lecciones') return { lecciones: leccionesTodas().filter(function (f) { return ['leccion', 'patron'].indexOf(String(f.util)) >= 0; }).slice(-50).reverse().map(function (f) { return { fecha: f.fecha, tipo: f.util, pregunta: f.pregunta, respuesta: f.respuesta }; }) };
  throw err('Acción desconocida: ' + a, 400);
}

// ---- google/nube/Plantillas.gs ----
// Formatos personalizados («plantillas»): el administrador toma la foto de CUALQUIER formato en papel,
// la IA (Gemini o Groq con visión) copia su estructura y la app la muestra para revisarla antes de guardar.
// Quedan en la hoja «plantillas» y se asignan, se llenan, salen en PDF y cuentan en el tablero igual que los 5 fijos.
// Nada se borra: un formato se desactiva; al editarlo sube la versión y la anterior queda en Drive › Plantillas › Versiones.

var MAX_PLANTILLA = 45000; // caracteres del JSON (una celda de Sheets aguanta 50.000)
var CACHE_PLANTILLAS = 'plantillas_v1';
var plantillasCargadas = false;

// Lee la hoja (o la caché) y registra los personalizados en el motor de formatos. Se llama en cada petición.
function cargarPlantillas(forzar) {
  if (plantillasCargadas && !forzar) return PERSONALIZADOS;
  var c = CacheService.getScriptCache(), crudo = forzar ? null : c.get(CACHE_PLANTILLAS), lista = null;
  if (crudo) { try { lista = JSON.parse(crudo); } catch (x) { lista = null; } }
  if (!lista) {
    lista = tabla('plantillas').filas().map(function (p) { return { id: p.id, version: Number(p.version) || 1, activo: p.activo !== false && p.activo !== 'false', definicion: json(p.definicion, null) }; })
      .filter(function (p) { return p.definicion; });
    var s = JSON.stringify(lista);
    if (s.length < 95000) { try { c.put(CACHE_PLANTILLAS, s, 600); } catch (x) { /* sin caché */ } }
  }
  registrarFormatos(lista);
  plantillasCargadas = true;
  return PERSONALIZADOS;
}
function olvidarPlantillas() { try { CacheService.getScriptCache().remove(CACHE_PLANTILLAS); } catch (x) { /* nada */ } plantillasCargadas = false; }

function carpetaPlantillas() { return subcarpeta(carpetaRaiz(), 'Plantillas'); }

// Para la app: el administrador recibe todos (con los desactivados); el auditor, solo los activos.
function plantillasLista(q) {
  cargarPlantillas();
  var filas = {}; tabla('plantillas').filas().forEach(function (p) { filas[p.id] = p; });
  var l = PERSONALIZADOS.filter(function (f) { return q.admin || f.activo !== false; }).map(function (f) {
    var p = filas[f.id] || {};
    return { id: f.id, codigo: f.codigo, titulo: f.titulo, version: f.version, activo: f.activo !== false, actualizado: p.actualizado || '', foto_id: q.admin ? (p.foto_id || '') : '', definicion: f };
  });
  return { plantillas: l };
}

// 1) Foto → IA → borrador del formato (NO se guarda: el administrador lo revisa y luego usa plantilla_guardar)
function plantillaDesdeFoto(q, b) {
  var b64 = String(b.base64 || '').replace(/^data:[^,]+,/, '');
  if (b64.length < 2000) throw err('Falta la foto del formato', 400);
  var bytes = Utilities.base64Decode(b64);
  if (bytes.length > MAX_ESCANEO) throw err('La foto es muy grande (máx. 2,5 MB)', 413);
  limitarAgente(q);
  var archivo = subcarpeta(carpetaPlantillas(), 'Fotos').createFile(Utilities.newBlob(bytes, 'image/jpeg', 'Formato en papel ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmmss') + '.jpg'));

  var instrucciones = [
    'Eres Arrego, auditor senior de despacho de un CEDI (centro de distribución) en Colombia.',
    'CREAR PLANTILLA: te paso la FOTO de un formato en papel (vacío o llenado). NO transcribas lo que esté escrito a mano:',
    'copia su ESTRUCTURA (título, campos del encabezado, listas de chequeo, tablas, espacios de texto y firmas) para crear la versión digital.',
    'Reglas:',
    '- Respeta el orden y el texto de cada pregunta o ítem tal como está impreso (corrige solo la ortografía evidente).',
    '- Si el papel tiene nombre, logo o marca de una empresa, NO lo copies: escribe «CEDI» en su lugar.',
    '- Campos que pone la app sola: nombre del auditor ("de": "nombre"), SAP / cédula del auditor ("de": "sap"), nave ("de": "nave") y turno ("de": "turno").',
    '- Columnas o casillas Sí / No / N.A. o Cumple / No cumple → sección "checklist" con "escala": "sino". Calificaciones de 1 a 5 → "escala": "puntaje".',
    '- Marca "critico": true en los ítems de seguridad, inocuidad, cantidades, vencimientos o los que el papel resalte como críticos.',
    '- Tablas con varias filas para llenar (referencias, cantidades, novedades…) → sección "lineas" con sus "columnas" (tipo "texto", "numero", "fecha", "hora", "sino" u "opciones").',
    '- Espacios grandes para escribir (observaciones, compromisos, plan de acción) → sección "area".',
    '- Tipos de campo: "texto", "numero", "fecha", "hora", "opciones" (con "opciones": [...]), "area" (texto largo), "foto".',
    '- En "dudas" anota lo que no se lee bien, para que el administrador lo revise.',
    'Devuelve SOLO este JSON (sin texto antes ni después):',
    '{"formato": {"codigo": "código del papel, p. ej. FT-LOG-012 (si no tiene, invéntalo corto)", "titulo": "...", "subtitulo": "...", "corto": "nombre corto (máx. 40 letras)", "descripcion": "para qué sirve, en una frase", "instrucciones": "si el papel trae instrucciones",',
    ' "encabezado": [{"id": "placa", "etiqueta": "Placa del vehículo", "tipo": "texto", "requerido": true}, {"etiqueta": "Nombre del auditor", "de": "nombre"}],',
    ' "secciones": [{"tipo": "checklist", "titulo": "...", "escala": "sino", "items": [{"titulo": "...", "detalle": "...", "critico": false}]},',
    '   {"tipo": "campos", "titulo": "...", "campos": [{"etiqueta": "...", "tipo": "numero"}]},',
    '   {"tipo": "lineas", "titulo": "...", "columnas": [{"etiqueta": "...", "tipo": "texto"}, {"etiqueta": "¿Cumple?", "tipo": "sino", "critico": true}]},',
    '   {"tipo": "area", "etiqueta": "Observaciones"}],',
    ' "firmas": [{"etiqueta": "Firma del auditor", "pie": "Nombre y SAP"}]},',
    ' "confianza": número de 0 a 1, "dudas": ["..."]}',
  ].join('\n');

  var pr = PropertiesService.getScriptProperties(), gk = pr.getProperty('GEMINI_KEY'), qk = pr.getProperty('GROQ_KEY') || pr.getProperty('NUBE_KEY');
  var vacio = function (dudas, modelo) {
    var r = limpiarPlantilla({ titulo: 'FORMATO NUEVO', secciones: [{ tipo: 'checklist', titulo: 'Lista de chequeo', items: [{ titulo: 'Primer ítem a verificar' }] }] });
    return { borrador: r.formato, foto_id: archivo.getId(), avisos: r.avisos, dudas: dudas, modelo: modelo, confianza: 0 };
  };
  if (!gk && !qk) return vacio(['La nube no tiene llaves de IA: arma el formato a mano en la pantalla de revisión (la foto quedó guardada en Drive › Plantillas › Fotos).'], 'sin IA');
  var errores = [], crudo = '', modelo = '';
  if (gk) { try { crudo = visionGemini(gk, pr.getProperty('GEMINI_MODELO'), b64, instrucciones); modelo = 'Gemini'; } catch (x) { errores.push('Gemini: ' + x.message); } }
  if (!crudo && qk) { try { crudo = visionGroq(qk, pr.getProperty('GROQ_VISION') || MODELO_VISION_GROQ, b64, instrucciones); modelo = 'Groq'; } catch (x) { errores.push('Groq: ' + x.message); } }
  if (!crudo) return vacio(['La IA no pudo leer la foto ahora (' + errores.join(' · ').slice(0, 160) + '). Arma el formato a mano o vuelve a intentar.'], 'sin respuesta');

  var r = jsonDeTexto(crudo);
  var def = r && typeof r.formato === 'object' ? r.formato : r;
  if (!def || (!def.titulo && !def.secciones)) return vacio(['La IA no devolvió la estructura del formato. Arma el formato a mano o toma otra foto más derecha y con buena luz.'], modelo);
  var limpio = limpiarPlantilla(def);
  var dudas = (Array.isArray(r.dudas) ? r.dudas : []).map(function (x) { return texto(x, 200); }).slice(0, 12);
  return { borrador: limpio.formato, foto_id: archivo.getId(), avisos: limpio.avisos, dudas: dudas, modelo: modelo, confianza: Math.max(0, Math.min(1, Number(r.confianza) || 0)) };
}

// 2) Guardar (crear o editar) después de la revisión del administrador. Al editar, versión + 1.
function plantillaGuardar(b) {
  var t = tabla('plantillas'), lista = t.filas(), ahora = new Date().toISOString();
  var entrada = b.plantilla && typeof b.plantilla === 'object' ? b.plantilla : null;
  if (!entrada) throw err('Falta el formato', 400);
  // Un id que no está en la hoja (p. ej. una plantilla que propuso Arrego) se guarda como formato nuevo
  var previa = entrada.id ? lista.filter(function (p) { return p.id === String(entrada.id); })[0] || null : null;
  var id = previa ? previa.id : 'p-' + aleatorio(6).toLowerCase();
  var version = previa ? (Number(previa.version) || 1) + 1 : 1;
  var copia = JSON.parse(JSON.stringify(entrada)); copia.id = id; if (!previa && copia.codigo === 'PLANTILLA') delete copia.codigo; copia.version = version; copia.activo = previa ? previa.activo !== false && previa.activo !== 'false' : true;
  var r = limpiarPlantilla(copia, { id: id });
  var def = r.formato;
  if (!def.secciones.some(function (s) { return s.tipo !== 'area'; }) && def.encabezado.length < 4) r.avisos.push('El formato quedó con muy poco contenido: revísalo.');
  var cuerpo = JSON.stringify(def);
  if (cuerpo.length > MAX_PLANTILLA) throw err('El formato es demasiado grande: quita ítems o secciones', 413);
  var codigoRepetido = lista.filter(function (p) { return p.id !== id && String(p.codigo).toLowerCase() === def.codigo.toLowerCase(); })[0];
  if (codigoRepetido) throw err('Ya existe un formato con el código ' + def.codigo + ' (' + codigoRepetido.titulo + ')', 409);
  if (previa) {
    // La versión anterior no se pierde: queda en Drive › Plantillas › Versiones
    try { subcarpeta(carpetaPlantillas(), 'Versiones').createFile(Utilities.newBlob(String(previa.definicion || ''), 'application/json', id + ' v' + (Number(previa.version) || 1) + ' ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmmss') + '.json')); } catch (x) { /* sigue */ }
    previa.codigo = def.codigo; previa.titulo = def.titulo; previa.definicion = cuerpo; previa.version = version; previa.actualizado = ahora; previa.por = 'admin';
    if (b.foto_id && /^[\w-]{20,}$/.test(String(b.foto_id))) previa.foto_id = String(b.foto_id);
    t.actualizar(previa);
  } else {
    t.agregar({ id: id, codigo: def.codigo, titulo: def.titulo, definicion: cuerpo, version: version, activo: true, creado: ahora, actualizado: ahora, por: 'admin', foto_id: /^[\w-]{20,}$/.test(String(b.foto_id || '')) ? String(b.foto_id) : '' });
  }
  olvidarPlantillas(); cargarPlantillas(true);
  return { plantilla: { id: id, codigo: def.codigo, titulo: def.titulo, version: version, activo: def.activo, definicion: def }, avisos: r.avisos };
}

// 3) Activar / desactivar (nunca se borra)
function plantillaEstado(b) {
  var t = tabla('plantillas'), p = t.filas().filter(function (x) { return x.id === String(b.id || ''); })[0];
  if (!p) throw err('No encontré ese formato', 404);
  p.activo = b.activo === true || b.activo === 'true';
  p.actualizado = new Date().toISOString();
  var def = json(p.definicion, null); if (def) { def.activo = p.activo; p.definicion = JSON.stringify(def); }
  t.actualizar(p);
  olvidarPlantillas(); cargarPlantillas(true);
  return { ok: true, id: p.id, activo: p.activo };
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
