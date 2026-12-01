// App de Seguimiento de Auditorías de Despacho (CEDI).
// Administrador: perfiles de auditores, tareas por WhatsApp, tablero con diagnóstico, exportar y Arrego.
// Auditor: abre su enlace, llena los formatos asignados (funciona sin señal y envía después).
import { FORMATOS, formato, datosIniciales, calcular, validar, htmlImpresion, aplicarEscaneo, datosEnBlanco, registrarFormatos, formatosDisponibles, completarDatos, limpiarPlantilla, PERSONALIZADOS } from './formatos.js';
import { NOMBRES_FORMATO } from './tablero.js';
import { montarFormulario } from './formulario.js';
import { montarEvidencia, subirEvidencias } from './evidencia.js';
import { responderSinInternet, cargarBiblioteca } from './agente-local.js';
import { vistaInformes } from './informes.js';
import { vistaReuniones } from './reuniones.js';
import { vistaCruce } from './cruce.js';
import { montarPanelCorreo } from './correo-ui.js';
import { vistaPlantillas, sincronizarCatalogos, aprenderLocal, fuenteHtml, conectarFuentes } from './plantillas.js';
import { SECCION_ARTICULO, tieneCamposArticulo, listaDeCampo, TIPOS_LISTA, NOMBRES_LISTA } from './formatos.js';
import { $, $$, esc, fmt, hoy, enLinea, leer, guardar, sesion, llamar, bdPoner, bdSacar, bdQuitar, bdTodos, comprimirFoto, virtualizarDocumento, guardarArchivo, abrirFuera, enlaceWhatsApp, copiar, notificar, VERSION_APP, NUBE_POR_DEFECTO, PAGINA_POR_DEFECTO } from './base.js';

const estado = { vista: '', cache: leer('cacheAdmin', { auditores: [], tareas: [], registros: [], tablero: null }), chat: leer('chat', []), filtros: leer('filtros', { desde: '', hasta: '', nave: '', auditor: '' }) };
const contenido = () => $('#contenido');
const esAdmin = () => sesion.rol === 'admin';

// Formatos personalizados: se guardan en el celular (para llenar sin señal) y se descargan al iniciar sesión
registrarFormatos(leer('plantillas', []));
async function sincronizarPlantillas() {
  sincronizarCatalogos().catch(() => {}); // listas desplegables que aprenden (quedan en el celular para usarlas sin señal)
  const r = await llamar('plantillas_lista');
  const lista = (r.plantillas || []).map((p) => ({ id: p.id, version: p.version, activo: p.activo, definicion: p.definicion }));
  guardar('plantillas', lista);
  registrarFormatos(lista);
  return r.plantillas || [];
}

