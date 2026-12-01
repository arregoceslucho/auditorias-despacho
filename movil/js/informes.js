// Pestaña «Informes» (administrador): informes profesionales semanal, por auditor e histórico anual.
// Vista previa con gráficos, resumen ejecutivo editable (Arrego con IA o por reglas) y salidas:
// PDF en Drive, Google Docs, Google Sheets (gráficos nativos), Excel (SheetJS), Gmail y como correo.
import { $, $$, esc, hoy, leer, guardar, llamar, notificar, abrirFuera, guardarArchivo } from './base.js';
import { montarPanelCorreo, correoDeTexto } from './correo-ui.js';

const contenido = () => $('#contenido');
const TIPOS = [['semanal', 'Semanal'], ['auditor', 'Por auditor'], ['anual', 'Histórico anual']];

export function semanaActual(f = hoy()) {
  const d = new Date(f + 'T12:00:00Z'), dow = (d.getUTCDay() + 6) % 7;
  const jueves = new Date(d.getTime() + (3 - dow) * 864e5), anio = jueves.getUTCFullYear();
  const n = Math.floor((jueves - Date.UTC(anio, 0, 1, 12)) / (7 * 864e5)) + 1;
  return `${anio}-W${String(n).padStart(2, '0')}`;
}

// Gráficos SVG del informe → PNG (el conversor de PDF de Google no siempre dibuja SVG)
export async function svgAPng(html) {
  const svgs = String(html || '').match(/<svg[\s\S]*?<\/svg>/g) || [], out = [];
  for (const s of svgs.slice(0, 16)) {
    try {
      const w = Number((s.match(/width="(\d+)"/) || [])[1]) || 680, h = Number((s.match(/height="(\d+)"/) || [])[1]) || 250;
      const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
      const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      out.push(c.toDataURL('image/png'));
    } catch { out.push(''); }
  }
  return out;
}

