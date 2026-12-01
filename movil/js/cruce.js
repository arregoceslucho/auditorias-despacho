// Pestaña «Cruce» (administrador): reclamaciones de tiendas contra las auditorías hechas.
// 1) Cargar: Excel/CSV (con mapeo de columnas), a mano o desde correos (.eml/.txt/.html/.msg, texto pegado o Gmail).
//    Arrego lee los correos y saca las reclamaciones; el administrador revisa y guarda.
// 2) Cruce automático (tienda/ruta, fecha ± días, SAP y pallet) con su clasificación, auditor y PDF.
// 3) Indicadores, análisis de Arrego y respuesta a la tienda; exportar a Excel/PDF y como correo.
import { $, $$, esc, hoy, leer, guardar, llamar, notificar, abrirFuera } from './base.js';
import { leerEml, textoDeMsg, htmlATexto } from './correo.js';
import { montarPanelCorreo, correoDeTexto } from './correo-ui.js';
import { excelDeHojas, svgAPng } from './informes.js';

const contenido = () => $('#contenido');
const CAMPOS = [['fecha', 'Fecha', /fecha|date|dia/], ['tienda', 'Tienda', /tienda|punto|sucursal|almac|cliente|destino/], ['ruta', 'Ruta', /ruta/], ['sap', 'SAP / código', /sap|c[oó]d|sku|plu|material|^art[ií]culo$|ean/],
  ['articulo', 'Descripción', /desc|producto|nombre|art[ií]culo/], ['cantidad', 'Cantidad', /cant|unid|und|qty/], ['tipo', 'Tipo', /tipo|novedad|motivo|causa|reclamo/], ['pallet', 'Pallet / LPN', /pallet|lpn|estiba/], ['observacion', 'Observación', /obs|coment|detalle|nota/]];