// ---------------------------------------------------------------- arranque
function leerEnlace() {
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const n = h.get('n');
  if (n && /^[\w-]{20,}$/.test(n)) sesion.nube = `https://script.google.com/macros/s/${n}/exec`;
  const a = h.get('a');
  if (a && a.length >= 20) { sesion.token = a; sesion.rol = 'auditor'; sesion.yo = null; }
  if (a || n) history.replaceState(null, '', location.pathname + location.search);
}
function tokenDeTexto(t) { const m = String(t || '').match(/[#&?]a=([\w-]{20,})/) || String(t || '').match(/^\s*([\w-]{20,})\s*$/); return m ? m[1] : ''; }

async function iniciar() {
  leerEnlace();
  if (!sesion.nube && NUBE_POR_DEFECTO) sesion.nube = NUBE_POR_DEFECTO;
  window.addEventListener('online', () => { pintarEstado(); procesarCola(); });
  window.addEventListener('offline', pintarEstado);
  setInterval(procesarCola, 60000);
  pintarEstado();
  if (!sesion.token) { mostrarEntrada(); return; }
  if (sesion.rol === 'auditor') {
    try { await refrescarYo(); } catch { return; } // enlace vencido o perfil desactivado: ya se mostró la entrada con el aviso
    await sincronizarPlantillas().catch(() => {});
    ir('tareas');
  } else { sincronizarPlantillas().catch(() => {}); ir('tablero'); }
  procesarCola();
}

async function pintarEstado() {
  const cola = (await bdTodos('cola').catch(() => [])).length;
  $('#estadoRed').textContent = (enLinea() ? '● En línea' : '○ Sin señal') + (cola ? ` · ${cola} por enviar` : '');
}

// ---------------------------------------------------------------- entrada
function mostrarEntrada(msg = '') {
  $('#pestanas').innerHTML = '';
  contenido().innerHTML = `<section class="tarjeta"><h2>Bienvenido</h2>
    <p>Seguimiento de auditorías de despacho · CEDI.</p>${msg ? `<div class="aviso error">${esc(msg)}</div>` : ''}
    <h3>Soy auditor</h3><p class="nota">Abre el enlace que te mandaron por WhatsApp, o pégalo aquí:</p>
    <form id="fAud"><label>Mi enlace<input id="enlaceAud" autocomplete="off" placeholder="https://…#a=…"></label><button class="boton">Entrar</button></form>
    <h3>Soy administrador</h3>
    <form id="fAdm"><label>Clave del administrador<input id="claveAdm" type="password" autocomplete="current-password"></label><button class="boton">Entrar</button></form>
    <details class="nota" ${sesion.nube ? '' : 'open'}><summary>Dirección de la nube</summary><label>Nube (Apps Script)<input id="nubeUrl" value="${esc(sesion.nube)}" placeholder="https://script.google.com/macros/s/…/exec"></label></details>
  </section>`;
  const guardarNube = () => { const v = $('#nubeUrl').value.trim(); if (v) sesion.nube = v; };
  $('#fAud').addEventListener('submit', async (e) => {
    e.preventDefault(); guardarNube();
    const t = tokenDeTexto($('#enlaceAud').value); const n = $('#enlaceAud').value.match(/[#&]n=([\w-]{20,})/);
    if (n) sesion.nube = `https://script.google.com/macros/s/${n[1]}/exec`;
    if (!t) return notificar('Ese enlace no se ve completo', 'error');
    sesion.token = t; sesion.rol = 'auditor';
    try { await refrescarYo(true); await sincronizarPlantillas().catch(() => {}); ir('tareas'); } catch (x) { sesion.salir(); mostrarEntrada(x.message); }
  });
  $('#fAdm').addEventListener('submit', async (e) => {
    e.preventDefault(); guardarNube();
    try {
      const r = await llamar('entrar_admin', { clave: $('#claveAdm').value });
      sesion.token = r.token; sesion.rol = 'admin';
      if (r.pagina) guardar('pagina', r.pagina);
      sincronizarPlantillas().catch(() => {});
      ir('tablero');
    } catch (x) { notificar(x.message, 'error'); }
  });
}

async function refrescarYo(obligado = false) {
  try {
    const r = await llamar('yo');
    sesion.yo = r;
    return r;
  } catch (x) {
    if (x.estado === 401 || x.estado === 403) { sesion.salir(); mostrarEntrada(x.message); throw x; }
    if (obligado && !sesion.yo) throw x;
    return sesion.yo;
  }
}

// ---------------------------------------------------------------- navegación
const PESTANAS_ADMIN = [['tablero', 'Tablero'], ['auditores', 'Auditores'], ['tareas', 'Tareas'], ['plantillas', 'Plantillas'], ['llenar', 'Llenar formato'], ['registros', 'Registros'], ['informes', 'Informes'], ['reuniones', 'Reuniones'], ['cruce', 'Cruce'], ['arrego', 'Arrego'], ['ajustes', 'Ajustes']];
const PESTANAS_AUD = [['tareas', 'Mis tareas'], ['llenar', 'Llenar formato'], ['registros', 'Mis formatos'], ['arrego', 'Arrego'], ['ajustes', 'Ajustes']];
function ir(vista, extra) {
  estado.vista = vista;
  const tabs = esAdmin() ? PESTANAS_ADMIN : PESTANAS_AUD;
  $('#pestanas').innerHTML = tabs.map(([k, t]) => `<button data-tab="${k}" class="${k === vista ? 'activa' : ''}">${t}</button>`).join('');
  $$('#pestanas button').forEach((b) => b.addEventListener('click', () => ir(b.dataset.tab)));
  window.scrollTo(0, 0);
  const v = { tablero: vistaTablero, auditores: vistaAuditores, tareas: esAdmin() ? vistaTareasAdmin : vistaMisTareas, plantillas: esAdmin() ? (x) => vistaPlantillas(ctxPlantillas, x) : null, llenar: vistaLlenar, registros: vistaRegistros, informes: esAdmin() ? vistaInformes : null, reuniones: esAdmin() ? vistaReuniones : null, cruce: esAdmin() ? vistaCruce : null, arrego: vistaArrego, ajustes: vistaAjustes }[vista];
  (v || vistaMisTareas)(extra);
}
// Lo que la pestaña «Plantillas» (plantillas.js) usa de este archivo
const ctxPlantillas = { contenido: () => contenido(), editarPlantilla: (...a) => editarPlantilla(...a), imprimirHtml: (h) => imprimirHtml(h), sincronizarPlantillas: () => sincronizarPlantillas(),
  botonCopiarFoto: (id) => botonCopiarFoto(id), conectarCopiarFoto: (...a) => conectarCopiarFoto(...a) };
const cargando = (t = 'Cargando…') => { contenido().innerHTML = `<section class="tarjeta"><p class="nota">${esc(t)}</p></section>`; };
function guardarCache() { guardar('cacheAdmin', estado.cache); }

// ---------------------------------------------------------------- AUDITOR: mis tareas
async function vistaMisTareas() {
  const yo = sesion.yo || await refrescarYo().catch(() => null);
  if (!yo) { cargando('Sin señal y sin datos guardados. Conéctate una vez para cargar tus tareas.'); return; }
  const a = yo.auditor || {};
  const borradores = (await bdTodos('borradores').catch(() => [])).filter((b) => b.valor.auditor_id === a.id);
  const cola = await bdTodos('cola').catch(() => []);
  contenido().innerHTML = `<section class="tarjeta"><h2>Hola, ${esc(a.nombre || '')}</h2><p class="nota">SAP ${esc(a.sap || '')} · ${esc(a.nave || '')} · ${esc(a.turno || '')}</p>
    ${cola.length ? `<div class="aviso">${cola.length} formato(s) esperando señal para enviarse. <button class="boton mini" id="enviarYa">Enviar ahora</button></div>` : ''}</section>
    <section class="tarjeta"><h2>Formatos asignados</h2>${(yo.tareas || []).length ? `<ul class="lista">${yo.tareas.map((t) => `<li><b>${esc(t.titulo)}</b> ${chipEstado(t.estado)}${t.vence ? ` <span class="chip ${t.vence < hoy() && t.estado !== 'completa' ? 'rojo' : ''}">Plazo ${esc(t.vence)}</span>` : ''}
      ${t.nota ? `<p class="nota">${esc(t.nota)}</p>` : ''}<div class="rapidas">${t.formatos.map((f) => `<button class="boton ${t.hechos && t.hechos[f] ? 'sec' : ''}" data-llenar="${f}" data-tarea="${t.id}">${t.hechos && t.hechos[f] ? '✔ ' : ''}${esc(formato(f)?.corto || f)}</button>`).join('')}</div></li>`).join('')}</ul>` : '<p class="nota">No tienes tareas pendientes. Puedes llenar un formato en «Llenar formato».</p>'}</section>
    ${borradores.length ? `<section class="tarjeta"><h2>Borradores</h2><ul class="lista">${borradores.map((b) => `<li>${esc(formato(b.valor.fid)?.corto)} · ${esc(b.valor.guardado?.slice(0, 16).replace('T', ' ') || '')} <button class="boton mini" data-borrador="${esc(b.clave)}">Seguir</button></li>`).join('')}</ul></section>` : ''}`;
  $('#enviarYa')?.addEventListener('click', () => procesarCola(true));
  $$('[data-llenar]').forEach((b) => b.addEventListener('click', () => abrirFormato(b.dataset.llenar, a, b.dataset.tarea)));
  $$('[data-borrador]').forEach((b) => b.addEventListener('click', async () => { const x = await bdSacar('borradores', b.dataset.borrador); abrirFormato(x.fid, x.auditor, x.tarea_id); }));
}
const chipEstado = (e) => `<span class="chip ${e === 'completa' ? 'verde' : e === 'en curso' ? 'amarillo' : e === 'cerrada' ? 'gris' : ''}">${esc(e)}</span>`;

// ---------------------------------------------------------------- LLENAR formato
async function vistaLlenar() {
  let auditores = [];
  if (esAdmin()) auditores = (await traerAuditores().catch(() => estado.cache.auditores)).filter((a) => a.activo);
  contenido().innerHTML = `<section class="tarjeta"><h2>Llenar un formato</h2>
    ${esAdmin() ? `<label>Auditor<select id="selAud"><option value="">Elige el auditor…</option>${auditores.map((a) => `<option value="${esc(a.id)}">${esc(a.nombre)} · SAP ${esc(a.sap)}</option>`).join('')}</select></label>` : ''}
    <div class="aviso"><b>📷 ¿Lo llenaste en papel?</b> Toma la foto del formato: la app la virtualiza (recorta y aclara la hoja), la IA reconoce cuál formato es y lo llena para que lo revises.
      <div class="rapidas"><label class="boton verde" style="display:inline-flex">📷 Escanear formato en papel<input type="file" accept="image/*" capture="environment" id="papelDetectar" hidden></label></div><div id="escaneoGeneral"></div></div>
    ${esAdmin() ? `<div class="aviso"><b>🆕 ¿Tienes otro formato en papel?</b> Tómale foto y la IA copia su estructura (encabezado, ítems, tablas y firmas) para crear un formato nuevo. Lo revisas antes de guardarlo y luego se asigna como los demás.
      <div class="rapidas">${botonCopiarFoto('copiarFormato')}</div><div id="copiaInfo"></div></div>` : ''}
    <ul class="lista">${formatosDisponibles().map((f) => `<li><b>${esc(f.codigo)} · ${esc(f.corto)}</b>${f.personalizado ? ` <span class="chip">personalizado · v${esc(f.version)}</span>` : ''}<p class="nota">${esc(f.descripcion)}</p><div class="rapidas"><button class="boton" data-f="${f.id}">Llenar</button><button class="boton sec mini" data-blanco="${f.id}">🖨 Imprimir en blanco</button></div></li>`).join('')}</ul></section>`;
  if (esAdmin()) conectarCopiarFoto('copiarFormato', 'copiaInfo', 'llenar');
  $$('[data-f]').forEach((b) => b.addEventListener('click', () => {
    let a;
    if (esAdmin()) { a = auditores.find((x) => x.id === $('#selAud').value); if (!a) return notificar('Elige primero el auditor', 'error'); }
    else a = sesion.yo?.auditor;
    abrirFormato(b.dataset.f, a, '');
  }));
  $$('[data-blanco]').forEach((b) => b.addEventListener('click', () => imprimirHtml(htmlImpresion(b.dataset.blanco, datosEnBlanco(b.dataset.blanco), { registro: { id: 'EN BLANCO' }, enBlanco: true }))));
  $('#papelDetectar').addEventListener('change', async (e) => {
    const archivo = e.target.files[0]; e.target.value = '';
    if (!archivo) return;
    const a = esAdmin() ? auditores.find((x) => x.id === $('#selAud').value) : sesion.yo?.auditor;
    if (!a) return notificar('Elige primero el auditor', 'error');
    $('#escaneoGeneral').innerHTML = '<p class="nota">Virtualizando la hoja y leyéndola con IA… (puede tardar un minuto)</p>';
    try {
      const { r, v } = await leerPapel(archivo, '', a);
      if (!r) { $('#escaneoGeneral').innerHTML = '<p class="nota">Sin señal: la IA necesita internet. Abre el formato con «Llenar» y escanéalo ahí: la foto queda adjunta y lo llenas a mano.</p>'; return; }
      if (!r.formato) { $('#escaneoGeneral').innerHTML = `<div class="aviso error">${esc((r.dudas || [])[0] || 'No reconocí el formato')}</div>`; return; }
      abrirFormato(r.formato, a, '', { r, v });
    } catch (x) { $('#escaneoGeneral').innerHTML = `<div class="aviso error">${esc(x.message)}</div>`; }
  });
}

// Virtualiza la foto del papel y se la manda a la IA de la nube (sin señal devuelve r = null)
async function leerPapel(archivo, fid, auditor) {
  const v = await virtualizarDocumento(archivo);
  notificar(`Hoja virtualizada${v.recortada ? ' y recortada' : ''}: ${fmt(v.original / 1024)} KB → ${fmt(v.bytes / 1024)} KB. La IA la está leyendo…`);
  try {
    const r = await llamar('escanear', { ...(esAdmin() ? { auditor_id: auditor.id } : {}), formato: fid || '', base64: v.dato }, { tiempo: 150000 });
    return { r, v };
  } catch (x) { if (x.sinSenal) return { r: null, v }; throw x; }
}

function imprimirHtml(h) {
  let fr = document.getElementById('marcoImprimir');
  if (!fr) { fr = Object.assign(document.createElement('iframe'), { id: 'marcoImprimir', title: 'Imprimir' }); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(fr); }
  fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch { notificar('No se pudo abrir la impresión en este equipo', 'error'); } };
  fr.srcdoc = h;
  if (window.AuditoriasAndroid) notificar('En el celular, pide al administrador las «Plantillas para imprimir» de Drive');
}

async function abrirFormato(fid, auditor, tareaId, escaneado = null) {
  if (!auditor) return notificar('Falta el auditor', 'error');
  if (!formato(fid)) { // formato personalizado que todavía no está en este celular
    await sincronizarPlantillas().catch(() => {});
    if (!formato(fid)) return notificar('Este formato no está en el celular: conéctate a internet una vez para descargarlo.', 'error');
  }
  const clave = `${auditor.id}:${fid}:${tareaId || 'libre'}`;
  const previo = await bdSacar('borradores', clave).catch(() => null);
  const datos = previo?.datos ? completarDatos(fid, previo.datos) : datosIniciales(fid, auditor);
  const fotos = new Map();
  for (const k of claveFotos(datos)) { if (String(k).startsWith('local:')) { const d = await bdSacar('fotos', k).catch(() => null); if (d) fotos.set(k, d); } }
  contenido().innerHTML = `<section class="tarjeta"><div class="rapidas no-imprimir"><button class="boton sec mini" id="volver">← Volver</button>${previo ? '<span class="chip amarillo">Borrador recuperado</span>' : ''}
      <label class="boton sec mini" style="display:inline-flex">📷 Escanear el papel (IA)<input type="file" accept="image/*" capture="environment" id="archivoPapel" hidden></label></div>
    <div id="escaneoInfo"></div><div id="formulario"></div><div id="evidencia"></div>
    <div class="rapidas no-imprimir"><button class="boton verde" id="enviar">Enviar y guardar PDF</button><button class="boton sec" id="vista">Vista previa / imprimir</button><button class="boton peligro" id="descartar">Descartar borrador</button></div><div id="vistaPrevia"></div></section>`;
  const guardarBorrador = () => bdPoner('borradores', clave, { fid, auditor, auditor_id: auditor.id, tarea_id: tareaId || '', datos, guardado: new Date().toISOString() }).catch(() => {});
  const form = montarFormulario($('#formulario'), {
    fid, datos, fotos,
    alFoto: async (archivo) => {
      const r = await comprimirFoto(archivo);
      const k = 'local:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      await bdPoner('fotos', k, r.dato);
      notificar(`Foto comprimida: ${fmt(r.original / 1024)} KB → ${fmt(r.bytes / 1024)} KB`, 'bien');
      return { clave: k, dato: r.dato };
    },
    alCambiar: guardarBorrador,
  });
  montarEvidencia($('#evidencia'), { datos, alCambiar: guardarBorrador }); // sección «Evidencia» (fotos y videos) en todos los formatos
  $('#volver').addEventListener('click', () => ir(esAdmin() ? 'llenar' : 'tareas'));
  const aplicarLeido = async (r, v) => {
    let clave = r?.foto_id || '';
    if (!clave) { clave = 'local:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await bdPoner('fotos', clave, v.dato); }
    fotos.set(clave, v.dato); datos.foto_escaneo = clave;
    let campos = [];
    if (r?.leido) {
      const ap = aplicarEscaneo(fid, datos, r.leido);
      for (const k of Object.keys(ap.datos)) datos[k] = ap.datos[k];
      campos = ap.campos;
    }
    form.repintar(); guardarBorrador();
    const otro = r?.formato && r.formato !== fid ? `<div class="aviso error">Ojo: la IA cree que esta hoja es el ${esc(NOMBRES_FORMATO[r.formato] || r.formato)}.</div>` : '';
    $('#escaneoInfo').innerHTML = `<div class="aviso ${campos.length ? 'bien' : ''}">${otro}<div style="display:flex;gap:10px;align-items:flex-start"><img src="${v.dato}" alt="Hoja escaneada" style="width:84px;border:1px solid #ccc;border-radius:6px">
      <div>${r ? (campos.length ? `<b>La IA (${esc(r.modelo)}) llenó ${campos.length} parte(s)</b>${r.confianza ? ` · confianza ${Math.round(r.confianza * 100)} %` : ''}: ${esc(campos.join(', '))}.` : '<b>La IA no pudo llenar nada.</b>') : '<b>Sin señal:</b> la hoja quedó adjunta; llena el formato a mano.'}
      ${(r?.dudas || []).length ? `<br><b>Revisa:</b><ul>${r.dudas.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}<br><span class="nota">Revisa cada campo antes de enviar. La hoja escaneada va como anexo en el PDF.</span></div></div></div>`;
  };
  $('#archivoPapel').addEventListener('change', async (e) => {
    const archivo = e.target.files[0]; e.target.value = '';
    if (!archivo) return;
    $('#escaneoInfo').innerHTML = '<p class="nota">Virtualizando la hoja y leyéndola con IA… (puede tardar un minuto)</p>';
    try { const { r, v } = await leerPapel(archivo, fid, auditor); await aplicarLeido(r, v); }
    catch (x) { $('#escaneoInfo').innerHTML = `<div class="aviso error">${esc(x.message)}</div>`; }
  });
  if (escaneado) aplicarLeido(escaneado.r, escaneado.v);
  $('#descartar').addEventListener('click', async () => { if (!confirm('¿Descartar lo que llevas en este formato?')) return; await bdQuitar('borradores', clave); ir(esAdmin() ? 'llenar' : 'tareas'); });
  $('#vista').addEventListener('click', () => {
    const h = htmlImpresion(fid, datos, { auditor, registro: { id: 'borrador' }, fotos: Object.fromEntries(fotos) });
    $('#vistaPrevia').innerHTML = `<iframe class="vista" title="Vista previa" sandbox="allow-modals allow-same-origin"></iframe><button class="boton sec" id="imprimir">Imprimir</button>`;
    const fr = $('#vistaPrevia iframe'); fr.srcdoc = h;
    $('#imprimir').addEventListener('click', () => { try { fr.contentWindow.print(); } catch { notificar('Usa el PDF que se guarda al enviar', 'error'); } });
    fr.scrollIntoView({ behavior: 'smooth' });
  });
  $('#enviar').addEventListener('click', async () => {
    const faltan = validar(fid, datos);
    if (faltan.length) { notificar('Falta: ' + faltan.slice(0, 3).join(' · '), 'error'); return; }
    const envio = { id: 'c-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), fid, auditor, tarea_id: tareaId || '', datos, creado: new Date().toISOString() };
    await bdPoner('cola', envio.id, envio);
    aprenderLocal(fid, datos); // artículos, operadores, tiendas y rutas quedan en las listas del celular (sin señal también)
    await bdQuitar('borradores', clave);
    $('#enviar').disabled = true;
    const r = await enviarUno(envio).catch((x) => ({ error: x }));
    if (r.registro) {
      if (!esAdmin()) refrescarYo().catch(() => {}); // la tarea queda con el ✔ al volver
      contenido().innerHTML = resultadoEnvio(r, auditor);
      conectarResultado(r, auditor);
    } else {
      notificar(r.error?.sinSenal ? 'Sin señal: queda guardado y se envía solo cuando haya internet' : 'No se pudo enviar: ' + (r.error?.message || ''), r.error?.sinSenal ? '' : 'error');
      ir(esAdmin() ? 'registros' : 'tareas');
    }
    pintarEstado();
  });
}

function claveFotos(d) {
  const out = [];
  for (const [k, v] of Object.entries(d)) if (/^foto/.test(k) && v) out.push(v);
  for (const p of d.pallets || []) for (const it of p.items || []) if (it.foto) out.push(it.foto);
  return out;
}

// Envía un formato: sube sus fotos (las cambia por el id de Drive) y lo guarda (la nube hace el PDF).
async function enviarUno(envio) {
  const d = envio.datos;
  const extra = esAdmin() ? { auditor_id: envio.auditor.id } : {};
  const subir = async (k) => {
    if (!String(k).startsWith('local:')) return k;
    const dato = await bdSacar('fotos', k);
    if (!dato) return '';
    const r = await llamar('foto_subir', { ...extra, base64: dato, nombre: `${envio.fid}-${Date.now()}.jpg` }, { tiempo: 90000 });
    await bdQuitar('fotos', k).catch(() => {});
    return r.id;
  };
  for (const k of Object.keys(d)) if (/^foto/.test(k) && d[k]) d[k] = await subir(d[k]);
  for (const p of d.pallets || []) for (const it of p.items || []) if (it.foto) it.foto = await subir(it.foto);
  await subirEvidencias(envio, { extra, guardar: () => bdPoner('cola', envio.id, envio) }); // fotos y videos de «Evidencia» (evidencia.js)
  await bdPoner('cola', envio.id, envio); // ya con los ids de Drive (si se corta aquí, no se suben dos veces)
  const r = await llamar('registro_guardar', { ...extra, formato: envio.fid, datos: d, tarea_id: envio.tarea_id, cliente_id: envio.id }, { tiempo: 120000 });
  await bdQuitar('cola', envio.id);
  return r;
}

let enviando = false;
async function procesarCola(avisar = false) {
  if (enviando || !enLinea() || !sesion.token) return;
  enviando = true;
  let n = 0;
  try {
    for (const { valor } of await bdTodos('cola')) {
      try { await enviarUno(valor); n++; } catch (x) { if (x.sinSenal) break; if (x.estado === 400) { valor.error = x.message; await bdPoner('cola', valor.id, valor); } }
    }
  } finally { enviando = false; pintarEstado(); }
  if (n) { notificar(`${n} formato(s) enviado(s) y guardado(s) en PDF`, 'bien'); if (sesion.rol === 'auditor') { await refrescarYo().catch(() => {}); if (estado.vista === 'tareas') vistaMisTareas(); } }
  else if (avisar) notificar('No se pudo enviar todavía', 'error');
}

function resultadoEnvio(r, auditor) {
  const m = r.metricas || r.registro.metricas || {};
  return `<section class="tarjeta"><div class="aviso bien"><b>✔ Guardado.</b> El PDF quedó en la carpeta de ${esc(auditor.nombre)} (SAP ${esc(auditor.sap)}).</div>
    <p><b>${esc(NOMBRES_FORMATO[r.registro.formato])}</b> · ${esc(r.registro.resumen)}</p>${(r.avisos || []).length ? `<p class="nota">Google: ${esc(r.avisos.join(' · '))}</p>` : ''}
    ${(m.hallazgos || []).length ? `<h3>Hallazgos</h3><ul>${m.hallazgos.slice(0, 10).map((h) => `<li>${h.critico ? '<span class="chip rojo">crítico</span> ' : ''}${esc(h.item)}: ${esc(h.texto)}</li>`).join('')}</ul>` : ''}
    <div class="rapidas"><button class="boton" id="verPdf">Ver PDF</button><button class="boton wa" id="waPdf">Compartir por WhatsApp</button><button class="boton sec" id="otro">Volver</button></div></section>`;
}
function conectarResultado(r, auditor) {
  $('#verPdf').addEventListener('click', () => abrirFuera(r.registro.pdf_url));
  $('#waPdf').addEventListener('click', () => abrirFuera(enlaceWhatsApp('', `${NOMBRES_FORMATO[r.registro.formato]} · ${auditor.nombre} (SAP ${auditor.sap}) · ${r.registro.resumen}\nPDF: ${r.registro.pdf_url}`)));
  $('#otro').addEventListener('click', () => ir(esAdmin() ? 'registros' : 'tareas'));
}

// ---------------------------------------------------------------- REGISTROS
async function vistaRegistros() {
  cargando();
  let regs = [];
  try {
    if (esAdmin()) { regs = (await llamar('registros', { max: 500 })).registros; estado.cache.registros = regs; guardarCache(); }
    else regs = (await llamar('mis_registros')).registros;
  } catch (x) { regs = esAdmin() ? estado.cache.registros : (sesion.yo?.registros || []); if (!x.sinSenal) notificar(x.message, 'error'); }
  const auds = new Map((estado.cache.auditores || []).map((a) => [a.id, a]));
  const cola = await bdTodos('cola').catch(() => []);
  contenido().innerHTML = `<section class="tarjeta"><h2>${esAdmin() ? 'Registros' : 'Mis formatos'}</h2>
    ${cola.length ? `<div class="aviso">${cola.length} formato(s) por enviar${cola.some((c) => c.valor.error) ? ' (alguno con error: ' + esc(cola.find((c) => c.valor.error).valor.error) + ')' : ''}. <button class="boton mini" id="enviarYa">Enviar ahora</button></div>` : ''}
    ${esAdmin() ? `<div class="fila"><label>Formato<select id="fF"><option value="">Todos</option>${formatosDisponibles({ todos: true }).map((f) => `<option value="${f.id}">${esc(f.personalizado ? `${f.codigo} · ${f.corto}` : f.corto)}</option>`).join('')}</select></label>
      <label>Auditor<select id="fA"><option value="">Todos</option>${[...auds.values()].map((a) => `<option value="${a.id}">${esc(a.nombre)}</option>`).join('')}</select></label></div>` : ''}
    <ul class="lista" id="listaReg"></ul></section>`;
  const pintar = () => {
    const ff = $('#fF')?.value || '', fa = $('#fA')?.value || '';
    const l = regs.filter((r) => (!ff || r.formato === ff) && (!fa || r.auditor_id === fa));
    $('#listaReg').innerHTML = l.length ? l.slice(0, 300).map((r) => `<li><b>${esc(r.fecha)} · ${esc(NOMBRES_FORMATO[r.formato] || r.formato)}</b>${esAdmin() ? ` · ${esc(auds.get(r.auditor_id)?.nombre || '')}` : ''}<br><span class="nota">${esc(r.resumen)}</span>
      <div class="rapidas"><button class="boton mini" data-pdf="${esc(r.pdf_url)}">Ver PDF</button></div></li>`).join('') : '<li class="nota">Sin registros.</li>';
    $$('[data-pdf]').forEach((b) => b.addEventListener('click', () => abrirFuera(b.dataset.pdf)));
  };
  $('#fF')?.addEventListener('change', pintar); $('#fA')?.addEventListener('change', pintar);
  $('#enviarYa')?.addEventListener('click', () => procesarCola(true).then(vistaRegistros));
  pintar();
}

// ---------------------------------------------------------------- ADMIN: auditores
async function traerAuditores() { const r = await llamar('auditores'); estado.cache.auditores = r.auditores; guardarCache(); return r.auditores; }
const paginaPublica = () => leer('pagina', '') || PAGINA_POR_DEFECTO;
function enlaceAuditor(a) {
  const nube = (sesion.nube.match(/\/s\/([\w-]+)\//) || [])[1];
  return `${paginaPublica().replace(/#.*$/, '')}#a=${a.token}${nube && sesion.nube !== NUBE_POR_DEFECTO ? '&n=' + nube : ''}`;
}

async function vistaAuditores(editar) {
  cargando();
  let lista;
  try { lista = await traerAuditores(); } catch (x) { lista = estado.cache.auditores; if (!x.sinSenal) notificar(x.message, 'error'); }
  const t = estado.cache.tablero;
  const sem = new Map((t?.auditores || []).map((a) => [a.id, a.semaforo]));
  const a = editar ? lista.find((x) => x.id === editar) || {} : null;
  contenido().innerHTML = `<section class="tarjeta"><h2>Auditores (${lista.filter((x) => x.activo).length} activos)</h2>
    <button class="boton" id="nuevo">+ Nuevo auditor</button>
    <div id="formAud">${a ? formAuditor(a) : ''}</div>
    ${lista.some((x) => x.quitado) || estado.verQuitados ? `<div class="rapidas"><button class="boton sec mini" id="verQuitados">${estado.verQuitados ? '← Ver auditores vigentes' : `Ver quitados (${lista.filter((x) => x.quitado).length})`}</button></div>` : ''}
    ${estado.verQuitados ? '<p class="nota">Auditores quitados: su enlace no funciona y no salen en listas ni en tareas nuevas, pero su historial, PDF y carpeta se conservan. «Restaurar» los devuelve como activos.</p>' : ''}
    <ul class="lista">${lista.filter((x) => (estado.verQuitados ? !!x.quitado : !x.quitado)).map((x) => x.quitado ? `<li><b>${esc(x.nombre)}</b> · SAP ${esc(x.sap)} <span class="chip gris">quitado ${esc(String(x.quitado).slice(0, 10))}</span><br><span class="nota">${esc([x.nave, x.turno, x.telefono].filter(Boolean).join(' · '))}</span>
      <div class="rapidas"><button class="boton mini" data-restaurar="${x.id}">Restaurar</button><button class="boton sec mini" data-editar="${x.id}">Editar datos</button>${x.carpeta_id ? `<button class="boton sec mini" data-carpeta="${x.carpeta_id}">Carpeta (historial y PDF)</button>` : ''}</div></li>` : `<li><span class="semaforo ${sem.get(x.id) || 'gris'}"></span> <b>${esc(x.nombre)}</b> · SAP ${esc(x.sap)} ${x.activo ? '' : '<span class="chip gris">inactivo</span>'}<br><span class="nota">${esc([x.nave, x.turno, x.telefono].filter(Boolean).join(' · '))}</span>
      <div class="rapidas"><button class="boton wa mini" data-wa="${x.id}">WhatsApp: enviar enlace</button><button class="boton sec mini" data-copiar="${x.id}">Copiar enlace</button><button class="boton sec mini" data-editar="${x.id}">Editar</button>
      ${x.carpeta_id ? `<button class="boton sec mini" data-carpeta="${x.carpeta_id}">Carpeta</button>` : ''}<button class="boton sec mini" data-nuevo-enlace="${x.id}">Nuevo enlace</button><button class="boton peligro mini" data-quitar-aud="${x.id}">Quitar</button></div></li>`).join('') || `<li class="nota">${estado.verQuitados ? 'No hay auditores quitados.' : 'Aún no hay auditores. Crea el primero.'}</li>`}</ul></section>`;
  $('#verQuitados')?.addEventListener('click', () => { estado.verQuitados = !estado.verQuitados; vistaAuditores(); });
  $$('[data-quitar-aud]').forEach((b) => b.addEventListener('click', async () => {
    const x = lista.find((y) => y.id === b.dataset.quitarAud);
    if (!confirm(`¿Quitar a ${x.nombre} (SAP ${x.sap})?\n\nSu enlace dejará de funcionar y no saldrá en listas ni tareas nuevas. NO se borra nada: su historial, PDF y carpeta se conservan y puedes restaurarlo en «Ver quitados».`)) return;
    try { await llamar('auditor_quitar', { id: x.id }); notificar(`${x.nombre} quedó quitado (no se borró nada)`, 'bien'); vistaAuditores(); } catch (e) { notificar(e.message, 'error'); }
  }));
  $$('[data-restaurar]').forEach((b) => b.addEventListener('click', async () => {
    try { const r = await llamar('auditor_quitar', { id: b.dataset.restaurar, restaurar: true }); notificar(`${r.auditor.nombre} restaurado: envíale su enlace por WhatsApp`, 'bien'); estado.verQuitados = false; vistaAuditores(); } catch (e) { notificar(e.message, 'error'); }
  }));
  $('#nuevo').addEventListener('click', () => { $('#formAud').innerHTML = formAuditor({}); conectarFormAud(); });
  if (a) conectarFormAud();
  const porId = (id) => lista.find((x) => x.id === id);
  $$('[data-editar]').forEach((b) => b.addEventListener('click', () => vistaAuditores(b.dataset.editar)));
  $$('[data-wa]').forEach((b) => b.addEventListener('click', () => { const x = porId(b.dataset.wa); abrirFuera(enlaceWhatsApp(x.telefono, `Hola ${x.nombre} 👋. Este es tu enlace para la app de Auditorías de Despacho (CEDI). Ahí verás los formatos que te asigne y quedarán guardados en tu carpeta con tu nombre y SAP:\n${enlaceAuditor(x)}`)); }));
  $$('[data-copiar]').forEach((b) => b.addEventListener('click', async () => { await copiar(enlaceAuditor(porId(b.dataset.copiar))); notificar('Enlace copiado', 'bien'); }));
  $$('[data-carpeta]').forEach((b) => b.addEventListener('click', () => abrirFuera('https://drive.google.com/drive/folders/' + b.dataset.carpeta)));
  $$('[data-nuevo-enlace]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('El enlace anterior dejará de funcionar. ¿Crear uno nuevo?')) return;
    try { await llamar('auditor_enlace', { id: b.dataset.nuevoEnlace, nuevo: true }); notificar('Enlace nuevo listo: envíalo por WhatsApp', 'bien'); vistaAuditores(); } catch (x) { notificar(x.message, 'error'); }
  }));
}
function formAuditor(a) {
  return `<form id="fAuditor" class="tarjeta"><h3>${a.id ? 'Editar auditor' : 'Nuevo auditor'}</h3><div class="fila">
    <label>Nombre completo *<input name="nombre" value="${esc(a.nombre)}" required></label>
    <label>Código SAP *<input name="sap" value="${esc(a.sap)}" inputmode="numeric" required></label>
    <label>Cédula<input name="cedula" value="${esc(a.cedula)}" inputmode="numeric"></label>
    <label>Nave<select name="nave">${['', 'Secos', 'Fríos', 'Fruver'].map((n) => `<option ${n === (a.nave || '') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Turno<select name="turno">${['', 'Mañana', 'Tarde', 'Noche'].map((n) => `<option ${n === (a.turno || '') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Celular (WhatsApp)<input name="telefono" value="${esc(a.telefono)}" inputmode="tel" placeholder="3001234567"></label>
    <label>Correo (Gmail: recibe sus PDF y las invitaciones de Calendar)<input name="correo" type="email" value="${esc(a.correo)}" inputmode="email" placeholder="nombre@gmail.com"></label></div>
    ${a.id ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="activo" ${a.activo !== false ? 'checked' : ''} style="width:auto;min-height:0"> Activo (desactivar no borra nada)</label>` : ''}
    <input type="hidden" name="id" value="${esc(a.id || '')}"><button class="boton">Guardar</button></form>`;
}
function conectarFormAud() {
  $('#fAuditor').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), d = Object.fromEntries(f.entries());
    if (d.id) d.activo = !!f.get('activo'); else delete d.id;
    try { const r = await llamar('auditor_guardar', { auditor: d }); notificar(`Guardado: ${r.auditor.nombre}. Se creó su carpeta en Drive.`, 'bien'); vistaAuditores(); }
    catch (x) { notificar(x.message, 'error'); }
  });
}

// ---------------------------------------------------------------- ADMIN: tareas
async function vistaTareasAdmin() {
  cargando();
  let auds, tareas;
  try { [auds, tareas] = await Promise.all([traerAuditores(), llamar('tareas').then((r) => r.tareas), sincronizarPlantillas().catch(() => [])]); estado.cache.tareas = tareas; guardarCache(); }
  catch (x) { auds = estado.cache.auditores; tareas = estado.cache.tareas; if (!x.sinSenal) notificar(x.message, 'error'); }
  const activos = auds.filter((a) => a.activo), porId = new Map(auds.map((a) => [a.id, a]));
  contenido().innerHTML = `<section class="tarjeta"><h2>Asignar formatos</h2>
    <form id="fTarea"><h3>1. Auditores</h3><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="todos" style="width:auto;min-height:0"> Todos</label>
      <div class="fila">${activos.map((a) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="aud" value="${a.id}" style="width:auto;min-height:0"> ${esc(a.nombre)} <span class="nota">· ${esc(a.nave || '')}</span></label>`).join('') || '<p class="nota">Primero crea auditores.</p>'}</div>
      <h3>2. Formatos</h3><div class="fila">${formatosDisponibles().map((f) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="fmt" value="${f.id}" style="width:auto;min-height:0"> ${esc(f.codigo)} · ${esc(f.corto)}${f.personalizado ? ' <span class="chip">personalizado</span>' : ''}</label>`).join('')}</div>
      <h3>3. Detalle</h3><div class="fila"><label>Título<input name="titulo" placeholder="Ej.: Semana 49 – turno mañana"></label><label>Plazo<input type="date" name="vence"></label></div>
      <label>Nota para el auditor<textarea name="nota" placeholder="Instrucciones (opcional)"></textarea></label>
      <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="cal" checked style="width:auto;min-height:0"> 📅 Poner el plazo en Google Calendar</label>
      <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="invitar" style="width:auto;min-height:0"> ✉️ Invitar al auditor por correo (si tiene correo)</label>
      <button class="boton">Crear tareas</button></form><div id="creadas"></div></section>
    <section class="tarjeta"><h2>Tareas</h2><ul class="lista">${tareas.slice(0, 200).map((t) => { const a = porId.get(t.auditor_id) || {}; return `<li><b>${esc(t.titulo)}</b> ${chipEstado(t.estado)}${t.vence ? ` <span class="chip ${t.vence < hoy() && !['completa', 'cerrada'].includes(t.estado) ? 'rojo' : ''}">Plazo ${esc(t.vence)}</span>` : ''}<br>
      <span class="nota">${esc(a.nombre || '')} · ${t.formatos.map((f) => `${t.hechos[f] ? '✔' : '○'} ${esc(NOMBRES_FORMATO[f] || f)}`).join(' · ')}</span>
      <div class="rapidas">${!['completa', 'cerrada'].includes(t.estado) ? `<button class="boton wa mini" data-recordar="${t.id}">Recordar por WhatsApp</button>` : ''}${t.estado !== 'cerrada' ? `<button class="boton sec mini" data-cerrar="${t.id}">Cerrar</button>` : ''}</div></li>`; }).join('') || '<li class="nota">Sin tareas.</li>'}</ul></section>`;
  $('#todos')?.addEventListener('change', (e) => $$('[name=aud]').forEach((c) => { c.checked = e.target.checked; }));
  const mensaje = (a, t) => `Hola ${a.nombre} 👋. Te asigné estos formatos de auditoría de despacho: ${t.formatos.map((f) => NOMBRES_FORMATO[f] || f).join(', ')}.${t.vence ? ` Plazo: ${t.vence}.` : ''}${t.nota ? ` ${t.nota}` : ''}\nLlénalos aquí (quedan en tu carpeta con tu nombre y SAP): ${enlaceAuditor(a)}`;
  $('#fTarea').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const datos = { auditores: f.getAll('aud'), formatos: f.getAll('fmt'), titulo: f.get('titulo'), vence: f.get('vence'), nota: f.get('nota'), calendario: !!f.get('cal'), invitar: !!f.get('invitar') };
    try {
      const r = await llamar('tarea_crear', datos);
      $('#creadas').innerHTML = `<div class="aviso bien"><b>${r.creadas.length} tarea(s) creadas.</b>${datos.vence && datos.calendario ? ` ${r.creadas.some((c) => c.tarea.evento_id) ? '📅 Plazo en Google Calendar.' : ''}${r.creadas.find((c) => c.tarea.aviso) ? ' ' + esc(r.creadas.find((c) => c.tarea.aviso).tarea.aviso) : ''}` : ''} Envía cada una por WhatsApp:</div><ul class="lista">${r.creadas.map((c, i) => `<li>${esc(c.auditor.nombre)} <button class="boton wa mini" data-envio="${i}">Enviar por WhatsApp</button></li>`).join('')}</ul>`;
      $$('[data-envio]').forEach((b) => b.addEventListener('click', () => { const c = r.creadas[Number(b.dataset.envio)]; const a = { ...c.auditor, token: auds.find((x) => x.id === c.auditor.id)?.token }; abrirFuera(enlaceWhatsApp(c.telefono, mensaje(a, c.tarea))); b.textContent = '✔ Enviado'; }));
      llamar('tareas').then((x) => { estado.cache.tareas = x.tareas; guardarCache(); }).catch(() => {});
    } catch (x) { notificar(x.message, 'error'); }
  });
  $$('[data-recordar]').forEach((b) => b.addEventListener('click', () => { const t = tareas.find((x) => x.id === b.dataset.recordar); const a = porId.get(t.auditor_id); abrirFuera(enlaceWhatsApp(a.telefono, 'Recordatorio: ' + mensaje(a, t))); }));
  $$('[data-cerrar]').forEach((b) => b.addEventListener('click', async () => { try { await llamar('tarea_estado', { id: b.dataset.cerrar, estado: 'cerrada' }); vistaTareasAdmin(); } catch (x) { notificar(x.message, 'error'); } }));
}

// ---------------------------------------------------------------- ADMIN: tablero
async function vistaTablero() {
  const f = estado.filtros;
  const auds = estado.cache.auditores || [];
  contenido().innerHTML = `<section class="tarjeta no-imprimir"><h2>Tablero</h2><div class="fila">
    <label>Desde<input type="date" id="tDesde" value="${esc(f.desde)}"></label><label>Hasta<input type="date" id="tHasta" value="${esc(f.hasta)}"></label>
    <label>Nave<select id="tNave">${['', 'Secos', 'Fríos', 'Fruver'].map((n) => `<option ${n === f.nave ? 'selected' : ''} value="${n}">${n || 'Todas'}</option>`).join('')}</select></label>
    <label>Auditor<select id="tAud"><option value="">Todos</option>${auds.map((a) => `<option value="${a.id}" ${a.id === f.auditor ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}</select></label></div>
    <div class="rapidas"><button class="boton" id="tVer">Actualizar</button><button class="boton sec" id="tExcel">Exportar Excel</button><button class="boton sec" id="tPdf">PDF del tablero</button><button class="boton sec" id="tArrego">Análisis de Arrego</button><button class="boton sec" id="tCorreo">✉️ Enviar por Gmail</button><button class="boton sec" id="tHoja">📊 Panel en Google Sheets</button></div></section>
    <div id="tCuerpo"></div><div id="tAnalisis"></div>`;
  const leerF = () => { estado.filtros = { desde: $('#tDesde').value, hasta: $('#tHasta').value, nave: $('#tNave').value, auditor: $('#tAud').value }; guardar('filtros', estado.filtros); return estado.filtros; };
  const ver = async () => {
    $('#tCuerpo').innerHTML = '<p class="nota">Calculando…</p>';
    try { const r = await llamar('tablero', leerF()); estado.cache.tablero = r.tablero; guardarCache(); pintarTablero(r.tablero); }
    catch (x) { if (estado.cache.tablero) { pintarTablero(estado.cache.tablero); notificar(x.sinSenal ? 'Sin señal: mostrando el último tablero guardado' : x.message, x.sinSenal ? '' : 'error'); } else $('#tCuerpo').innerHTML = `<div class="aviso error">${esc(x.message)}</div>`; }
  };
  $('#tVer').addEventListener('click', ver);
  $('#tExcel').addEventListener('click', async () => {
    try {
      notificar('Armando el Excel…');
      const r = await llamar('exportar', leerF());
      const libro = XLSX.utils.book_new();
      for (const [nombre, filas] of Object.entries(r.hojas)) { const h = XLSX.utils.aoa_to_sheet(filas); h['!cols'] = (filas[0] || []).map((_, i) => ({ wch: Math.min(60, Math.max(10, ...filas.slice(0, 200).map((x) => String(x[i] ?? '').length))) })); XLSX.utils.book_append_sheet(libro, h, nombre); }
      const b64 = XLSX.write(libro, { bookType: 'xlsx', type: 'base64' });
      guardarArchivo(`tablero-auditorias-${hoy()}.xlsx`, b64, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      notificar('Excel listo', 'bien');
    } catch (x) { notificar(x.message, 'error'); }
  });
  $('#tPdf').addEventListener('click', async () => {
    try { notificar('Haciendo el PDF en Drive…'); const r = await llamar('tablero_pdf', { ...leerF(), analisis: estado.ultimoAnalisis || '' }, { tiempo: 120000 }); notificar('PDF guardado en Drive › Tableros', 'bien'); abrirFuera(r.pdf_url); }
    catch (x) { notificar(x.message, 'error'); }
  });
  $('#tArrego').addEventListener('click', async () => {
    $('#tAnalisis').innerHTML = '<section class="tarjeta"><p class="nota">Arrego está analizando los datos…</p></section>';
    try {
      const r = await llamar('agente', { mensaje: 'Haz el diagnóstico del equipo con estos filtros', tarea: 'diagnostico', ...leerF() }, { tiempo: 120000 });
      estado.ultimoAnalisis = r.texto;
      $('#tAnalisis').innerHTML = `<section class="tarjeta"><h2>Análisis de Arrego</h2><div class="msg agente" style="max-width:100%">${esc(r.texto)}<div class="pasos">${r.pasos.map(esc).join(' · ')}</div></div><p class="nota">Toca «PDF del tablero» para guardarlo junto con este análisis.</p></section>`;
    } catch (x) { $('#tAnalisis').innerHTML = `<div class="aviso error">${esc(x.message)}</div>`; }
  });
  $('#tCorreo').addEventListener('click', async () => {
    const para = prompt('¿A qué correo lo envío? (separa varios con coma)', leer('correoTablero', '') || '');
    if (!para) return;
    try { notificar('Enviando el tablero por Gmail…'); const r = await llamar('tablero_correo', { ...leerF(), para, analisis: estado.ultimoAnalisis || '' }, { tiempo: 120000 }); guardar('correoTablero', para); notificar('Tablero enviado a ' + r.para, 'bien'); }
    catch (x) { notificar(x.message, 'error'); }
  });
  $('#tHoja').addEventListener('click', async () => {
    try { notificar('Armando el panel con gráficos en Google Sheets…'); const r = await llamar('tablero_hoja', leerF(), { tiempo: 120000 }); notificar('Panel listo (se puede conectar a Looker Studio)', 'bien'); abrirFuera(r.url); }
    catch (x) { notificar(x.message, 'error'); }
  });
  if (estado.cache.tablero) pintarTablero(estado.cache.tablero);
  ver();
}

function pintarTablero(t) {
  const r = t.resumen;
  const c = (titulo, v, u = '', meta = '') => `<div class="cifra"><b>${v === null || v === undefined ? '—' : esc(v) + u}</b><span>${esc(titulo)}${meta ? ` · meta ${meta}` : ''}</span></div>`;
  const max = t.pareto[0]?.n || 1;
  $('#tCuerpo').innerHTML = `<section class="tarjeta"><h2>Indicadores</h2><div class="cifras">
    ${c('Formatos registrados', r.registros)}${c('Nota mensual promedio', r.notaPromedio, '', '3,5')}${c('Conformidad en muelle', r.conformidad, '%', '95%')}${c('Exactitud conteo ciego', r.exactitud, '%', '99%')}
    ${c('Vehículos aptos', r.vehiculosAptos, '%', '95%')}${c('Reclamos (críticos)', `${r.reclamos} (${r.criticos})`)}${c('Reprocesos', r.reprocesos)}${c('Cumplimiento de tareas', r.tareasCumplimiento, '%', '90%')}</div></section>
    <section class="tarjeta"><h2>Diagnóstico</h2><ol>${t.diagnostico.map((x) => `<li><span class="chip ${x.nivel === 'alto' ? 'rojo' : x.nivel === 'medio' ? 'amarillo' : 'verde'}">${x.nivel}</span> <b>${esc(x.texto)}</b><br><span class="nota">Acción: ${esc(x.accion)}</span></li>`).join('')}</ol></section>
    <section class="tarjeta"><h2>Auditores</h2><div class="tabla-scroll"><table class="tabla"><thead><tr><th></th><th>Auditor</th><th>SAP</th><th>Nave</th><th>Formatos</th><th>Nota</th><th>Conf. %</th><th>Exact. %</th><th>Reclamos</th><th>Tareas pend.</th><th>Alertas</th></tr></thead>
    <tbody>${t.auditores.map((a) => `<tr><td><span class="semaforo ${a.semaforo}"></span></td><td>${esc(a.nombre)}</td><td>${esc(a.sap)}</td><td>${esc(a.nave)}</td><td>${a.registros}</td><td>${fmt(a.nota, 2)}</td><td>${fmt(a.conformidad, 1)}</td><td>${fmt(a.exactitud, 1)}</td><td>${a.reclamos}${a.criticos ? ` (${a.criticos} crít.)` : ''}</td><td>${a.tareasPend}${a.tareasVenc ? ` (${a.tareasVenc} venc.)` : ''}</td><td>${esc(a.alertas.join('; '))}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="tarjeta"><h2>Pareto de hallazgos</h2>${t.pareto.length ? t.pareto.slice(0, 10).map((p) => `<div style="margin:6px 0"><div class="nota">${esc(p.item)} · ${p.n} (${p.acumulado}% acum.)</div><div class="barra-h" style="width:${Math.max(4, Math.round((p.n / max) * 100))}%"></div></div>`).join('') : '<p class="nota">Sin hallazgos en el periodo.</p>'}</section>`;
}

// ---------------------------------------------------------------- ARREGO
const TAREAS_RAPIDAS_ADMIN = [['plan_seguimiento', 'Plan de seguimiento completo'], ['plantilla', 'Crear plantilla'], ['analisis_tendencia', 'Análisis de tendencia'], ['informe_completo', 'Informe completo'], ['diagnostico', 'Diagnóstico del equipo'], ['informe_auditor', 'Informe de un auditor'], ['plan_accion', 'Plan de acción'], ['reclamos', 'Análisis de reclamos'], ['retroalimentacion', 'Retroalimentación'], ['correo', 'Redactar correo']];
function vistaArrego() {
  const preguntas = esAdmin() ? [] : ['¿Cuántos pallets reviso en el chequeo?', '¿Cómo hago un conteo ciego?', '¿Qué reviso en el vehículo antes de cargar?', '¿Cómo redacto un hallazgo?'];
  contenido().innerHTML = `<section class="tarjeta"><h2>Arrego · auditor senior</h2>
    <p class="nota">Auditoría de despacho, inventarios, redacción, informes, diagnóstico, planes de seguimiento y plantillas. Con internet usa los datos reales y la IA; sin internet responde con su biblioteca (Arrego + THEMENDO). Valora cada respuesta con 👍 o 👎: Arrego aprende de eso.</p>
    <div class="rapidas">${esAdmin() ? TAREAS_RAPIDAS_ADMIN.map(([k, t]) => `<button class="boton sec mini" data-t="${k}">${t}</button>`).join('') : preguntas.map((q) => `<button class="boton sec mini" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="chat" id="chat">${estado.chat.map(msgHtml).join('') || '<p class="nota">Ejemplos: «Haz el diagnóstico del equipo», «Informe del auditor Ana Pérez», «Haz el diagnóstico y luego un plan de acción y redacta el correo para el jefe».</p>'}</div>
    <form id="fChat" class="no-imprimir"><label>Escribe a Arrego<textarea id="pregunta" rows="2" placeholder="Pregunta o tarea (puede tener varias partes)…"></textarea></label><button class="boton">Enviar</button>
    <button type="button" class="boton sec" id="limpiarChat">Limpiar conversación</button></form></section>`;
  const guardarChat = () => { estado.chat = estado.chat.slice(-30); guardar('chat', estado.chat); };
  const enviar = async (texto, tarea = '') => {
    texto = String(texto || '').trim(); if (!texto) return;
    estado.chat.push({ de: 'yo', texto }); const pensando = { de: 'agente', texto: 'Arrego está trabajando… (las tareas de varias partes pueden tardar un par de minutos)' }; estado.chat.push(pensando); pintarChat();
    let resp;
    try {
      const historial = estado.chat.slice(-9, -2).map((m) => ({ de: m.de, texto: String(m.texto || '').slice(0, 800) }));
      const r = await llamar('agente', { mensaje: texto, tarea, historial }, { tiempo: 290000 });
      resp = { de: 'agente', texto: r.texto, pasos: r.pasos, fuentes: r.fuentes, tarea: r.tarea, id: r.id || '', plan: r.plan, tareas: r.tareas_propuestas || null, plantilla: r.plantilla || null, correo: r.correo || null };
    } catch (x) {
      if (x.sinSenal) { const r = await responderSinInternet(texto); resp = { de: 'agente', texto: r.texto, pasos: ['Sin internet: respuesta de la biblioteca del celular'], fuentes: r.fuentes }; }
      else resp = { de: 'agente', texto: 'No pude responder: ' + x.message };
    }
    estado.chat.splice(estado.chat.indexOf(pensando), 1, resp);
    guardarChat(); pintarChat();
  };
  const alClic = (sel, fn) => $$(sel).forEach((b) => b.addEventListener('click', async () => { try { b.disabled = true; await fn(b); } catch (x) { notificar(x.message, 'error'); } finally { b.disabled = false; } }));
  const pedidoDe = (i) => [...estado.chat.slice(0, i)].reverse().find((x) => x.de === 'yo')?.texto || 'informe';
  const pintarChat = () => {
    $('#chat').innerHTML = estado.chat.map(msgHtml).join(''); $('#chat').lastElementChild?.scrollIntoView({ block: 'nearest' });
    alClic('[data-copiar-msg]', async (b) => { await copiar(estado.chat[Number(b.dataset.copiarMsg)].texto); notificar('Copiado', 'bien'); });
    $$('[data-correo-msg]').forEach((el) => montarPanelCorreo(el, estado.chat[Number(el.dataset.correoMsg)].correo, { nombre: 'correo de Arrego', admin: esAdmin() })); // Outlook, Gmail, Teams, WhatsApp (correo-ui.js)
    alClic('[data-doc-msg]', async (b) => {
      const i = Number(b.dataset.docMsg), m = estado.chat[i];
      const r = await llamar('informe_doc', { titulo: `Arrego – ${pedidoDe(i).slice(0, 70)} – ${hoy()}`, texto: m.texto }, { tiempo: 90000 }); notificar('Guardado en Google Docs (Drive › Informes)', 'bien'); abrirFuera(r.url);
    });
    alClic('[data-hoja-msg]', async (b) => {
      const i = Number(b.dataset.hojaMsg), m = estado.chat[i];
      const r = await llamar('agente_hoja', { titulo: `Cronograma ${hoy()}`, tareas: m.tareas || [], texto: m.texto }, { tiempo: 90000 });
      notificar(`Cronograma guardado en Google Sheets (hoja «${r.hoja}»)`, 'bien'); abrirFuera(r.url);
    });
    // Plan de seguimiento → tareas reales (el administrador confirma; usa tarea_crear)
    alClic('[data-crear-tareas]', async (b) => {
      const m = estado.chat[Number(b.dataset.crearTareas)];
      if (!confirm(`¿Crear las ${m.tareas.length} tareas del plan? Cada auditor las verá con su enlace y quedarán en Google Calendar.`)) return;
      const grupos = {};
      for (const t of m.tareas) { const k = [t.vence, t.formatos.join(), t.titulo, t.nota].join('|'); (grupos[k] ||= { formatos: t.formatos, vence: t.vence, titulo: t.titulo, nota: t.nota, auditores: [] }).auditores.push(t.auditor_id); }
      let n = 0; const fallas = [];
      for (const g of Object.values(grupos)) { try { n += (await llamar('tarea_crear', g, { tiempo: 90000 })).creadas.length; } catch (x) { fallas.push(x.message); } }
      if (n) { m.tareasCreadas = n; guardarChat(); pintarChat(); }
      notificar(n ? `Se crearon ${n} tareas del plan${fallas.length ? ` (${fallas.length} grupo(s) fallaron: ${fallas[0]})` : ''}. Compártelas desde la pestaña Tareas.` : `No se creó ninguna tarea: ${fallas[0] || 'sin auditores activos'}`, n ? 'bien' : 'error');
    });
    // Plantilla de Arrego → formato personalizado (acción plantilla_guardar)
    alClic('[data-usar-formato]', async (b) => {
      // Se abre el editor para que el administrador revise ítems y críticos antes de guardarla como formato
      const m = estado.chat[Number(b.dataset.usarFormato)];
      editarPlantilla(m.plantilla, {}, 'arrego');
    });
    // 👍 / 👎: Arrego aprende (con 👎 el administrador puede escribir la corrección y queda como lección)
    alClic('[data-valorar]', async (b) => {
      const m = estado.chat[Number(b.dataset.valorar)], valor = b.dataset.v;
      let correccion = '';
      if (valor === 'no' && esAdmin()) correccion = prompt('¿Qué debió responder Arrego? (opcional: la corrección queda como lección para la próxima vez)') || '';
      const r = await llamar('agente_valorar', { id: m.id, valor, correccion, pregunta: pedidoDe(Number(b.dataset.valorar)).slice(0, 500) });
      m.valor = valor; guardarChat(); pintarChat();
      notificar(r.mensaje || 'Gracias: quedó anotado.', 'bien');
    });
  };
  $('#fChat').addEventListener('submit', (e) => { e.preventDefault(); const t = $('#pregunta').value; $('#pregunta').value = ''; enviar(t); });
  $('#limpiarChat').addEventListener('click', () => { estado.chat = []; guardar('chat', []); pintarChat(); });
  $$('[data-q]').forEach((b) => b.addEventListener('click', () => enviar(b.dataset.q)));
  $$('[data-t]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.t;
    if (k === 'informe_auditor' || k === 'retroalimentacion') { const n = prompt('¿De qué auditor? (nombre o SAP)'); if (n) enviar(`${b.textContent} de ${n}`, k); return; }
    if (k === 'correo') { const n = prompt('¿Sobre qué es el correo y para quién?'); if (n) enviar(`Redacta un correo: ${n}`, k); return; }
    if (k === 'plantilla') { const n = prompt('¿Para qué proceso es la plantilla? (ej.: devoluciones de tienda, recibo, cadena de frío, 5S en muelles)'); if (n) enviar(`Crea una plantilla de lista de chequeo para ${n}`, k); return; }
    if (k === 'plan_seguimiento') { enviar('Plan de seguimiento completo de las auditorías de despacho para las próximas 4 semanas, con frecuencia por riesgo y desempeño de cada auditor', k); return; }
    if (k === 'analisis_tendencia') { enviar('Análisis de tendencia: compara el último mes con el anterior, reincidencias por ítem y por auditor', k); return; }
    enviar(b.textContent, k);
  }));
  pintarChat();
}
function msgHtml(m, i) {
  const ag = m.de === 'agente', adm = esAdmin(), b = 'boton sec mini';
  const nombreF = (f) => formato(f)?.corto || NOMBRES_FORMATO[f] || f;
  const plan = ag && m.plan?.length > 1 ? `<ol class="pasos">${m.plan.map((p) => `<li>${esc(p.titulo)} <small>(${esc(String(p.modelo || '').split(' (')[0])})</small></li>`).join('')}</ol>` : '';
  const tareas = ag && adm && m.tareas?.length ? `<details class="pasos"><summary>${m.tareas.length} tareas propuestas</summary>${m.tareas.map((t) => `<div>${esc(t.vence)} · ${esc(t.auditor)} (${esc(t.riesgo || '')}): ${esc(t.formatos.map(nombreF).join(', '))}</div>`).join('')}</details>` : '';
  const botones = [];
  if (ag && m.texto.length > 80) botones.push(`<button class="${b}" data-copiar-msg="${i}">Copiar</button>`, adm ? `<button class="${b}" data-doc-msg="${i}">📄 Guardar en Google Docs</button>` : '');
  if (ag && adm && m.tareas?.length) botones.push(m.tareasCreadas ? `<button class="${b}" disabled>✔ ${m.tareasCreadas} tareas creadas</button>` : `<button class="${b}" data-crear-tareas="${i}">✅ Crear estas tareas (${m.tareas.length})</button>`, `<button class="${b}" data-hoja-msg="${i}">📊 Guardar en Google Sheets</button>`);
  if (ag && adm && m.plantilla) botones.push(m.formatoGuardado ? `<button class="${b}" disabled>✔ Guardado como formato</button>` : `<button class="${b}" data-usar-formato="${i}">📋 Usar como formato</button>`);
  const valorar = ag && m.id ? (m.valor ? `<span class="nota"> ${m.valor === 'si' ? '👍' : '👎'} Gracias: Arrego aprende de esto</span>` : `<button class="${b}" data-valorar="${i}" data-v="si" title="Me sirvió" aria-label="Me sirvió">👍</button><button class="${b}" data-valorar="${i}" data-v="no" title="No me sirvió" aria-label="No me sirvió">👎</button>`) : '';
  return `<div class="msg ${m.de}">${esc(m.texto)}${plan}${m.pasos?.length ? `<div class="pasos">${m.pasos.map(esc).join(' · ')}</div>` : ''}${m.fuentes?.length ? `<div class="pasos">Fuentes: ${m.fuentes.slice(0, 3).map(esc).join('; ')}</div>` : ''}${tareas}${botones.join('') || valorar ? `<div>${botones.join('')}${valorar}</div>` : ''}${ag && m.correo ? `<div data-correo-msg="${i}"></div>` : ''}</div>`;
}

// ---------------------------------------------------------------- AJUSTES
async function vistaAjustes() {
  const admin = esAdmin();
  contenido().innerHTML = `<section class="tarjeta"><h2>Ajustes</h2>
    <label>Nube (Apps Script)<input id="aNube" value="${esc(sesion.nube)}"></label><button class="boton sec" id="aGuardarNube">Guardar dirección</button>
    ${admin ? `<label>Página pública para los enlaces de WhatsApp<input id="aPagina" value="${esc(paginaPublica())}"></label><button class="boton sec" id="aGuardarPagina">Guardar página</button>
      <h3>Biblioteca de Arrego</h3><p class="nota" id="bibEstado">Revisando…</p><button class="boton" id="bibSubir">Subir biblioteca a Drive</button>
      <h3>Formatos y plantillas</h3><p class="nota">Todo se gestiona en la pestaña «Plantillas»: los 5 fijos, tus formatos (copiar desde foto, editar, activar o desactivar), el catálogo de fuentes confiables y las listas que aprenden.</p>
      <div class="rapidas"><button class="boton" id="aIrPlantillas">📋 Abrir Plantillas</button></div><p class="nota">Accesos rápidos a tus formatos personalizados:</p><div id="pAjustes"></div>
      <h3>Herramientas de Google</h3><div id="gAjustes"><p class="nota">Revisando…</p></div>
      <h3>Inteligencia artificial</h3><p class="nota" id="iaEstado">—</p><p class="nota">Las llaves de Gemini (GEMINI_KEY) y Groq (GROQ_KEY) se pegan en la nube: Apps Script › Configuración del proyecto › Propiedades del script.</p>` : ''}
    <h3>App</h3><p class="nota">Versión ${VERSION_APP}${window.AuditoriasAndroid ? ' · Android' : ''}</p><button class="boton sec" id="aAct">Buscar actualización</button>
    <h3>Sesión</h3><p class="nota">${admin ? 'Administrador' : `Auditor: ${esc(sesion.yo?.auditor?.nombre || '')}`}</p><button class="boton peligro" id="aSalir">Cerrar sesión</button></section>`;
  $('#aGuardarNube').addEventListener('click', () => { sesion.nube = $('#aNube').value; notificar('Guardado', 'bien'); });
  $('#aSalir').addEventListener('click', () => { if (confirm('¿Cerrar sesión en este celular? (lo que esté por enviar se queda guardado)')) { sesion.salir(); mostrarEntrada(); } });
  $('#aAct').addEventListener('click', buscarActualizacion);
  if (!admin) return;
  $('#aGuardarPagina').addEventListener('click', async () => { try { const r = await llamar('config', { pagina: $('#aPagina').value.trim() }); guardar('pagina', r.pagina); notificar('Página guardada', 'bien'); } catch (x) { notificar(x.message, 'error'); } });
  $('#bibSubir').addEventListener('click', subirBiblioteca);
  revisarBiblioteca();
  pintarGoogle();
  $('#aIrPlantillas').addEventListener('click', () => ir('plantillas'));
  pintarPersonalizados();
}

// ---------------------------------------------------------------- FORMATOS PERSONALIZADOS (copiar desde foto)
function pintarPersonalizados(lista) {
  const el = $('#pAjustes'); if (!el) return;
  if (!lista) {
    el.innerHTML = PERSONALIZADOS.length ? '' : '<p class="nota">Revisando…</p>';
    if (PERSONALIZADOS.length) pintarPersonalizados(PERSONALIZADOS);
    sincronizarPlantillas().then(() => pintarPersonalizados(PERSONALIZADOS)).catch((x) => { if (!PERSONALIZADOS.length) el.innerHTML = `<p class="nota">${esc(x.sinSenal ? 'Sin internet.' : x.message)}</p>`; });
    return;
  }
  el.innerHTML = lista.length ? `<ul class="lista">${lista.map((f) => `<li><b>${esc(f.codigo)} · ${esc(f.corto)}</b> <span class="chip ${f.activo !== false ? 'verde' : 'gris'}">${f.activo !== false ? 'activo' : 'inactivo'}</span> <span class="nota">v${esc(f.version)}</span>
    <div class="rapidas"><button class="boton sec mini" data-p-editar="${esc(f.id)}">Editar</button><button class="boton sec mini" data-p-estado="${esc(f.id)}" data-activo="${f.activo !== false ? '0' : '1'}">${f.activo !== false ? 'Desactivar' : 'Activar'}</button><button class="boton sec mini" data-p-blanco="${esc(f.id)}">🖨 Imprimir en blanco</button></div></li>`).join('')}</ul>`
    : '<p class="nota">Aún no hay formatos personalizados. Créalos en la pestaña «Plantillas» (desde foto, copiando un fijo o del catálogo).</p>';
  $$('[data-p-editar]').forEach((b) => b.addEventListener('click', () => { const f = formato(b.dataset.pEditar); if (f) editarPlantilla(JSON.parse(JSON.stringify(f)), {}, 'ajustes'); }));
  $$('[data-p-blanco]').forEach((b) => b.addEventListener('click', () => imprimirHtml(htmlImpresion(b.dataset.pBlanco, datosEnBlanco(b.dataset.pBlanco), { registro: { id: 'EN BLANCO' }, enBlanco: true }))));
  $$('[data-p-estado]').forEach((b) => b.addEventListener('click', async () => {
    const activo = b.dataset.activo === '1';
    if (!activo && !confirm('¿Desactivar este formato? No se borra nada: sus registros y PDF se quedan, pero ya no se podrá asignar ni llenar.')) return;
    try { await llamar('plantilla_estado', { id: b.dataset.pEstado, activo }); await sincronizarPlantillas(); notificar(activo ? 'Formato activado' : 'Formato desactivado', 'bien'); pintarPersonalizados(PERSONALIZADOS); }
    catch (x) { notificar(x.message, 'error'); }
  }));
}

const botonCopiarFoto = (id) => `<label class="boton verde" style="display:inline-flex">📷 Copiar un formato nuevo desde foto<input type="file" accept="image/*" capture="environment" id="${id}" hidden></label>`;
// Foto del papel → virtualizar → la IA copia la estructura → pantalla de revisión
function conectarCopiarFoto(idInput, idInfo, volver) {
  $('#' + idInput)?.addEventListener('change', async (e) => {
    const archivo = e.target.files[0]; e.target.value = '';
    if (!archivo) return;
    const info = $('#' + idInfo);
    info.innerHTML = '<p class="nota">Virtualizando la hoja y copiando su estructura con IA… (puede tardar un minuto)</p>';
    try {
      const v = await virtualizarDocumento(archivo);
      notificar(`Hoja virtualizada${v.recortada ? ' y recortada' : ''}: ${fmt(v.original / 1024)} KB → ${fmt(v.bytes / 1024)} KB. La IA está copiando el formato…`);
      const r = await llamar('plantilla_desde_foto', { base64: v.dato }, { tiempo: 150000 });
      editarPlantilla(r.borrador, { foto_id: r.foto_id, avisos: r.avisos, dudas: r.dudas, modelo: r.modelo, confianza: r.confianza, imagen: v.dato }, volver);
    } catch (x) { info.innerHTML = `<div class="aviso error">${esc(x.sinSenal ? 'Sin señal: copiar un formato necesita internet.' : x.message)}</div>`; }
  });
}

// Pantalla de revisión / edición sencilla de un formato personalizado (nuevo o guardado)
const TIPOS_EDITOR = [['texto', 'Texto'], ['numero', 'Número'], ['fecha', 'Fecha'], ['hora', 'Hora'], ['opciones', 'Opciones'], ['area', 'Texto largo'], ['foto', 'Foto']];
const TIPOS_COL_EDITOR = [['texto', 'Texto'], ['numero', 'Número'], ['fecha', 'Fecha'], ['hora', 'Hora'], ['sino', 'Sí / No']];
function editarPlantilla(def, info = {}, volver = 'llenar') {
  const p = JSON.parse(JSON.stringify(def || {}));
  p.encabezado = Array.isArray(p.encabezado) ? p.encabezado : []; p.secciones = Array.isArray(p.secciones) ? p.secciones : []; p.firmas = Array.isArray(p.firmas) ? p.firmas : [];
  // Campos de «Código SAP del artículo», «Artículo / producto» y «Operador(es)»: van en los formatos nuevos (se pueden quitar)
  const agregarArticulo = () => {
    const tiene = (t) => [...p.encabezado, ...p.secciones.flatMap((x) => x.campos || x.columnas || [])].some((c) => listaDeCampo(c) === t);
    const s = SECCION_ARTICULO(); s.campos = s.campos.filter((c) => !tiene(c.lista)); if (!s.campos.length) return;
    let i = p.secciones.length; while (i > 0 && p.secciones[i - 1].tipo === 'area') i--;
    p.secciones.splice(i, 0, s);
  };
  if (!p.id && !tieneCamposArticulo(p)) agregarArticulo();
  const OPS_LISTA = [['', 'Según el nombre'], ['ninguna', 'Sin lista'], ...TIPOS_LISTA.map((t) => [t, NOMBRES_LISTA[t]])];
  const selLista = (ruta, c) => (!c.tipo || c.tipo === 'texto' ? sel(`${ruta}.lista`, OPS_LISTA, 'Lista desplegable que aprende') : '');
  const valor = (ruta) => ruta.split('.').reduce((o, k) => (o == null ? o : o[k]), p);
  const poner = (ruta, v) => { const r = ruta.split('.'), u = r.pop(); r.reduce((o, k) => o[k], p)[u] = v; };
  const inp = (ruta, etq, extra = '') => `<label>${esc(etq)}<input data-p="${ruta}" value="${esc(valor(ruta))}" ${extra}></label>`;
  const sel = (ruta, ops, etq) => `<label>${esc(etq)}<select data-p="${ruta}">${ops.map(([k, t]) => `<option value="${k}" ${valor(ruta) === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const chk = (ruta, etq) => `<label style="display:flex;gap:6px;align-items:center;font-weight:400"><input type="checkbox" data-pc="${ruta}" ${valor(ruta) ? 'checked' : ''} style="width:auto;min-height:0"> ${esc(etq)}</label>`;
  const mover = (lista, i) => `<span class="rapidas" style="margin:0"><button type="button" class="boton sec mini" data-mover="${lista}|${i}|-1" aria-label="Subir">↑</button><button type="button" class="boton sec mini" data-mover="${lista}|${i}|1" aria-label="Bajar">↓</button><button type="button" class="boton sec mini" data-quitar="${lista}|${i}" aria-label="Quitar">✕</button></span>`;
  const campos = (lista) => `${valor(lista).map((c, i) => c.tipo === 'auto' || c.de ? '' : `<div class="item"><div class="fila">${inp(`${lista}.${i}.etiqueta`, 'Campo')}${sel(`${lista}.${i}.tipo`, TIPOS_EDITOR, 'Tipo')}${selLista(`${lista}.${i}`, c)}</div>
      ${c.tipo === 'opciones' ? `<label>Opciones (separadas por coma)<input data-p-ops="${lista}.${i}.opciones" value="${esc((c.opciones || []).join(', '))}"></label>` : ''}${chk(`${lista}.${i}.requerido`, 'Obligatorio')}${mover(lista, i)}</div>`).join('')}
    <button type="button" class="boton sec mini" data-agregar="${lista}|campo">+ Campo</button>`;
  const pintar = () => {
    const autos = p.encabezado.filter((c) => c.tipo === 'auto' || c.de).map((c) => c.etiqueta);
    contenido().innerHTML = `<section class="tarjeta"><div class="rapidas no-imprimir"><button class="boton sec mini" id="pVolver">← Volver</button></div>
      <h2>${p.id ? 'Editar formato personalizado' : 'Revisar el formato copiado'}</h2>
      ${info.modelo ? `<div class="aviso ${info.modelo === 'Gemini' || info.modelo === 'Groq' ? 'bien' : ''}"><div style="display:flex;gap:10px;align-items:flex-start">${info.imagen ? `<img src="${info.imagen}" alt="Hoja" style="width:84px;border:1px solid #ccc;border-radius:6px">` : ''}
        <div>${info.modelo === 'Gemini' || info.modelo === 'Groq' ? `<b>La IA (${esc(info.modelo)}) copió la estructura del papel</b>${info.confianza ? ` · confianza ${Math.round(info.confianza * 100)} %` : ''}.` : '<b>La IA no pudo copiar el formato:</b> ármalo aquí.'}
        ${[...(info.dudas || []), ...(info.avisos || [])].length ? `<ul>${[...(info.dudas || []), ...(info.avisos || [])].map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}<span class="nota">Revisa títulos, ítems y cuáles son críticos antes de guardar.</span></div></div></div>` : ''}
      ${info.nota ? `<div class="aviso">${esc(info.nota)}${info.catalogo ? fuenteHtml(info.catalogo.fuente) : ''}</div>` : ''}${!info.nota && p.fuente ? fuenteHtml(p.fuente) : ''}
      <div class="fila">${inp('titulo', 'Título del formato *')}${inp('codigo', 'Código')}${inp('corto', 'Nombre corto')}${inp('categoria', 'Categoría')}</div>${inp('descripcion', 'Para qué sirve')}
      <h3>Encabezado</h3><p class="nota">Automáticos (los pone la app): ${esc(autos.join(', ') || 'nombre y SAP del auditor')}.</p>${campos('encabezado')}
      ${p.secciones.map((s, k) => `<div class="seccion-f"><div class="rapidas" style="justify-content:space-between"><b>Sección ${k + 1} · ${{ checklist: 'Lista de chequeo', campos: 'Datos', lineas: 'Tabla', area: 'Texto libre' }[s.tipo] || s.tipo}</b>${mover('secciones', k)}</div>
        ${s.tipo === 'area' ? inp(`secciones.${k}.etiqueta`, 'Título del espacio') : inp(`secciones.${k}.titulo`, 'Título de la sección')}
        ${s.tipo === 'checklist' ? `${sel(`secciones.${k}.escala`, [['sino', 'Cumple / No cumple / N.A.'], ['puntaje', 'Puntaje de 1 a 5']], 'Cómo se califica')}
          ${(s.items || []).map((it, i) => `<div class="item"><div class="tit">${i + 1}.</div>${inp(`secciones.${k}.items.${i}.titulo`, 'Ítem')}${inp(`secciones.${k}.items.${i}.texto`, 'Detalle (opcional)')}${chk(`secciones.${k}.items.${i}.critico`, 'Crítico')}${mover(`secciones.${k}.items`, i)}</div>`).join('')}
          <button type="button" class="boton sec mini" data-agregar="secciones.${k}.items|item">+ Ítem</button>` : ''}
        ${s.tipo === 'campos' ? campos(`secciones.${k}.campos`) : ''}
        ${s.tipo === 'lineas' ? `${(s.columnas || []).map((c, i) => `<div class="item"><div class="fila">${inp(`secciones.${k}.columnas.${i}.etiqueta`, 'Columna')}${sel(`secciones.${k}.columnas.${i}.tipo`, TIPOS_COL_EDITOR, 'Tipo')}${selLista(`secciones.${k}.columnas.${i}`, c)}</div>${c.tipo === 'sino' ? chk(`secciones.${k}.columnas.${i}.critico`, '«No» es crítico') : ''}${mover(`secciones.${k}.columnas`, i)}</div>`).join('')}
          <button type="button" class="boton sec mini" data-agregar="secciones.${k}.columnas|columna">+ Columna</button>` : ''}</div>`).join('')}
      <div class="rapidas"><select id="pTipoSec" aria-label="Tipo de sección"><option value="checklist">Lista de chequeo</option><option value="lineas">Tabla</option><option value="campos">Datos</option><option value="area">Texto libre</option></select><button type="button" class="boton sec" id="pSec">+ Sección</button>${tieneCamposArticulo(p) ? '' : '<button type="button" class="boton sec" id="pArticulo">+ Campos de artículo SAP y operador</button>'}</div>
      <h3>Firmas</h3>${p.firmas.map((fi, i) => `<div class="item">${inp(`firmas.${i}.etiqueta`, 'Firma')}${mover('firmas', i)}</div>`).join('')}<button type="button" class="boton sec mini" data-agregar="firmas|firma">+ Firma</button>
      <div class="rapidas"><button class="boton verde" id="pGuardar">Guardar formato</button><button class="boton sec" id="pVista">Vista previa en blanco</button></div><div id="pPrevia"></div></section>`;
    conectar();
  };
  const conectar = () => {
    $('#pVolver').addEventListener('click', () => ir(volver));
    conectarFuentes(contenido());
    $('#pArticulo')?.addEventListener('click', () => { agregarArticulo(); pintar(); });
    $$('[data-p]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { poner(el.dataset.p, el.value); if (el.tagName === 'SELECT') pintar(); }));
    $$('[data-pc]').forEach((el) => el.addEventListener('change', () => { poner(el.dataset.pc, el.checked); }));
    $$('[data-p-ops]').forEach((el) => el.addEventListener('input', () => { poner(el.dataset.pOps, el.value.split(',').map((x) => x.trim()).filter(Boolean)); }));
    $$('[data-mover]').forEach((b) => b.addEventListener('click', () => {
      const [ruta, i, d] = b.dataset.mover.split('|'), l = valor(ruta), a = Number(i), z = a + Number(d);
      if (z < 0 || z >= l.length) return;
      [l[a], l[z]] = [l[z], l[a]]; pintar();
    }));
    $$('[data-quitar]').forEach((b) => b.addEventListener('click', () => { const [ruta, i] = b.dataset.quitar.split('|'); valor(ruta).splice(Number(i), 1); pintar(); }));
    $$('[data-agregar]').forEach((b) => b.addEventListener('click', () => {
      const [ruta, que] = b.dataset.agregar.split('|'), l = valor(ruta);
      l.push(que === 'item' ? { titulo: '', texto: '', critico: false } : que === 'columna' ? { etiqueta: '', tipo: 'texto' } : que === 'firma' ? { etiqueta: 'Firma', pie: 'Nombre y cargo' } : { etiqueta: '', tipo: 'texto' });
      pintar();
      const ult = $$(`[data-p^="${ruta}.${l.length - 1}."]`)[0]; if (ult) ult.focus();
    }));
    $('#pSec').addEventListener('click', () => {
      const t = $('#pTipoSec').value;
      p.secciones.push(t === 'checklist' ? { tipo: 'checklist', titulo: 'Lista de chequeo', escala: 'sino', items: [{ titulo: '', texto: '', critico: false }] } : t === 'lineas' ? { tipo: 'lineas', titulo: 'Tabla', columnas: [{ etiqueta: 'Descripción', tipo: 'texto' }, { etiqueta: 'Cantidad', tipo: 'numero' }] }
        : t === 'campos' ? { tipo: 'campos', titulo: 'Datos', campos: [{ etiqueta: '', tipo: 'texto' }] } : { tipo: 'area', etiqueta: 'Observaciones' });
      pintar();
    });
    $('#pVista').addEventListener('click', () => {
      const { formato: f } = limpiarPlantilla({ ...p, id: p.id || 'p-vista0' });
      registrarFormatos(PERSONALIZADOS.filter((x) => x.id !== f.id).concat([f]));
      const h = htmlImpresion(f.id, datosEnBlanco(f.id), { registro: { id: 'EN BLANCO' }, enBlanco: true });
      registrarFormatos(leer('plantillas', []));
      $('#pPrevia').innerHTML = `<iframe class="vista" title="Vista previa" sandbox="allow-modals allow-same-origin"></iframe>`;
      $('#pPrevia iframe').srcdoc = h; $('#pPrevia iframe').scrollIntoView({ behavior: 'smooth' });
    });
    $('#pGuardar').addEventListener('click', async () => {
      if (!String(p.titulo || '').trim()) return notificar('Escribe el título del formato', 'error');
      const { formato: f, avisos } = limpiarPlantilla(p);
      if (!f.secciones.some((s) => s.tipo !== 'area') && !confirm('El formato solo tiene espacios de texto libre. ¿Guardarlo así?')) return;
      const b = $('#pGuardar'); b.disabled = true;
      try {
        const r = await llamar('plantilla_guardar', { plantilla: { ...p, id: p.id || undefined }, foto_id: info.foto_id || '' }, { tiempo: 90000 });
        await sincronizarPlantillas().catch(() => {});
        notificar(`Guardado: ${r.plantilla.codigo} · versión ${r.plantilla.version}. Ya se puede asignar en «Tareas».`, 'bien');
        if (avisos.length) console.info(avisos.join(' · '));
        ir(volver);
      } catch (x) { b.disabled = false; notificar(x.sinSenal ? 'Sin señal: guardar el formato necesita internet' : x.message, 'error'); }
    });
  };
  pintar();
}

async function pintarGoogle(g) {
  const el = $('#gAjustes'); if (!el) return;
  try { if (!g) g = (await llamar('config')).google; } catch (x) { el.innerHTML = `<p class="nota">${esc(x.sinSenal ? 'Sin internet.' : x.message)}</p>`; return; }
  const sw = (k, t) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-g="${k}" ${g[k] ? 'checked' : ''} style="width:auto;min-height:0"> ${t}</label>`;
  el.innerHTML = `<label>Correo del administrador (Gmail)<input id="gCorreo" type="email" value="${esc(g.correo)}"></label>
    ${sw('aviso_auditor', '✉️ Gmail: mandar a cada auditor el PDF de su formato')}
    ${sw('aviso_critico', '⚠️ Gmail: avisarme cuando haya un hallazgo crítico')}
    ${sw('calendario', '📅 Google Calendar: plazos de las tareas en el calendario «Auditorías de despacho»')}
    ${sw('automaticos', '⏰ Automáticos: cada día a las 6 a. m. las tareas vencidas, y cada lunes el resumen de la semana')}
    <p class="nota">Correos que quedan hoy: ${g.correos_restantes ?? '—'} (Gmail gratis permite unos 100 al día).</p>
    <div class="rapidas"><button class="boton sec" id="gGuardar">Guardar</button><button class="boton sec" id="gPlantillas">🖨 Plantillas para imprimir (Drive)</button></div><div id="gPl"></div>`;
  $('#gGuardar').addEventListener('click', async () => {
    const datos = { correo: $('#gCorreo').value.trim() }; $$('[data-g]').forEach((c) => { datos[c.dataset.g] = c.checked; });
    try { const r = await llamar('google', datos, { tiempo: 60000 }); notificar('Herramientas de Google guardadas', 'bien'); pintarGoogle(r); } catch (x) { notificar(x.message, 'error'); }
  });
  $('#gPlantillas').addEventListener('click', async () => {
    try { notificar('Preparando las plantillas en Drive…'); const r = await llamar('plantillas', {}, { tiempo: 120000 });
      $('#gPl').innerHTML = `<ul class="lista">${r.plantillas.map((p) => `<li>${esc(p.nombre)} <button class="boton sec mini" data-abrir="${esc(p.url)}">Abrir</button></li>`).join('')}</ul><p class="nota">Imprímelas, llénalas a mano y luego usa «📷 Escanear formato en papel».</p>`;
      $$('[data-abrir]').forEach((b) => b.addEventListener('click', () => abrirFuera(b.dataset.abrir)));
    } catch (x) { notificar(x.message, 'error'); }
  });
}

async function docsLocales() {
  const ind = await (await fetch('biblioteca/indice.json')).json();
  return Promise.all(ind.documentos.map(async (d) => ({ nombre: d.nombre, contenido: await (await fetch('biblioteca/' + d.nombre)).text() })));
}
async function revisarBiblioteca() {
  const el = $('#bibEstado'); if (!el) return;
  try {
    const [loc, nube, cfg] = await Promise.all([docsLocales(), llamar('biblioteca_listar'), llamar('config')]);
    const enDrive = new Map(nube.documentos.map((d) => [d.nombre, d]));
    const faltan = loc.filter((d) => !enDrive.has(d.nombre)), cambiados = loc.filter((d) => enDrive.has(d.nombre) && enDrive.get(d.nombre).bytes !== d.contenido.length);
    el.innerHTML = !faltan.length && !cambiados.length ? `<span style="color:#1f7a44;font-weight:700">✅ Drive al día: ${loc.length} de ${loc.length} documentos</span>` : `⚠️ Drive desactualizado: faltan ${faltan.length}, cambiaron ${cambiados.length}. Toca «Subir biblioteca a Drive».`;
    $('#iaEstado').textContent = `Gemini: ${cfg.ia.gemini ? 'activa' : 'sin llave'} · Groq: ${cfg.ia.groq ? 'activa' : 'sin llave'}`;
  } catch (x) { el.textContent = x.sinSenal ? 'Sin internet: no se puede revisar Drive ahora.' : x.message; }
}
async function subirBiblioteca() {
  const b = $('#bibSubir'); b.disabled = true;
  try {
    const docs = await docsLocales(); let n = 0;
    for (let i = 0; i < docs.length; i += 8) { const r = await llamar('biblioteca_importar', { documentos: docs.slice(i, i + 8), reemplazar: true }, { tiempo: 120000 }); n += r.guardados; b.textContent = `Subiendo… ${Math.min(i + 8, docs.length)} de ${docs.length}`; }
    notificar(`${n} documentos guardados en Drive`, 'bien');
  } catch (x) { notificar(x.message, 'error'); }
  b.disabled = false; b.textContent = 'Subir biblioteca a Drive';
  revisarBiblioteca();
}
async function buscarActualizacion() {
  try {
    const r = await llamar('apk_ultima');
    const ua = navigator.userAgent.match(/AuditoriasAndroid\/([\d.]+)/);
    if (!r.url) return notificar('Todavía no hay APK publicada en la nube');
    if (ua && ua[1] === r.version) return notificar('Ya tienes la última versión (' + r.version + ')', 'bien');
    if (!confirm(`Hay una versión ${r.version}. ¿Descargarla e instalarla?`)) return;
    const A = window.AuditoriasAndroid;
    if (A && A.actualizar) { window.__actualizacion = (t) => notificar(t); A.actualizar(r.url); } else abrirFuera(r.url);
  } catch (x) { notificar(x.message, 'error'); }
}

iniciar();
cargarBiblioteca().catch(() => {});