export function excelDeHojas(hojas, nombre) {
  const libro = XLSX.utils.book_new();
  for (const [n, filas] of Object.entries(hojas)) {
    if (!filas.length) continue;
    const h = XLSX.utils.aoa_to_sheet(filas);
    h['!cols'] = (filas.reduce((a, f) => (f.length > a.length ? f : a), [])).map((_, i) => ({ wch: Math.min(60, Math.max(10, ...filas.slice(0, 200).map((x) => String(x[i] ?? '').length))) }));
    XLSX.utils.book_append_sheet(libro, h, n.slice(0, 31).replace(/[\\/?*[\]:]/g, ' '));
  }
  guardarArchivo(nombre, XLSX.write(libro, { bookType: 'xlsx', type: 'base64' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

export async function vistaInformes() {
  const f = leer('informeFiltros', { tipo: 'semanal', semana: semanaActual(), auditor_id: '', desde: '', hasta: '', anio: Number(hoy().slice(0, 4)), cedi: '', elaborado_por: '', ia: true });
  let auditores = leer('cacheAdmin', {}).auditores || [];
  contenido().innerHTML = `<section class="tarjeta"><h2>Informes</h2>
    <p class="nota">Informes profesionales con portada, resumen ejecutivo, indicadores con meta y semáforo, gráficos, Pareto, hallazgos críticos, reclamos, tareas, plan de acción y conclusiones.</p>
    <div class="rapidas" role="radiogroup" aria-label="Tipo de informe">${TIPOS.map(([k, t]) => `<button type="button" class="boton ${k === f.tipo ? '' : 'sec'}" data-tipo="${k}" role="radio" aria-checked="${k === f.tipo}">${t}</button>`).join('')}</div>
    <div id="iCampos"></div>
    <div class="fila"><label>CEDI<input id="iCedi" value="${esc(f.cedi)}" placeholder="______________________"></label><label>Elaborado por<input id="iPor" value="${esc(f.elaborado_por)}" placeholder="Nombre y cargo"></label></div>
    <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="iIa" ${f.ia ? 'checked' : ''} style="width:auto;min-height:0"> Resumen ejecutivo con Arrego (IA si hay llaves; si no, por reglas)</label>
    <button class="boton" id="iGenerar">Generar informe</button></section>
    <div id="iResultado"></div>
    <section class="tarjeta"><h2>Historial de informes</h2><div id="iHistorial"><p class="nota">Cargando…</p></div></section>`;
  const campos = () => {
    $('#iCampos').innerHTML = f.tipo === 'semanal' ? `<label>Semana<input type="week" id="iSemana" value="${esc(f.semana || semanaActual())}"></label>`
      : f.tipo === 'auditor' ? `<div class="fila"><label>Auditor<select id="iAud"><option value="">Elige el auditor…</option>${auditores.filter((a) => a.activo !== false || a.id === f.auditor_id).map((a) => `<option value="${esc(a.id)}" ${a.id === f.auditor_id ? 'selected' : ''}>${esc(a.nombre)} · SAP ${esc(a.sap)}</option>`).join('')}</select></label>
          <label>Desde<input type="date" id="iDesde" value="${esc(f.desde)}"></label><label>Hasta<input type="date" id="iHasta" value="${esc(f.hasta)}"></label></div><p class="nota">Sin fechas: los últimos 30 días.</p>`
        : `<label>Año<input type="number" id="iAnio" min="2020" max="2100" value="${esc(f.anio)}" inputmode="numeric"></label><p class="nota">Por mes, con tendencias y comparación con el año anterior.</p>`;
  };
  campos();
  llamar('auditores').then((r) => { auditores = r.auditores; if (f.tipo === 'auditor') campos(); }).catch(() => {});
  $$('[data-tipo]').forEach((b) => b.addEventListener('click', () => { leerF(); f.tipo = b.dataset.tipo; $$('[data-tipo]').forEach((x) => { x.classList.toggle('sec', x !== b); x.setAttribute('aria-checked', x === b); }); campos(); }));
  const leerF = () => {
    if ($('#iSemana')) f.semana = $('#iSemana').value;
    if ($('#iAud')) { f.auditor_id = $('#iAud').value; f.desde = $('#iDesde').value; f.hasta = $('#iHasta').value; }
    if ($('#iAnio')) f.anio = Number($('#iAnio').value) || f.anio;
    f.cedi = $('#iCedi').value.trim(); f.elaborado_por = $('#iPor').value.trim(); f.ia = $('#iIa').checked;
    guardar('informeFiltros', f);
    const p = { tipo: f.tipo, cedi: f.cedi, elaborado_por: f.elaborado_por };
    if (f.tipo === 'semanal') p.semana = f.semana;
    if (f.tipo === 'auditor') Object.assign(p, { auditor_id: f.auditor_id, desde: f.desde, hasta: f.hasta });
    if (f.tipo === 'anual') p.anio = f.anio;
    return p;
  };
  $('#iGenerar').addEventListener('click', async () => {
    const p = leerF();
    if (p.tipo === 'auditor' && !p.auditor_id) return notificar('Elige el auditor', 'error');
    const b = $('#iGenerar'); b.disabled = true;
    $('#iResultado').innerHTML = '<section class="tarjeta"><p class="nota">Armando el informe… (con IA puede tardar un minuto)</p></section>';
    try { const r = await llamar('informe_generar', { ...p, ia: f.ia }, { tiempo: 180000 }); pintarInforme(r, p); historial(); }
    catch (x) { $('#iResultado').innerHTML = `<section class="tarjeta"><div class="aviso error">${esc(x.sinSenal ? 'Sin señal: los informes necesitan internet.' : x.message)}</div></section>`; }
    finally { b.disabled = false; }
  });
  historial();
}

function pintarInforme(r, p) {
  const inf = r.informe; let ultimoPdf = { id: '', url: '' };
  const cifras = inf.indicadores.filter((x) => x.valor !== null).map((x) => `<div class="cifra"><b>${esc(String(Math.round(x.valor * 10) / 10).replace('.', ','))}${esc(x.unidad)}</b><span><span class="semaforo ${x.semaforo}"></span> ${esc(x.nombre)}${x.meta !== null ? ` · meta ${esc(x.meta)}${esc(x.unidad)}` : ''}</span></div>`).join('');
  $('#iResultado').innerHTML = `<section class="tarjeta"><h2>${esc(inf.titulo)}</h2><p class="nota">${esc(inf.periodo.etiqueta)} · comparado con ${esc(inf.anterior.desde)} a ${esc(inf.anterior.hasta)}</p>
    <div class="cifras">${cifras || '<p class="nota">Sin datos en el periodo.</p>'}</div>
    <label>Resumen ejecutivo <span class="nota">(${esc(inf.resumen_modelo === 'Gemini' || inf.resumen_modelo === 'Groq' ? 'Arrego con IA · ' + inf.resumen_modelo : 'Arrego por reglas')} · puedes corregirlo antes de exportar)</span><textarea id="iResumen" rows="7">${esc(inf.resumen_ejecutivo)}</textarea></label>
    <div class="rapidas"><button class="boton" id="iPdf">📄 PDF en Drive</button><button class="boton sec" id="iDocs">📝 Google Docs</button><button class="boton sec" id="iHoja">📊 Google Sheets</button><button class="boton sec" id="iExcel">Excel</button>
      <button class="boton sec" id="iCorreo">✉️ Enviar por Gmail</button><button class="boton sec" id="iImprimir">🖨 Imprimir</button></div>
    <div id="iSalidas"></div><div id="iPanelCorreo"></div>
    <iframe class="vista" id="iVista" title="Vista previa del informe" sandbox="allow-modals allow-same-origin"></iframe></section>`;
  $('#iVista').srcdoc = r.html;
  const params = () => ({ ...p, informe_id: inf.id, resumen: $('#iResumen').value, resumen_modelo: $('#iResumen').value.trim() === String(inf.resumen_ejecutivo).trim() ? inf.resumen_modelo : 'editado' });
  const salida = (t, url) => { $('#iSalidas').insertAdjacentHTML('beforeend', `<div class="aviso bien">${esc(t)} <button class="boton sec mini" data-abrir="${esc(url)}">Abrir</button></div>`); $$('#iSalidas [data-abrir]').forEach((b) => { b.onclick = () => abrirFuera(b.dataset.abrir); }); };
  const conBoton = (id, fn) => $(id).addEventListener('click', async (e) => { const b = e.currentTarget; b.disabled = true; try { await fn(); } catch (x) { notificar(x.message, 'error'); } finally { b.disabled = false; } });
  const correoPanel = () => {
    const ind = inf.indicadores.filter((x) => x.valor !== null).map((x) => `- ${x.nombre}: ${String(Math.round(x.valor * 10) / 10).replace('.', ',')}${x.unidad}${x.meta !== null ? ` (meta ${x.meta}${x.unidad})` : ''}`);
    const txt = [`Asunto: ${inf.titulo}`, '', 'Buen día,', '', `Comparto el ${inf.titulo.charAt(0).toLowerCase() + inf.titulo.slice(1)} (${inf.periodo.etiqueta}).`, '', '**Resumen ejecutivo**', $('#iResumen').value, '', '**Indicadores**', ...ind, '',
      ...(inf.conclusiones.length ? ['**Conclusiones**', ...inf.conclusiones.slice(0, 5).map((x, i) => `${i + 1}. ${x}`), ''] : []), ultimoPdf.url ? `Informe completo en PDF: ${ultimoPdf.url}` : 'Va adjunto el informe completo en PDF.'].join('\n');
    montarPanelCorreo($('#iPanelCorreo'), correoDeTexto(txt, { firma: inf.elaborado_por || undefined }), { adjunto_id: ultimoPdf.id, nombre: inf.titulo, abierto: true });
  };
  conBoton('#iPdf', async () => {
    notificar('Haciendo el PDF en Drive…');
    const imagenes = await svgAPng(r.html);
    const x = await llamar('informe_pdf', { ...params(), imagenes }, { tiempo: 180000 });
    ultimoPdf = { id: x.pdf_id, url: x.pdf_url }; salida('PDF guardado en Drive › Informes.', x.pdf_url); correoPanel();
  });
  conBoton('#iDocs', async () => { notificar('Creando el documento en Google Docs…'); const x = await llamar('informe_docs', params(), { tiempo: 180000 }); salida('Documento en Google Docs (Drive › Informes).', x.url); });
  conBoton('#iHoja', async () => { notificar('Creando el libro con gráficos en Google Sheets…'); const x = await llamar('informe_hoja', params(), { tiempo: 180000 }); salida(`Google Sheets con ${x.graficos} gráfico(s) nativos.`, x.url); });
  conBoton('#iExcel', async () => { const h = { ...r.hojas }; h.Portada = h.Portada.map((f) => (f[0] === inf.resumen_ejecutivo ? [$('#iResumen').value] : f)); excelDeHojas(h, `informe-${inf.tipo}-${hoy()}.xlsx`); notificar('Excel listo', 'bien'); });
  conBoton('#iCorreo', async () => {
    const para = prompt('¿A qué correo lo envío? (separa varios con coma)', leer('correoInforme', '') || '');
    if (!para) return;
    notificar('Enviando el informe por Gmail…');
    const x = await llamar('informe_correo', { ...params(), para, imagenes: await svgAPng(r.html) }, { tiempo: 180000 });
    guardar('correoInforme', para); ultimoPdf = { id: '', url: x.pdf_url }; notificar('Informe enviado a ' + x.para, 'bien'); historial();
  });
  conBoton('#iImprimir', async () => { try { $('#iVista').contentWindow.print(); } catch { notificar('Usa el PDF en Drive para imprimir', 'error'); } });
  correoPanel();
}

async function historial() {
  const el = $('#iHistorial'); if (!el) return;
  try {
    const l = (await llamar('informes_historial', { max: 40 })).informes;
    el.innerHTML = l.length ? `<ul class="lista">${l.map((x) => `<li><b>${esc(x.titulo)}</b><br><span class="nota">${esc(String(x.creado).slice(0, 16).replace('T', ' '))} · ${esc(x.desde)} a ${esc(x.hasta)}${x.enviado_a ? ' · enviado a ' + esc(x.enviado_a) : ''}</span>
      <div class="rapidas">${[['pdf_url', 'PDF'], ['doc_url', 'Docs'], ['hoja_url', 'Sheets']].filter(([k]) => x[k]).map(([k, t]) => `<button class="boton sec mini" data-h="${esc(x[k])}">${t}</button>`).join('') || '<span class="nota">Solo vista previa</span>'}</div></li>`).join('')}</ul>` : '<p class="nota">Aún no hay informes.</p>';
    $$('#iHistorial [data-h]').forEach((b) => b.addEventListener('click', () => abrirFuera(b.dataset.h)));
  } catch (x) { el.innerHTML = `<p class="nota">${esc(x.sinSenal ? 'Sin internet.' : x.message)}</p>`; }
}
