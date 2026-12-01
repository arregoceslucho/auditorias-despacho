// Formatos de auditoría de despacho — CEDI.
// Este archivo lo usan IGUAL la app (llenar y ver), la nube de Apps Script (calcular y hacer el PDF)
// y las pruebas. Por eso no usa nada del navegador: solo datos y funciones puras.
// (Al publicar la nube, google/publicar/armar.js le quita las palabras «export».)

export const VERSION_FORMATOS = 1;
export const EMPRESA = 'Operación Logística Centro de Distribución (CEDI): ______________________________';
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
    id: 'f1', codigo: 'FORMATO 1', titulo: 'EVALUACIÓN DE DESEMPEÑO – AUDITORES DE DESPACHO', subtitulo: 'EVALUACIÓN MENSUAL DE DESEMPEÑO Y KPIs', corto: 'Evaluación mensual (KPIs)', categoria: 'Desempeño del auditor',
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
    id: 'f2', codigo: 'FORMATO 2', titulo: 'AUDITORÍA AL AUDITOR – VERIFICACIÓN EN MUELLE', subtitulo: 'LISTA DE CHEQUEO DE OBSERVACIÓN EN PISO', corto: 'Chequeo en muelle (3 a 5 pallets)', categoria: 'Despacho y muelle',
    descripcion: 'Inspección aleatoria de 3 a 5 pallets ya liberados por el auditor antes de su cargue al vehículo.',
    instrucciones: 'Realizar una inspección aleatoria de 3 a 5 pallets ya liberados por el auditor antes de su cargue al vehículo.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha de Inspección', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'hora_turno', etiqueta: 'Hora / Turno', tipo: 'texto', de: 'turno' },
      { id: 'auditor', etiqueta: 'Auditor Evaluado', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'ruta', etiqueta: 'Ruta / Tienda Destino Auditada', tipo: 'texto', requerido: true, lista: 'ruta' },
      { id: 'muelle', etiqueta: 'Muelle / Zona de Precargue', tipo: 'texto' },
      { id: 'supervisor', etiqueta: 'Supervisor que Inspecciona', tipo: 'texto', requerido: true },
    ],
    secciones: [{ tipo: 'pallets', min: 3, max: 5, items: ITEMS_PALLET }, { tipo: 'reproceso' }, { tipo: 'area', id: 'compromisos', etiqueta: 'Compromisos de Mejora Inmediata / Retroalimentación en Piso' }],
    firmas: [{ id: 'firma_supervisor', etiqueta: 'Firma del Supervisor', pie: 'Nombre y Cargo' }, { id: 'firma_auditor', etiqueta: 'Firma del Auditor', pie: 'Nombre y Cédula' }],
  },
  {
    id: 'f3', codigo: 'FORMATO 3', titulo: 'AUDITORÍA DE CARGUE Y VEHÍCULO', subtitulo: 'INSPECCIÓN DEL VEHÍCULO, CARGUE, TEMPERATURA Y PRECINTO', corto: 'Cargue de vehículo y precinto', categoria: 'Cargue y transporte',
    descripcion: 'Vehículo apto, estibas completas y en orden de entrega, temperatura (fríos) y número de precinto con foto.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'auditor', etiqueta: 'Auditor', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'nave', etiqueta: 'Nave', tipo: 'opciones', opciones: NAVES, de: 'nave' },
      { id: 'placa', etiqueta: 'Placa del vehículo', tipo: 'texto', requerido: true, mayusculas: true },
      { id: 'conductor', etiqueta: 'Conductor', tipo: 'texto' },
      { id: 'transportadora', etiqueta: 'Transportadora', tipo: 'texto' },
      { id: 'ruta', etiqueta: 'Ruta / Tiendas', tipo: 'texto', requerido: true, lista: 'ruta' },
      { id: 'muelle', etiqueta: 'Muelle', tipo: 'texto' },
      { id: 'operadores', etiqueta: 'Operador(es) de cargue', tipo: 'texto', lista: 'operador' },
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
    id: 'f4', codigo: 'FORMATO 4', titulo: 'CONTEO CIEGO DE PALLET – VERIFICACIÓN DE PICKING', subtitulo: 'EXACTITUD POR LÍNEA ANTES DE LIBERAR', corto: 'Conteo ciego de pallet', categoria: 'Picking e inventario',
    descripcion: 'Se cuenta primero (sin ver el sistema) y después se compara: faltantes, sobrantes y trocados por línea.',
    instrucciones: 'Cuente primero lo que hay físicamente (columna «Contado»). Solo después escriba la cantidad del sistema o manifiesto.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'auditor', etiqueta: 'Auditor', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
      { id: 'pallet', etiqueta: 'Pallet / Etiqueta (LPN)', tipo: 'texto', requerido: true, mayusculas: true },
      { id: 'tienda', etiqueta: 'Tienda destino', tipo: 'texto', requerido: true, lista: 'tienda' },
      { id: 'tarea', etiqueta: 'Pedido / Tarea', tipo: 'texto' },
      { id: 'picker', etiqueta: 'Operador de picking', tipo: 'texto', lista: 'operador' },
    ],
    secciones: [{ tipo: 'lineas', min: 1, max: 60 }, { tipo: 'liberacion' }, { tipo: 'area', id: 'observaciones', etiqueta: 'Observaciones / Corrección hecha' }],
    firmas: [{ id: 'firma_auditor', etiqueta: 'Firma del Auditor', pie: 'Nombre y SAP' }],
  },
  {
    id: 'f5', codigo: 'FORMATO 5', titulo: 'NOVEDAD / RECLAMO DE TIENDA', subtitulo: 'REGISTRO, CAUSA RAÍZ Y PLAN DE ACCIÓN', corto: 'Reclamo de tienda y causa raíz', categoria: 'Reclamos de tienda',
    descripcion: 'Registra cada reclamo (faltante, sobrante, trocado, avería, vencido), su causa raíz y la acción. Alimenta los KPIs 1 y 3.',
    encabezado: [
      { id: 'fecha', etiqueta: 'Fecha del reclamo', tipo: 'fecha', requerido: true, hoy: true },
      { id: 'tienda', etiqueta: 'Tienda', tipo: 'texto', requerido: true, lista: 'tienda' },
      { id: 'ruta', etiqueta: 'Ruta', tipo: 'texto', lista: 'ruta' },
      { id: 'fecha_despacho', etiqueta: 'Fecha de despacho', tipo: 'fecha' },
      { id: 'auditor', etiqueta: 'Auditor que liberó', tipo: 'auto', de: 'nombre' },
      { id: 'sap', etiqueta: 'SAP del Auditor', tipo: 'auto', de: 'sap' },
    ],
    secciones: [
      { tipo: 'campos', titulo: 'Novedad', campos: [
        { id: 'tipo', etiqueta: 'Tipo de novedad', tipo: 'opciones', opciones: TIPOS_NOVEDAD, requerido: true },
        { id: 'critico', etiqueta: '¿Es reclamo crítico? (vencido, aplastado o mal paletizado)', tipo: 'opciones', opciones: ['No', 'Sí'] },
        { id: 'sku', etiqueta: 'Código SAP del artículo (SKU)', tipo: 'texto', lista: 'articulo' },
        { id: 'descripcion', etiqueta: 'Artículo / producto', tipo: 'texto', lista: 'producto' },
        { id: 'operadores', etiqueta: 'Operador(es) que armó / cargó', tipo: 'texto', lista: 'operador' },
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
export const PERSONALIZADOS = [];
export const formato = (id) => FORMATOS.find((f) => f.id === id) || PERSONALIZADOS.find((f) => f.id === id) || null;
export const esPersonalizado = (id) => /^p-[a-z0-9]{4,12}$/.test(String(id || ''));
// Carga (o recarga) los personalizados. lista: definiciones, o filas { id, version, activo, definicion }.
export function registrarFormatos(lista = []) {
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
export const formatosDisponibles = ({ todos = false } = {}) => FORMATOS.concat(PERSONALIZADOS.filter((f) => todos || f.activo !== false));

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
  if (/supervisor|firma|evaluador|jefe|conductor|operador|articulo|producto|sku|material|referencia/.test(e)) return ''; // «Código SAP del artículo» no es el SAP del auditor
  if (/\bsap\b|id empleado|codigo del auditor/.test(e)) return 'sap';
  if (/\bauditor\b/.test(e) && !/cedula/.test(e)) return 'nombre';
  if (/^(cedi \/ )?nave\b/.test(e)) return 'nave';
  if (/^turno\b/.test(e)) return 'turno';
  return '';
}

// Valida y limpia la estructura que propone la IA (o la que edita el administrador). Función pura:
// la usan la nube (antes de guardar) y la app (al cargar y al revisar). Devuelve { formato, avisos }.
export function limpiarPlantilla(x, { id = '' } = {}) {
  const avisos = [];
  const src = x && typeof x === 'object' ? (x.formato && typeof x.formato === 'object' ? x.formato : x) : {};
  const usados = new Set(['auditor', 'sap', 'nave', 'turno', 'fecha', 'kpis', 'pallets', 'lineas', 'reproceso', 'liberado', 'foto_escaneo', 'evidencias']);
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
    if (o.tipo === 'texto' && LISTAS_VALIDAS.includes(c.lista)) o.lista = c.lista; // lista desplegable que aprende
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
        if (o.tipo === 'texto' && LISTAS_VALIDAS.includes(c.lista)) o.lista = c.lista;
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
  // Categoría (filtro de la pestaña Plantillas), de dónde salió (f2, c-…) y la fuente confiable del catálogo
  const categoria = txtP(src.categoria, 40); if (categoria) f.categoria = categoria;
  const origen = txtP(src.origen, 40); if (/^(f[1-5]|c-[\w-]{1,36})$/.test(origen)) f.origen = origen;
  const fuente = (Array.isArray(src.fuente) ? src.fuente : []).slice(0, 6).filter((x) => x && typeof x === 'object')
    .map((x) => ({ titulo: txtP(x.titulo, 120), url: /^https:\/\/[^\s"'<>]{4,300}$/.test(String(x.url || '')) ? String(x.url) : '' })).filter((x) => x.titulo || x.url);
  if (fuente.length) f.fuente = fuente;
  return { formato: f, avisos };
}

// ---------------------------------------------------------------------------------------------
// LISTAS DESPLEGABLES QUE APRENDEN: tipos de valores que la nube cuenta en la hoja «catalogos» y que la app
// ofrece con <datalist> (también sin señal). Un campo de texto usa una lista si su definición trae «lista»
// o si su etiqueta lo dice (p. ej. «Código SAP del artículo», «Operador», «Tienda», «Ruta»).
export const TIPOS_LISTA = ['articulo', 'producto', 'operador', 'tienda', 'ruta'];
export const NOMBRES_LISTA = { articulo: 'Artículos (código SAP)', producto: 'Productos', operador: 'Operadores', tienda: 'Tiendas', ruta: 'Rutas' };
const LISTAS_VALIDAS = TIPOS_LISTA.concat(['ninguna']);
const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
export function listaDeCampo(c) {
  if (!c || typeof c !== 'object' || c.de || c.tipo === 'auto') return '';
  if (TIPOS_LISTA.includes(c.lista)) return c.lista;
  if (c.lista === 'ninguna' || (c.tipo && c.tipo !== 'texto')) return '';
  const e = sinTildes(c.etiqueta).toLowerCase().trim();
  if (/\bsku\b|codigo sap|sap del articulo|codigo del (articulo|producto)|^referencia\b/.test(e)) return 'articulo';
  if (/operador|picker|alistador|montacarguista|quien (armo|cargo)/.test(e)) return 'operador';
  if (/^ruta\b/.test(e)) return 'ruta';
  if (/\btienda\b/.test(e)) return 'tienda';
  if (/^(articulo|producto)\b|^descripcion( del (articulo|producto))?$/.test(e)) return 'producto';
  return '';
}
// Clave para no repetir valores («ara 12» = «ARA  12» = «Ará 12»)
export const claveCatalogo = (v) => sinTildes(v).replace(/\s+/g, ' ').trim().toUpperCase();
// Valores de las listas que trae un formato lleno: [{ tipo, valor, descripcion }] (descripcion: la del artículo)
export function valoresCatalogo(fid, d) {
  const f = formato(fid); if (!f || !d || typeof d !== 'object') return [];
  const out = [], vistos = new Set();
  const limpio = (v, max = 80) => (v === null || v === undefined || typeof v === 'object' ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));
  const nada = (v) => !v || /^(n\/?a|-+|—|\.+|ninguno|ninguna|no aplica|sin dato|x)$/i.test(v);
  const poner = (tipo, v, desc) => {
    const partes = tipo === 'operador' ? limpio(v, 200).split(/\s*[,;/+]\s*|\s+y\s+/i) : [v];
    for (const p of partes) {
      const valor = limpio(p); if (nada(valor) || (tipo !== 'articulo' && valor.length < 2)) continue;
      const k = tipo + '|' + claveCatalogo(valor); if (vistos.has(k)) continue; vistos.add(k);
      out.push({ tipo, valor, descripcion: tipo === 'articulo' ? limpio(desc, 120) : '' });
    }
  };
  const grupo = (campos, obj) => {
    const prod = campos.find((c) => listaDeCampo(c) === 'producto');
    for (const c of campos) { const t = listaDeCampo(c); if (t) poner(t, obj[c.id], t === 'articulo' && prod ? obj[prod.id] : ''); }
  };
  grupo(f.encabezado, d);
  for (const s of f.secciones) {
    if (s.tipo === 'campos') grupo(s.campos, d);
    if (s.tipo === 'pallets') for (const p of d.pallets || []) { if (p) { poner('articulo', p.sap, p.articulo); poner('producto', p.articulo); poner('operador', p.operador); } }
    if (s.tipo === 'lineas' && s.columnas) { for (const fila of d[s.id] || []) if (fila && typeof fila === 'object') grupo(s.columnas, fila); }
    else if (s.tipo === 'lineas') { for (const l of d.lineas || []) if (l) { poner('articulo', l.sku, l.descripcion); poner('producto', l.descripcion); poner('operador', l.operador); } }
  }
  return out.slice(0, 200);
}

// «Copiar y editar» un formato fijo: lo pasa al esquema de los personalizados (los fijos no se modifican).
// Lo que solo existe en los fijos se convierte: KPIs → lista con puntaje, pallets → lista + tabla de pallets,
// conteo ciego → tabla de líneas, liberación y reproceso → campos con opciones.
export function plantillaDesdeFijo(fid) {
  const f = FORMATOS.find((x) => x.id === fid); if (!f) throw new Error('Formato desconocido: ' + fid);
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const secciones = [];
  for (const s of f.secciones) {
    if (s.tipo === 'kpis') secciones.push({ tipo: 'checklist', titulo: 'Indicadores (KPIs)', escala: 'puntaje', items: KPIS.map((k) => ({ titulo: k.nombre, texto: `${k.mide} Meta: ${k.meta}. Peso ${Math.round(k.peso * 100)} %.`, critico: k.peso >= 0.2 })) });
    if (s.tipo === 'pallets') {
      secciones.push({ tipo: 'checklist', titulo: 'Aspectos a verificar en el pallet liberado', escala: 'sino', items: s.items.map((it) => ({ titulo: it.titulo, texto: it.texto, critico: it.critico })) });
      secciones.push({ tipo: 'lineas', titulo: 'Pallets revisados', min: s.min, max: s.max, filas: s.max, columnas: [{ etiqueta: 'Pallet / etiqueta', tipo: 'texto' }, { etiqueta: 'Código SAP del artículo', tipo: 'texto', lista: 'articulo' }, { etiqueta: 'Artículo / producto', tipo: 'texto', lista: 'producto' }, { etiqueta: 'Operador que armó', tipo: 'texto', lista: 'operador' }, { etiqueta: 'Hallazgo', tipo: 'texto' }, { etiqueta: '¿Aprobado?', tipo: 'sino', critico: true }] });
    }
    if (s.tipo === 'reproceso') secciones.push({ tipo: 'campos', titulo: 'Reproceso', campos: [{ etiqueta: '¿Requiere reproceso inmediato?', tipo: 'opciones', opciones: ['No', 'Sí'] }] });
    if (s.tipo === 'checklist') secciones.push({ tipo: 'checklist', titulo: s.titulo, escala: 'sino', items: s.items.map((it) => ({ titulo: it.titulo, texto: it.texto + (it.soloFrios ? ' (solo fríos)' : ''), critico: it.critico })) });
    if (s.tipo === 'campos') secciones.push({ tipo: 'campos', titulo: s.titulo, campos: copia(s.campos) });
    if (s.tipo === 'lineas') secciones.push({ tipo: 'lineas', titulo: 'Líneas contadas', min: 1, max: s.max || 30, filas: 15, columnas: [{ etiqueta: 'Código SAP del artículo', tipo: 'texto', lista: 'articulo' }, { etiqueta: 'Artículo / producto', tipo: 'texto', lista: 'producto' }, { etiqueta: 'Contado', tipo: 'numero' }, { etiqueta: 'Sistema', tipo: 'numero' }, { etiqueta: '¿Cuadra?', tipo: 'sino', critico: true }, { etiqueta: 'Operador', tipo: 'texto', lista: 'operador' }, { etiqueta: 'Obs.', tipo: 'texto' }] });
    if (s.tipo === 'liberacion') secciones.push({ tipo: 'campos', titulo: 'Liberación', campos: [{ etiqueta: '¿Se liberó el pallet?', tipo: 'opciones', opciones: ['Sí', 'No, reproceso'], requerido: true }] });
    if (s.tipo === 'area') secciones.push({ tipo: 'area', id: s.id, etiqueta: s.etiqueta });
  }
  return { codigo: `${f.codigo}-P`, titulo: f.titulo, subtitulo: f.subtitulo, corto: `${f.corto} (personalizado)`.slice(0, 60), descripcion: f.descripcion, instrucciones: f.instrucciones,
    categoria: f.categoria, origen: f.id, encabezado: copia(f.encabezado), secciones, firmas: copia(f.firmas || []) };
}
// Campos de artículo y operador que se agregan a los formatos personalizados nuevos (se pueden quitar en el editor)
export const SECCION_ARTICULO = () => ({ tipo: 'campos', titulo: 'Artículo y operador', campos: [
  { id: 'sap_articulo', etiqueta: 'Código SAP del artículo', tipo: 'texto', lista: 'articulo' },
  { id: 'articulo', etiqueta: 'Artículo / producto', tipo: 'texto', lista: 'producto' },
  { id: 'operadores', etiqueta: 'Operador(es) (quien armó / cargó)', tipo: 'texto', lista: 'operador' }] });
export function tieneCamposArticulo(def) {
  const todos = [...(def?.encabezado || []), ...(def?.secciones || []).flatMap((s) => s.campos || s.columnas || [])];
  return ['articulo', 'producto', 'operador'].every((t) => todos.some((c) => listaDeCampo(c) === t));
}

// Pone en los datos lo que le falte según la definición (p. ej. un borrador de una versión anterior del formato)
export function completarDatos(fid, d) {
  const f = formato(fid); if (!f || !d) return d;
  const base = datosIniciales(fid, {});
  for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
  for (const s of f.secciones) {
    if (s.tipo === 'checklist') d[s.id] = s.items.map((it) => (Array.isArray(d[s.id]) ? d[s.id].find((x) => x && x.n === it.n) : null) || { n: it.n, valor: '', obs: '' });
    if (s.tipo === 'lineas' && s.columnas && !Array.isArray(d[s.id])) d[s.id] = [filaVacia(s)];
    // Registros y borradores de antes de los campos de artículo y operador
    if (s.tipo === 'pallets' && Array.isArray(d.pallets)) for (const p of d.pallets) { if (p && typeof p === 'object') for (const k of ['sap', 'articulo', 'operador']) if (p[k] === undefined) p[k] = ''; }
    if (s.tipo === 'lineas' && !s.columnas && Array.isArray(d.lineas)) for (const l of d.lineas) { if (l && typeof l === 'object' && l.operador === undefined) l.operador = ''; }
  }
  return d;
}
export const filaVacia = (s) => Object.fromEntries((s.columnas || []).map((c) => [c.id, '']));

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
    if (s.tipo === 'lineas') { if (s.columnas) d[s.id] = Array.from({ length: Math.max(1, s.min || 0) }, () => filaVacia(s)); else d.lineas = [lineaVacia()]; }
    if (s.tipo === 'reproceso') d.reproceso = '';
    if (s.tipo === 'liberacion') d.liberado = '';
    if (s.tipo === 'area') d[s.id] = '';
  }
  d.evidencias = []; // sección «Evidencia» (fotos y videos cortos): va en TODOS los formatos, fijos y personalizados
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
    if (s.tipo === 'lineas' && s.columnas) d[s.id] = Array.from({ length: s.filas || 10 }, () => filaVacia(s));
  }
  return d;
}
// Pallet del Formato 2: sap = código SAP del artículo con hallazgo, articulo = producto, operador = quien armó el pallet
export const palletVacio = (n) => ({ id: 'Pallet ' + n, sap: '', articulo: '', operador: '', items: ITEMS_PALLET.map((it) => ({ n: it.n, valor: '', obs: '', foto: '' })) });
export const lineaVacia = () => ({ sku: '', descripcion: '', contado: '', sistema: '', trocado: false, operador: '', obs: '' });

const numero = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

// ---------------------------------------------------------------------------------------------
// Cálculos de cada formato. Devuelve { resumen (texto corto), nota, nivel, conformidad, ... , hallazgos: [] }
export function calcular(fid, d) {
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
          const extra = [p.sap || p.articulo ? `Artículo ${[p.sap, p.articulo].filter(Boolean).join(' ')}` : '', p.operador ? `Operador ${p.operador}` : ''].filter(Boolean).join(' · ');
          m.hallazgos.push({ item: `${p.id} · ${it.n}. ${def?.titulo || ''}`, texto: [it.obs || def?.texto || '', extra].filter(Boolean).join(' · '), critico: !!def?.critico, foto: it.foto || '', sap: p.sap || '', operador: p.operador || '' });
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
        m.hallazgos.push({ item: `${l.sku || 'Sin código'} ${l.descripcion || ''}`.trim(), texto: [dif < 0 ? `Faltan ${-dif}` : '', dif > 0 ? `Sobran ${dif}` : '', l.trocado ? 'Trocado' : '', l.obs || '', l.operador ? `Operador ${l.operador}` : ''].filter(Boolean).join(' · '), critico: true, sap: l.sku || '', operador: l.operador || '' });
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
    m.hallazgos.push({ item: `${d.tipo || 'Novedad'} · ${d.tienda || ''}`, texto: `${d.sku || ''} ${d.descripcion || ''} · ${m.cantidad} · ${d.responsable_area || 'origen por definir'}${d.operadores ? ' · operador ' + d.operadores : ''}`.trim(), critico, sap: d.sku || '', operador: d.operadores || '' });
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
        const datosPallet = enBlanco ? 'Código SAP del artículo: __________ · Artículo / producto: ____________________ · Operador que armó: ______________'
          : [p.sap ? `Código SAP del artículo: ${esc(p.sap)}` : '', p.articulo ? `Artículo / producto: ${esc(p.articulo)}` : '', p.operador ? `Operador que armó: ${esc(p.operador)}` : ''].filter(Boolean).join(' · ');
        partes.push(`<table class="t"><tr><th colspan="4">${esc(p.id)}</th></tr>${datosPallet ? `<tr><td colspan="4">${datosPallet}</td></tr>` : ''}<tr><th>N°</th><th>Aspecto a Verificar en el Pallet Liberado</th><th>Cumple</th><th>Observaciones / Hallazgo</th></tr>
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
      partes.push(`<table class="t"><tr><th>Código SAP</th><th>Artículo / producto</th><th>Contado</th><th>Sistema</th><th>Diferencia</th><th>Trocado</th><th>Operador</th><th>Obs.</th></tr>
        ${(enBlanco ? Array.from({ length: 15 }, lineaVacia) : (d.lineas || []).filter((l) => l.sku || l.contado !== '')).map((l) => { const dif = numero(l.contado) !== null && numero(l.sistema) !== null ? numero(l.contado) - numero(l.sistema) : ''; return `<tr><td>${esc(l.sku)}</td><td>${esc(l.descripcion)}</td><td class="c">${esc(l.contado)}</td><td class="c">${esc(l.sistema)}</td><td class="c ${dif ? 'mal' : ''}">${dif === '' ? '' : dif > 0 ? '+' + dif : dif}</td><td class="c">${l.trocado ? '✘' : ''}</td><td>${esc(l.operador)}</td><td>${esc(l.obs)}</td></tr>`; }).join('')}
        <tr><td colspan="8"><b>Exactitud por línea:</b> ${m.exactitud ?? '—'}% · Faltantes ${m.faltantes} · Sobrantes ${m.sobrantes} · Trocados ${m.trocados}</td></tr></table>`);
    }
    if (s.tipo === 'liberacion') partes.push(`<p><b>¿Pallet liberado?</b> ${enBlanco ? '[ ] Sí [ ] No, reproceso' : esc(d.liberado)}</p>`);
    if (s.tipo === 'reproceso') { /* va en la tabla de totales */ }
    if (s.tipo === 'area') partes.push(`<div class="caja"><b>${esc(s.etiqueta)}:</b><br>${esc(d[s.id]).replace(/\n/g, '<br>') || '&nbsp;'}</div>`);
  }
  if ((fid === 'f3' || f.personalizado) && !enBlanco) partes.push(`<p><b>Resultado:</b> ${esc(m.resumen)}</p>`);
  if (f.personalizado && f.instrucciones) partes.unshift(`<p><i>Instrucciones: ${esc(f.instrucciones)}</i></p>`);
  partes.push(htmlEvidencias(d, { enBlanco, foto })); // sección «Evidencia» al final de cualquier formato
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

// ---------------------------------------------------------------------------------------------
// EVIDENCIA: fotos y videos cortos al final de TODOS los formatos (fijos y personalizados), aunque la
// definición no la traiga. datos.evidencias = [{ tipo: 'foto'|'video', clave ('local:…' en el celular; id de
// Drive ya enviado), nota, bytes, duracion (s, solo videos), fecha, miniatura (JPEG pequeño en data:),
// qr (PNG en data: con el enlace del video), nombre }]. La pantalla está en evidencia.js; la nube en Evidencia.gs.
export const LIMITES_EVIDENCIA = { fotos: 12, videos: 3, segundos: 30, bytesVideo: 20 * 1024 * 1024 };
const ID_DRIVE = /^[\w-]{20,80}$/;
const DATO_IMAGEN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
// Valida la lista (la usan la app y la nube antes de guardar): tipos, claves, topes y miniaturas seguras.
export function limpiarEvidencias(lista) {
  const out = [], cuenta = { foto: 0, video: 0 };
  for (const e of Array.isArray(lista) ? lista.slice(0, 40) : []) {
    if (!e || typeof e !== 'object' || (e.tipo !== 'foto' && e.tipo !== 'video')) continue;
    const clave = String(e.clave || '');
    if (!ID_DRIVE.test(clave) && !/^local:[\w-]{4,60}$/.test(clave)) continue;
    if (cuenta[e.tipo] >= (e.tipo === 'foto' ? LIMITES_EVIDENCIA.fotos : LIMITES_EVIDENCIA.videos)) continue;
    cuenta[e.tipo]++;
    const x = { tipo: e.tipo, clave, nota: txtP(e.nota, 200), bytes: Math.max(0, Math.round(Number(e.bytes) || 0)), fecha: txtP(e.fecha, 30) };
    if (e.tipo === 'video') x.duracion = Math.max(0, Math.round((Number(e.duracion) || 0) * 10) / 10);
    if (typeof e.miniatura === 'string' && e.miniatura.length <= 120000 && DATO_IMAGEN.test(e.miniatura)) x.miniatura = e.miniatura;
    if (typeof e.qr === 'string' && e.qr.length <= 30000 && DATO_IMAGEN.test(e.qr)) x.qr = e.qr;
    if (e.nombre) x.nombre = txtP(e.nombre, 90);
    out.push(x);
  }
  return out;
}
// Sección «Evidencia» del PDF: miniaturas de fotos y videos (3 por fila) con su enlace de Drive y el QR del video.
export function htmlEvidencias(d, { enBlanco = false, foto = () => '' } = {}) {
  if (enBlanco) return `<div class="caja"><b>Evidencia:</b> las fotos (máx. ${LIMITES_EVIDENCIA.fotos}) y los videos cortos (máx. ${LIMITES_EVIDENCIA.videos}, de ${LIMITES_EVIDENCIA.segundos} s) se adjuntan en la app al pasar este formato.</div>`;
  const l = limpiarEvidencias(d && d.evidencias);
  if (!l.length) return '<table class="t"><tr><th>Evidencia</th></tr><tr><td>Sin fotos ni videos adjuntos.</td></tr></table>';
  const nf = l.filter((e) => e.tipo === 'foto').length, n = { foto: 0, video: 0 };
  const celdas = l.map((e) => {
    const k = ++n[e.tipo], src = e.miniatura || (e.tipo === 'foto' ? foto(e.clave) : '');
    const url = ID_DRIVE.test(e.clave) ? `https://drive.google.com/file/d/${e.clave}/view` : '';
    const titulo = e.tipo === 'foto' ? `Foto ${k}` : `&#9654; Video ${k}${e.duracion ? ` · ${Math.round(e.duracion)} s` : ''}`;
    return `<td style="width:33%;text-align:center">${img(src, 130) || '<div style="height:50px"></div>'}<br><b>${titulo}</b>${e.nota ? ` · ${esc(e.nota)}` : ''}`
      + (url ? `<br><a href="${url}">${e.tipo === 'video' ? 'Ver el video en Drive' : 'Ver la foto completa'}</a>${e.tipo === 'video' ? `<br><small style="word-break:break-all">${url}</small>` : ''}` : e.tipo === 'video' ? '<br><small>(el video se sube al enviar)</small>' : '')
      + (e.qr ? `<br><img src="${e.qr}" alt="QR del video" style="width:86px;height:86px">` : '') + '</td>';
  });
  const filas = [];
  for (let i = 0; i < celdas.length; i += 3) filas.push(`<tr>${celdas.slice(i, i + 3).join('')}${'<td style="border:none"></td>'.repeat(Math.max(0, 3 - celdas.slice(i, i + 3).length))}</tr>`);
  return `<table class="t"><tr><th colspan="3">Evidencia (${nf} foto(s) · ${l.length - nf} video(s))</th></tr>${filas.join('')}</table>`;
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
  const lista = fid ? [formato(fid)].filter(Boolean) : formatosDisponibles();
  const desc = (c) => `"${c.id}": ${c.tipo === 'numero' ? 'número' : c.tipo === 'fecha' ? '"AAAA-MM-DD"' : c.tipo === 'hora' ? '"HH:MM"' : c.tipo === 'mes' ? '"AAAA-MM"' : c.tipo === 'opciones' ? c.opciones.map((o) => JSON.stringify(o)).join(' | ') : 'texto'} (${c.etiqueta})`;
  return lista.map((f) => {
    const l = [`FORMATO "${f.id}" = ${f.codigo}: ${f.titulo}${f.subtitulo ? ` (${f.subtitulo})` : ''}${f.personalizado ? ' [formato propio del CEDI]' : ''}`, 'Campos del encabezado:'];
    camposLegibles(f.encabezado).forEach((c) => l.push('  ' + desc(c)));
    for (const s of f.secciones) {
      if (s.tipo === 'kpis') l.push('"kpis": lista de 5 objetos {"id", "resultado": número leído, "puntaje": 1 a 5 si está marcado} con id ' + KPIS.map((k) => `"${k.id}" = ${k.nombre}`).join('; '));
      if (s.tipo === 'pallets') l.push(`"pallets": lista de ${s.min} a ${s.max} objetos {"id": identificación del pallet, "sap": código SAP del artículo con hallazgo, "articulo": artículo / producto, "operador": operador que armó el pallet, "items": [{"n": 1 a 8, "valor": "si" | "no", "obs": texto del hallazgo}]}. Ítems: ` + s.items.map((it) => `${it.n} = ${it.titulo}`).join('; '));
      if (s.tipo === 'reproceso') l.push('"reproceso": "Sí" | "No"');
      if (s.tipo === 'checklist') l.push(`"${s.id}": lista de {"n", "valor": ${s.escala === 'puntaje' ? 'número de 1 a 5 (el puntaje marcado)' : '"si" | "no" | "na"'}, "obs"}. Ítems: ` + s.items.map((it) => `${it.n} = ${it.titulo}`).join('; '));
      if (s.tipo === 'campos') camposLegibles(s.campos).forEach((c) => l.push('  ' + desc(c)));
      if (s.tipo === 'lineas' && s.columnas) l.push(`"${s.id}": lista de filas (${s.titulo}), cada una {${s.columnas.map((c) => `"${c.id}": ${c.tipo === 'numero' ? 'número' : c.tipo === 'sino' ? '"si" | "no" | "na"' : c.tipo === 'fecha' ? '"AAAA-MM-DD"' : c.tipo === 'hora' ? '"HH:MM"' : c.tipo === 'opciones' ? c.opciones.map((o) => JSON.stringify(o)).join(' | ') : 'texto'} (${c.etiqueta})`).join(', ')}}`);
      else if (s.tipo === 'lineas') l.push('"lineas": lista de {"sku", "descripcion", "contado": número, "sistema": número, "trocado": true | false, "operador", "obs"}');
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
        for (const k of ['sap', 'articulo', 'operador']) { const v = textoLeido(p?.[k], k === 'sap' ? 30 : 120); if (v) dest[k] = v; }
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
      const ls = x.lineas.slice(0, s.max || 40).map((l) => ({ sku: textoLeido(l?.sku, 30), descripcion: textoLeido(l?.descripcion, 120), contado: String(numeroLeido(l?.contado)), sistema: String(numeroLeido(l?.sistema)), trocado: l?.trocado === true || sinoDe(l?.trocado) === 'si', operador: textoLeido(l?.operador, 80), obs: textoLeido(l?.obs, 200) }))
        .filter((l) => l.sku || l.contado !== '');
      if (ls.length) { d.lineas = ls; llenos.push(`${ls.length} línea(s)`); }
    }
    if (s.tipo === 'liberacion') { const v = String(x.liberado ?? '').toLowerCase(); if (/^s[ií]/.test(v)) d.liberado = 'Sí'; else if (/^no/.test(v)) d.liberado = 'No, reproceso'; }
    if (s.tipo === 'area') { const v = textoLeido(x[s.id], 1500); if (v) { d[s.id] = v; llenos.push(s.etiqueta); } }
  }
  return { datos: d, cambios: llenos.length, campos: llenos };
}