const TIPOS = ['Faltante', 'Sobrante', 'Trocado', 'Avería / aplastado', 'Vencido / próximo a vencer', 'Mal paletizado', 'Otro'];
const CLASE = { detectado: ['verde', 'Con hallazgo'], conforme: ['amarillo', 'Auditado y conforme'], no_auditado: ['rojo', 'No auditado'] };
const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const chk = 'style="width:auto;min-height:0"';
const pendientes = []; // grupos por revisar: { titulo, origen, correo, modelo, filas }
const b64DeArchivo = async (f) => { const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

export async function vistaCruce() {
  const f = leer('cruceFiltros', { desde: '', hasta: '', ventana: 3, tienda: '' });
  contenido().innerHTML = `<section class="tarjeta"><h2>Cruce: reclamaciones de tiendas vs. auditorías</h2>
    <p class="nota">Carga las reclamaciones (Excel, a mano o desde correos) y crúzalas con los formatos auditados por tienda/ruta, fecha, SAP y pallet.</p>
    <div class="rapidas" role="tablist">${[['excel', '📊 Excel / CSV'], ['correos', '✉️ Correos'], ['gmail', '🔎 Buscar en Gmail'], ['mano', '✍️ A mano']].map(([k, t], i) => `<button type="button" class="boton ${i ? 'sec' : ''}" data-carga="${k}" role="tab">${t}</button>`).join('')}</div>
    <div id="cCarga"></div><div id="cPendientes"></div></section>
    <section class="tarjeta"><h2>Cruce</h2><div class="fila"><label>Desde<input type="date" id="cDesde" value="${esc(f.desde)}"></label><label>Hasta<input type="date" id="cHasta" value="${esc(f.hasta)}"></label>
      <label>Ventana (± días del despacho)<input type="number" id="cVentana" min="0" max="15" value="${esc(f.ventana)}" inputmode="numeric"></label><label>Tienda (opcional)<input id="cTienda" value="${esc(f.tienda)}"></label></div>
      <p class="nota">Sin fechas: los últimos 30 días.</p><button class="boton" id="cCruzar">Cruzar</button><div id="cResultado"></div></section>
    <section class="tarjeta"><h2>Reclamaciones guardadas</h2><div id="cLista"><p class="nota">Cargando…</p></div></section>`;
  const pestana = (k) => { $$('[data-carga]').forEach((b) => b.classList.toggle('sec', b.dataset.carga !== k)); ({ excel: cargaExcel, correos: cargaCorreos, gmail: cargaGmail, mano: cargaMano })[k](); };
  $$('[data-carga]').forEach((b) => b.addEventListener('click', () => pestana(b.dataset.carga)));
  pestana('excel');
  pintarPendientes();
  $('#cCruzar').addEventListener('click', cruzar);
  listaGuardadas();
}

// ---------------------------------------------------------------- cargar desde Excel / CSV
function cargaExcel() {
  $('#cCarga').innerHTML = `<label>Archivo de reclamaciones (.xlsx, .xls o .csv)<input type="file" id="cArchivo" accept=".xlsx,.xls,.csv,text/csv"></label><div id="cMapeo"></div>`;
  $('#cArchivo').addEventListener('change', async (e) => {
    const a = e.target.files[0]; if (!a) return;
    try {
      const libro = XLSX.read(new Uint8Array(await a.arrayBuffer()), { type: 'array', cellDates: true, codepage: 65001 });
      const h = libro.Sheets[libro.SheetNames[0]];
      const filas = XLSX.utils.sheet_to_json(h, { header: 1, raw: false, dateNF: 'yyyy-mm-dd', defval: '' }).filter((x) => x.some((v) => String(v).trim()));
      const iCab = Math.max(0, filas.findIndex((x) => x.filter((v) => String(v).trim()).length >= 2));
      const cab = filas[iCab].map((v, i) => String(v).trim() || `Columna ${i + 1}`), datos = filas.slice(iCab + 1);
      const usado = new Set();
      const adivinar = (re) => { const i = cab.findIndex((c, k) => !usado.has(k) && re.test(sinTildes(c))); if (i >= 0) usado.add(i); return i; };
      const mapa = Object.fromEntries(CAMPOS.map(([k, , re]) => [k, adivinar(re)]));
      $('#cMapeo').innerHTML = `<p class="nota">${datos.length} fila(s) en «${esc(libro.SheetNames[0])}». Revisa qué columna es cada dato:</p><div class="fila">${CAMPOS.map(([k, t]) => `<label>${t}<select data-mapa="${k}"><option value="-1">— no viene —</option>${cab.map((c, i) => `<option value="${i}" ${mapa[k] === i ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`).join('')}</div>
        <button type="button" class="boton" id="cVerExcel">Revisar reclamaciones</button>`;
      $('#cVerExcel').addEventListener('click', () => {
        const m = Object.fromEntries($$('[data-mapa]').map((s) => [s.dataset.mapa, Number(s.value)]));
        if (m.tienda < 0 && m.sap < 0) return notificar('Elige al menos la columna de la tienda o del SAP', 'error');
        const filasR = datos.map((x) => Object.fromEntries(CAMPOS.map(([k]) => [k, m[k] >= 0 ? String(x[m[k]] ?? '').trim() : '']))).filter((r) => r.tienda || r.sap);
        pendientes.push({ titulo: `Excel: ${a.name}`, origen: 'excel', correo: null, modelo: '', filas: filasR.map(normalizarFila) });
        pintarPendientes(); notificar(`${filasR.length} reclamación(es) listas para revisar`, 'bien');
      });
    } catch (x) { notificar('No pude leer el archivo: ' + x.message, 'error'); }
  });
}
function normalizarFila(r) {
  const t = sinTildes(r.tipo); const tipo = TIPOS.find((x) => sinTildes(x) === t) || (/falt/.test(t) ? 'Faltante' : /sobr/.test(t) ? 'Sobrante' : /troc|cambi/.test(t) ? 'Trocado' : /aver|aplast|rot|dan/.test(t) ? 'Avería / aplastado' : /venc|fefo/.test(t) ? 'Vencido / próximo a vencer' : /palet/.test(t) ? 'Mal paletizado' : r.tipo ? 'Otro' : 'Otro');
  const f = String(r.fecha || ''), m = f.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  return { ...r, tipo, fecha: m ? `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : f.slice(0, 10) || hoy(), sap: String(r.sap || '').replace(/\.0+$/, '') };
}

// ---------------------------------------------------------------- cargar desde correos (archivos o texto pegado)
function cargaCorreos() {
  $('#cCarga').innerHTML = `<label>Correos guardados (.eml, .msg, .html o .txt; puedes elegir varios)<input type="file" id="cCorreos" multiple accept=".eml,.msg,.html,.htm,.txt,message/rfc822,text/plain,text/html"></label>
    <label>…o pega aquí el texto del correo<textarea id="cPegar" rows="5" placeholder="De: tienda… Asunto: … (pega todo el correo)"></textarea></label>
    <button type="button" class="boton" id="cLeer">✨ Leer con Arrego</button><p class="nota" id="cLeyendo"></p>`;
  $('#cLeer').addEventListener('click', async (e) => {
    const b = e.currentTarget, archivos = [...$('#cCorreos').files], pegado = $('#cPegar').value.trim();
    if (!archivos.length && !pegado) return notificar('Adjunta un correo o pega su texto', 'error');
    b.disabled = true; $('#cLeyendo').textContent = 'Leyendo los correos…';
    try {
      const correos = [];
      for (const a of archivos.slice(0, 10)) {
        const n = a.name.toLowerCase();
        let c = { nombre: a.name, asunto: '', de: '', fecha: '', texto: '' };
        if (/\.msg$/.test(n)) { const m = textoDeMsg(new Uint8Array(await a.arrayBuffer())); c.asunto = m.asunto; c.texto = m.texto; }
        else { const t = await a.text(); if (/\.eml$/.test(n) || /^(from|received|subject|mime-version|return-path):/im.test(t.slice(0, 3000))) { const m = leerEml(t); Object.assign(c, { asunto: m.asunto, de: m.de, fecha: m.fecha, texto: m.texto }); } else c.texto = /\.html?$/.test(n) ? htmlATexto(t) : t; }
        c.base64 = a.size <= 6e6 ? await b64DeArchivo(a) : '';
        correos.push(c);
      }
      if (pegado) correos.push({ nombre: 'correo pegado', asunto: (pegado.match(/^asunto:\s*(.+)$/im) || [])[1] || '', de: (pegado.match(/^de:\s*(.+)$/im) || [])[1] || '', texto: pegado });
      $('#cLeyendo').textContent = 'Arrego está leyendo los correos… (con IA puede tardar un minuto)';
      const r = await llamar('reclamaciones_extraer', { correos: correos.map(({ base64, ...x }) => x) }, { tiempo: 180000 });
      r.correos.forEach((x) => { const c = correos[x.correo]; pendientes.push({ titulo: `Correo: ${c.asunto || c.nombre}`, origen: 'correo', modelo: x.modelo, correo: { nombre: c.nombre.includes('.') ? c.nombre : 'correo pegado.txt', asunto: c.asunto, de: c.de, base64: c.base64 || '', texto: c.base64 ? '' : c.texto }, filas: x.reclamaciones, aviso: x.aviso }); });
      $('#cLeyendo').textContent = `Listo: ${r.total} reclamación(es) en ${r.correos.length} correo(s). Revísalas abajo y guarda.`;
      pintarPendientes();
    } catch (x) { $('#cLeyendo').textContent = ''; notificar(x.message, 'error'); } finally { b.disabled = false; }
  });
}

// ---------------------------------------------------------------- buscar en Gmail (solo lectura)
function cargaGmail() {
  $('#cCarga').innerHTML = `<div class="fila"><label>Asunto contiene<input id="gAsunto" placeholder="reclamo, novedad, devolución…"></label><label>Remitente<input id="gDe" placeholder="tienda o correo"></label>
    <label>Desde<input type="date" id="gDesde" value="${esc(new Date(Date.now() - 12 * 864e5).toISOString().slice(0, 10))}"></label><label>Hasta<input type="date" id="gHasta" value="${esc(hoy())}"></label></div>
    <button type="button" class="boton" id="gBuscar">Buscar en Gmail</button><p class="nota">Solo lectura: la nube no borra ni cambia tus correos.</p><div id="gLista"></div>`;
  $('#gBuscar').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const r = await llamar('reclamaciones_gmail', { asunto: $('#gAsunto').value, remitente: $('#gDe').value, desde: $('#gDesde').value, hasta: $('#gHasta').value }, { tiempo: 120000 });
      $('#gLista').innerHTML = r.mensajes.length ? `<ul class="lista">${r.mensajes.map((m, i) => `<li><label style="display:flex;gap:8px;align-items:flex-start;font-weight:400"><input type="checkbox" data-gm="${i}" checked ${chk}><span><b>${esc(m.asunto || '(sin asunto)')}</b><br><span class="nota">${esc(m.de)} · ${esc(m.fecha)}${m.adjuntos.length ? ' · 📎 ' + esc(m.adjuntos.join(', ')) : ''}</span><br><span class="nota">${esc(m.texto.slice(0, 160))}…</span></span></label></li>`).join('')}</ul>
        <button type="button" class="boton" id="gLeer">✨ Leer los marcados con Arrego</button>` : '<p class="nota">No encontré correos con esos filtros.</p>';
      $('#gLeer')?.addEventListener('click', async (ev) => {
        const sel = r.mensajes.filter((_, i) => $(`[data-gm="${i}"]`).checked);
        if (!sel.length) return notificar('Marca al menos un correo', 'error');
        const bb = ev.currentTarget; bb.disabled = true;
        try {
          const x = await llamar('reclamaciones_extraer', { correos: sel.map((m) => ({ nombre: m.asunto, asunto: m.asunto, de: m.de, fecha: m.fecha, texto: m.texto, gmail_id: m.gmail_id })) }, { tiempo: 180000 });
          x.correos.forEach((c) => { const m = sel[c.correo]; pendientes.push({ titulo: `Gmail: ${m.asunto}`, origen: 'gmail', modelo: c.modelo, correo: { gmail_id: m.gmail_id, asunto: m.asunto, de: m.de, nombre: m.asunto }, filas: c.reclamaciones }); });
          pintarPendientes(); notificar(`${x.total} reclamación(es) para revisar`, 'bien');
        } catch (y) { notificar(y.message, 'error'); } finally { bb.disabled = false; }
      });
    } catch (x) { notificar(x.message, 'error'); } finally { b.disabled = false; }
  });
}

// ---------------------------------------------------------------- a mano
function cargaMano() {
  $('#cCarga').innerHTML = `<form id="cMano"><div class="fila">${CAMPOS.map(([k, t]) => k === 'tipo' ? `<label>${t}<select name="tipo">${TIPOS.map((x) => `<option>${x}</option>`).join('')}</select></label>` : `<label>${t}<input name="${k}" ${k === 'fecha' ? `type="date" value="${hoy()}"` : k === 'cantidad' ? 'inputmode="decimal"' : ''}></label>`).join('')}</div>
    <button class="boton">Agregar a la lista para guardar</button></form>`;
  $('#cMano').addEventListener('submit', (e) => {
    e.preventDefault();
    const r = Object.fromEntries(new FormData(e.target).entries());
    if (!r.tienda && !r.sap) return notificar('Escribe al menos la tienda o el SAP', 'error');
    let g = pendientes.find((x) => x.origen === 'manual');
    if (!g) { g = { titulo: 'Escritas a mano', origen: 'manual', correo: null, modelo: '', filas: [] }; pendientes.push(g); }
    g.filas.push(normalizarFila(r)); e.target.reset(); e.target.fecha.value = hoy(); pintarPendientes();
  });
}

// ---------------------------------------------------------------- revisar y guardar
function pintarPendientes() {
  const el = $('#cPendientes'); if (!el) return;
  el.innerHTML = pendientes.map((g, gi) => `<div class="tarjeta" style="margin-top:10px"><h3>${esc(g.titulo)}</h3>${g.modelo ? `<p class="nota">Leído por: ${esc(/^(Gemini|Groq)$/.test(g.modelo) ? 'Arrego con IA · ' + g.modelo : g.modelo)}. Revisa antes de guardar.</p>` : ''}${g.aviso ? `<div class="aviso">${esc(g.aviso)}</div>` : ''}
    ${g.filas.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr>${CAMPOS.map(([, t]) => `<th>${t}</th>`).join('')}<th></th></tr></thead><tbody>${g.filas.map((r, ri) => `<tr>${CAMPOS.map(([k]) => `<td>${k === 'tipo' ? `<select data-p="${gi}.${ri}.${k}" aria-label="Tipo">${TIPOS.map((x) => `<option ${x === r.tipo ? 'selected' : ''}>${x}</option>`).join('')}</select>` : `<input data-p="${gi}.${ri}.${k}" value="${esc(r[k] ?? '')}" aria-label="${k}" style="min-width:${k === 'observacion' || k === 'articulo' ? 160 : 90}px">`}</td>`).join('')}<td><button type="button" class="boton sec mini" data-quitar="${gi}.${ri}" aria-label="Quitar de la lista">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="nota">No se encontraron reclamaciones en este correo: agrégalas a mano.</p>'}
    <div class="rapidas"><button type="button" class="boton verde" data-guardar="${gi}" ${g.filas.length ? '' : 'disabled'}>Guardar ${g.filas.length} reclamación(es)</button><button type="button" class="boton sec" data-descartar="${gi}">Descartar (no se guardó nada)</button></div></div>`).join('');
  $$('[data-p]', el).forEach((i) => i.addEventListener('change', () => { const [g, r, k] = i.dataset.p.split('.'); pendientes[g].filas[r][k] = i.value; }));
  $$('[data-quitar]', el).forEach((b) => b.addEventListener('click', () => { const [g, r] = b.dataset.quitar.split('.').map(Number); pendientes[g].filas.splice(r, 1); pintarPendientes(); }));
  $$('[data-descartar]', el).forEach((b) => b.addEventListener('click', () => { pendientes.splice(Number(b.dataset.descartar), 1); pintarPendientes(); }));
  $$('[data-guardar]', el).forEach((b) => b.addEventListener('click', async () => {
    const g = pendientes[Number(b.dataset.guardar)]; b.disabled = true;
    try {
      const r = await llamar('reclamaciones_guardar', { origen: g.origen, reclamaciones: g.filas, correo: g.correo }, { tiempo: 120000 });
      notificar(`Guardadas ${r.guardadas}${r.repetidas ? ` · ${r.repetidas} ya estaban` : ''}${r.correo_url ? ' · correo en Drive › Correos' : ''}`, 'bien');
      pendientes.splice(pendientes.indexOf(g), 1); pintarPendientes(); listaGuardadas();
    } catch (x) { notificar(x.message, 'error'); b.disabled = false; }
  }));
}

async function listaGuardadas() {
  const el = $('#cLista'); if (!el) return;
  try {
    const l = (await llamar('reclamaciones_lista', { max: 300 })).reclamaciones;
    el.innerHTML = l.length ? `<p class="nota">${l.length} reclamación(es) activas (se muestran las últimas 60).</p><div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Tienda</th><th>Ruta</th><th>SAP</th><th>Tipo</th><th>Cant.</th><th>Origen</th><th></th></tr></thead><tbody>${l.slice(0, 60).map((r) => `<tr><td>${esc(r.fecha)}</td><td>${esc(r.tienda)}</td><td>${esc(r.ruta)}</td><td>${esc(r.sap)}</td><td>${esc(r.tipo)}</td><td>${esc(r.cantidad)}</td><td>${esc(r.origen)}${r.correo_url ? ` <button class="boton sec mini" data-abrir="${esc(r.correo_url)}">Correo</button>` : ''}</td><td><button class="boton sec mini" data-anular="${r.id}">Anular</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="nota">Aún no hay reclamaciones guardadas.</p>';
    $$('#cLista [data-abrir]').forEach((b) => b.addEventListener('click', () => abrirFuera(b.dataset.abrir)));
    $$('#cLista [data-anular]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('¿Anular esta reclamación? No se borra: queda marcada como «anulada» y sale del cruce.')) return;
      try { await llamar('reclamacion_estado', { id: b.dataset.anular, estado: 'anulada' }); notificar('Reclamación anulada', 'bien'); listaGuardadas(); } catch (x) { notificar(x.message, 'error'); }
    }));
  } catch (x) { el.innerHTML = `<p class="nota">${esc(x.sinSenal ? 'Sin internet.' : x.message)}</p>`; }
}

// ---------------------------------------------------------------- el cruce
const leerFiltros = () => { const f = { desde: $('#cDesde').value, hasta: $('#cHasta').value, ventana: Number($('#cVentana').value || 3), tienda: $('#cTienda').value.trim() }; guardar('cruceFiltros', f); return f; };
async function cruzar() {
  const f = leerFiltros(), el = $('#cResultado'), b = $('#cCruzar');
  b.disabled = true; el.innerHTML = '<p class="nota">Cruzando con los formatos auditados… (la primera vez lee los datos de cada formato)</p>';
  try { pintarCruce(await llamar('cruce', f, { tiempo: 240000 }), f); }
  catch (x) { el.innerHTML = `<div class="aviso error">${esc(x.sinSenal ? 'Sin señal: el cruce necesita internet.' : x.message)}</div>`; }
  finally { b.disabled = false; }
}
function tablaGrupo(titulo, l) {
  return l.length ? `<h3>${titulo}</h3><div class="tabla-scroll"><table class="tabla"><thead><tr><th>${titulo.replace('Por ', '')}</th><th>Total</th><th>Auditados</th><th>Con hallazgo</th><th>No detectados</th><th>No auditados</th><th>Efectividad</th></tr></thead><tbody>${l.map((x) => `<tr><td>${esc(x.clave)}</td><td>${x.total}</td><td>${x.auditados}</td><td>${x.detectados}</td><td>${x.no_detectados}</td><td>${x.no_auditados}</td><td>${x.efectividad === null ? '—' : x.efectividad + '%'}</td></tr>`).join('')}</tbody></table></div>` : '';
}
function pintarCruce(c, f) {
  const r = c.resumen, el = $('#cResultado');
  const sem = (v, meta) => (v === null ? 'gris' : v >= meta ? 'verde' : v >= meta - 5 ? 'amarillo' : 'rojo');
  const grafico = (c.html.match(/<svg[\s\S]*?<\/svg>/) || [''])[0];
  el.innerHTML = `<div class="cifras" style="margin-top:10px">
      <div class="cifra"><b>${r.total}</b><span>Reclamaciones (${esc(c.periodo.desde)} a ${esc(c.periodo.hasta)})</span></div>
      <div class="cifra"><b>${r.tasa_auditados ?? '—'}${r.tasa_auditados === null ? '' : '%'}</b><span><span class="semaforo ${sem(r.tasa_auditados, r.metas.auditados)}"></span> Reclamos auditados · meta ${r.metas.auditados}%</span></div>
      <div class="cifra"><b>${r.efectividad ?? '—'}${r.efectividad === null ? '' : '%'}</b><span><span class="semaforo ${sem(r.efectividad, r.metas.efectividad)}"></span> Efectividad de la auditoría · meta ${r.metas.efectividad}%</span></div>
      <div class="cifra"><b>${r.detectados}</b><span>Con hallazgo relacionado</span></div><div class="cifra"><b>${r.no_detectados}</b><span>Auditados y conformes (no detectados)</span></div><div class="cifra"><b>${r.no_auditados}</b><span>No auditados</span></div></div>
    ${grafico ? `<div class="tabla-scroll" style="margin-top:8px">${grafico}</div>` : ''}
    <div class="rapidas"><button class="boton" id="cAnalisis">✨ Análisis de Arrego y respuesta a la tienda</button><button class="boton sec" id="cExcel">Excel</button><button class="boton sec" id="cPdf">📄 PDF en Drive</button><button class="boton sec" id="cComoCorreo">✉️ Resumen como correo</button></div>
    <div id="cAnalisisTxt"></div><div id="cCorreoPanel"></div>
    ${tablaGrupo('Por auditor', c.por_auditor)}${tablaGrupo('Por ruta', c.por_ruta)}${tablaGrupo('Por tipo', c.por_tipo)}
    <h3>Detalle</h3>${c.filas.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Tienda</th><th>Ruta</th><th>SAP</th><th>Tipo</th><th>Resultado</th><th>Auditor</th><th>Coincide por</th><th>Formato</th></tr></thead><tbody>${c.filas.map((x) => `<tr><td>${esc(x.fecha)}</td><td>${esc(x.tienda)}</td><td>${esc(x.ruta)}</td><td>${esc(x.sap)}</td><td>${esc(x.tipo)}</td>
      <td><span class="chip ${CLASE[x.clase][0]}" title="${esc(x.clase_txt)}">${esc(CLASE[x.clase][1])}</span>${x.hallazgo ? `<br><span class="nota">${esc(x.hallazgo)}</span>` : ''}</td><td>${esc(x.auditor)}</td><td class="nota">${esc(x.coincide)}</td><td>${x.pdf_url ? `<button class="boton sec mini" data-pdf="${esc(x.pdf_url)}">PDF ${esc(x.formato)}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="nota">No hay reclamaciones en el periodo.</p>'}`;
  $$('#cResultado [data-pdf]').forEach((b) => b.addEventListener('click', () => abrirFuera(b.dataset.pdf)));
  let analisis = '';
  const resumenTexto = () => [`Asunto: Cruce de reclamaciones de tiendas con las auditorías (${c.periodo.desde} a ${c.periodo.hasta})`, '', 'Buen día,', '', 'Comparto el resultado del cruce de las reclamaciones de las tiendas con las auditorías de despacho:', '',
    `- Reclamaciones: ${r.total}`, `- Reclamos auditados: ${r.auditados} (${r.tasa_auditados ?? '—'}%; meta ${r.metas.auditados}%)`, `- Con hallazgo relacionado: ${r.detectados}`, `- Auditados y conformes (no detectados): ${r.no_detectados}`, `- No auditados: ${r.no_auditados}`, `- Efectividad de la auditoría: ${r.efectividad ?? '—'}% (meta ${r.metas.efectividad}%)`,
    ...(analisis ? ['', analisis.replace(/^#.*\n/, '')] : [])].join('\n');
  $('#cComoCorreo').addEventListener('click', () => montarPanelCorreo($('#cCorreoPanel'), correoDeTexto(resumenTexto()), { nombre: 'cruce de reclamaciones', abierto: true }));
  $('#cExcel').addEventListener('click', () => { const h = { ...c.hojas }; if (analisis) h['Análisis de Arrego'] = analisis.split('\n').map((x) => [x]); excelDeHojas(h, `cruce-reclamaciones-${hoy()}.xlsx`); notificar('Excel listo', 'bien'); });
  $('#cPdf').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { notificar('Haciendo el PDF en Drive…'); const x = await llamar('cruce_pdf', { ...f, analisis, imagenes: await svgAPng(c.html) }, { tiempo: 180000 }); notificar('PDF guardado en Drive › Cruce de reclamaciones', 'bien'); abrirFuera(x.pdf_url); }
    catch (x) { notificar(x.message, 'error'); } finally { b.disabled = false; }
  });
  $('#cAnalisis').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; $('#cAnalisisTxt').innerHTML = '<p class="nota">Arrego está analizando el cruce…</p>';
    try {
      const x = await llamar('cruce_analisis', f, { tiempo: 180000 });
      analisis = x.analisis;
      $('#cAnalisisTxt').innerHTML = `<h3>Análisis de Arrego <span class="nota">(${esc(/^(Gemini|Groq)$/.test(x.modelo) ? 'IA · ' + x.modelo : 'por reglas')})</span></h3><div class="msg agente" style="max-width:100%">${esc(x.analisis)}</div><h3>Respuesta a la tienda</h3><div id="cRespuesta"></div>`;
      montarPanelCorreo($('#cRespuesta'), x.respuesta, { nombre: 'respuesta a la tienda', abierto: true });
    } catch (x) { $('#cAnalisisTxt').innerHTML = `<div class="aviso error">${esc(x.message)}</div>`; } finally { b.disabled = false; }
  });
}
