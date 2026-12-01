// Pestaña «Reuniones» (administrador): reuniones de seguimiento con objetivos, metas, mejoras y agenda.
// Crea el evento en Google Calendar y el acta en Google Docs; después registra asistencia, acuerdos y
// compromisos, que se pueden volver tareas (tarea_crear) con confirmación. La convocatoria y el acta salen como correo.
import { $, $$, esc, hoy, llamar, notificar, abrirFuera } from './base.js';
import { formatosDisponibles } from './formatos.js';
import { montarPanelCorreo } from './correo-ui.js';

const contenido = () => $('#contenido');
const lineas = (t) => String(t || '').split('\n').map((x) => x.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').trim()).filter(Boolean);
const chk = 'style="width:auto;min-height:0"';
let auditores = [];

export async function vistaReuniones() {
  contenido().innerHTML = '<section class="tarjeta"><p class="nota">Cargando reuniones…</p></section>';
  let lista = [], dia = hoy();
  try { const [r, a] = await Promise.all([llamar('reuniones_lista'), llamar('auditores')]); lista = r.reuniones; dia = r.hoy || dia; auditores = a.auditores.filter((x) => x.activo !== false); }
  catch (x) { contenido().innerHTML = `<section class="tarjeta"><div class="aviso error">${esc(x.sinSenal ? 'Sin señal: las reuniones necesitan internet.' : x.message)}</div></section>`; return; }
  const proximas = lista.filter((r) => r.estado === 'programada' && r.fecha >= dia).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const pasadas = lista.filter((r) => !proximas.includes(r));
  const item = (r) => `<li><b>${esc(r.titulo)}</b> <span class="chip ${r.estado === 'realizada' ? 'verde' : r.estado === 'cancelada' ? 'gris' : r.fecha < dia ? 'amarillo' : ''}">${esc(r.estado === 'programada' && r.fecha < dia ? 'por registrar' : r.estado)}</span><br>
    <span class="nota">${esc(r.fecha)} · ${esc(r.hora)} · ${esc(r.duracion)} min${r.lugar ? ' · ' + esc(r.lugar) : ''} · ${r.participantes.length} participante(s)${r.compromisos.length ? ` · ${r.compromisos.length} compromiso(s)` : ''}</span>
    <div class="rapidas">${r.estado !== 'cancelada' ? `<button class="boton sec mini" data-editar="${r.id}">Editar</button><button class="boton mini" data-resultado="${r.id}">Registrar resultado</button>` : ''}
      ${r.acta_url ? `<button class="boton sec mini" data-abrir="${esc(r.acta_url)}">📝 Acta (Docs)</button>` : ''}<button class="boton sec mini" data-correo="${r.id}">✉️ ${r.estado === 'realizada' ? 'Acta' : 'Convocatoria'} como correo</button>
      ${r.estado === 'programada' ? `<button class="boton peligro mini" data-cancelar="${r.id}">Cancelar</button>` : ''}</div><div id="rc-${r.id}"></div></li>`;
  contenido().innerHTML = `<section class="tarjeta"><h2>Reuniones de seguimiento</h2><p class="nota">Programa la reunión con objetivos, metas y mejoras; queda en Google Calendar («Auditorías de despacho») y el acta en Google Docs.</p>
    <button class="boton" id="rNueva">+ Nueva reunión</button><div id="rForm"></div></section>
    <section class="tarjeta"><h2>Próximas (${proximas.length})</h2><ul class="lista">${proximas.map(item).join('') || '<li class="nota">No hay reuniones programadas.</li>'}</ul></section>
    <section class="tarjeta"><h2>Pasadas (${pasadas.length})</h2><ul class="lista">${pasadas.map(item).join('') || '<li class="nota">Aún no hay reuniones pasadas.</li>'}</ul></section>`;
  const porId = (id) => lista.find((r) => r.id === id);
  $('#rNueva').addEventListener('click', () => formReunion({}));
  $$('[data-editar]').forEach((b) => b.addEventListener('click', () => formReunion(porId(b.dataset.editar))));
  $$('[data-resultado]').forEach((b) => b.addEventListener('click', () => formResultado(porId(b.dataset.resultado))));
  $$('[data-abrir]').forEach((b) => b.addEventListener('click', () => abrirFuera(b.dataset.abrir)));
  $$('[data-correo]').forEach((b) => b.addEventListener('click', () => { const r = porId(b.dataset.correo); montarPanelCorreo($('#rc-' + r.id), r.correo, { nombre: r.titulo, abierto: true }); }));
  $$('[data-cancelar]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Cancelar esta reunión? No se borra nada: queda como «cancelada» y el evento del calendario con ✖.')) return;
    try { await llamar('reunion_cancelar', { id: b.dataset.cancelar }); notificar('Reunión cancelada', 'bien'); vistaReuniones(); } catch (x) { notificar(x.message, 'error'); }
  }));
}

function filaMeta(m = {}) {
  return `<div class="item fila" data-meta><label>Meta<input data-m="meta" value="${esc(m.meta || '')}"></label><label>Indicador<input data-m="indicador" value="${esc(m.indicador || '')}"></label>
    <label>Valor objetivo<input data-m="valor" value="${esc(m.valor || '')}"></label><input type="hidden" data-m="actual" value="${esc(m.actual || '')}"><button type="button" class="boton sec mini" data-quitar-meta aria-label="Quitar meta">✕</button></div>`;
}

function formReunion(r) {
  const yaAud = new Set((r.participantes || []).map((p) => p.auditor_id).filter(Boolean));
  const otros = (r.participantes || []).filter((p) => !p.auditor_id).map((p) => p.correo).filter(Boolean).join(', ');
  $('#rForm').innerHTML = `<form id="fReunion" class="tarjeta"><h3>${r.id ? 'Editar reunión' : 'Nueva reunión'}</h3>
    <label>Título *<input name="titulo" value="${esc(r.titulo || 'Seguimiento de auditorías de despacho')}" required></label>
    <div class="fila"><label>Fecha *<input type="date" name="fecha" value="${esc(r.fecha || hoy())}" required></label><label>Hora *<input type="time" name="hora" value="${esc(r.hora || '07:30')}" required></label>
      <label>Duración (min)<input type="number" name="duracion" min="15" max="480" step="15" value="${esc(r.duracion || 60)}" inputmode="numeric"></label><label>Lugar o enlace<input name="lugar" value="${esc(r.lugar || '')}" placeholder="Sala de muelles / Meet / Teams"></label></div>
    <h3>Participantes</h3><div class="fila">${auditores.map((a) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="aud" value="${a.id}" ${yaAud.has(a.id) ? 'checked' : ''} ${chk}> ${esc(a.nombre)} <span class="nota">${a.correo ? esc(a.correo) : '(sin correo)'}</span></label>`).join('') || '<p class="nota">No hay auditores activos.</p>'}</div>
    <label>Otros correos (separados por coma)<input name="otros" value="${esc(otros)}" inputmode="email" placeholder="jefe@empresa.com, supervisor@empresa.com"></label>
    <div class="rapidas"><button type="button" class="boton verde" id="rProponer">✨ Proponer con Arrego</button><span class="nota" id="rModelo"></span></div>
    <label>Objetivos (uno por línea)<textarea name="objetivos" rows="4">${esc((r.objetivos || []).join('\n'))}</textarea></label>
    <h3>Metas</h3><div id="rMetas">${(r.metas && r.metas.length ? r.metas : [{}]).map(filaMeta).join('')}</div><button type="button" class="boton sec mini" id="rMasMeta">+ Meta</button>
    <label>Mejoras propuestas en pro de la operación (una por línea)<textarea name="mejoras" rows="4">${esc((r.mejoras || []).join('\n'))}</textarea></label>
    <label>Agenda (un punto por línea)<textarea name="agenda" rows="5">${esc((r.agenda || []).join('\n'))}</textarea></label>
    <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" name="invitar" ${r.invitar ? 'checked' : ''} ${chk}> ✉️ Invitar por Google Calendar a los participantes con correo</label>
    <div class="rapidas"><button class="boton">Guardar y crear en Calendar</button><button type="button" class="boton sec" id="rCerrarForm">Cerrar</button></div><div id="rAvisos"></div></form>`;
  const conectarMetas = () => $$('[data-quitar-meta]').forEach((b) => { b.onclick = () => b.closest('[data-meta]').remove(); });
  conectarMetas();
  $('#rMasMeta').addEventListener('click', () => { $('#rMetas').insertAdjacentHTML('beforeend', filaMeta()); conectarMetas(); });
  $('#rCerrarForm').addEventListener('click', () => { $('#rForm').innerHTML = ''; });
  $('#rProponer').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true; $('#rModelo').textContent = 'Arrego está revisando los datos…';
    try {
      const p = await llamar('reunion_proponer', { tema: $('[name=titulo]').value }, { tiempo: 120000 });
      $('[name=objetivos]').value = p.objetivos.join('\n'); $('[name=mejoras]').value = p.mejoras.join('\n'); $('[name=agenda]').value = p.agenda.join('\n');
      $('#rMetas').innerHTML = (p.metas.length ? p.metas : [{}]).map(filaMeta).join(''); conectarMetas();
      $('#rModelo').textContent = `Propuesta de Arrego (${/^(Gemini|Groq)$/.test(p.modelo) ? 'IA · ' + p.modelo : 'por reglas'}). Revísala y ajústala.`;
    } catch (x) { $('#rModelo').textContent = ''; notificar(x.message, 'error'); } finally { b.disabled = false; }
  });
  $('#fReunion').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const metas = $$('[data-meta]').map((d) => Object.fromEntries($$('[data-m]', d).map((i) => [i.dataset.m, i.value.trim()]))).filter((m) => m.meta || m.indicador);
    const reunion = { id: r.id || undefined, titulo: fd.get('titulo'), fecha: fd.get('fecha'), hora: fd.get('hora'), duracion: Number(fd.get('duracion')) || 60, lugar: fd.get('lugar'), auditores: fd.getAll('aud'), otros: fd.get('otros'),
      objetivos: lineas(fd.get('objetivos')), metas, mejoras: lineas(fd.get('mejoras')), agenda: lineas(fd.get('agenda')), invitar: !!fd.get('invitar') };
    const b = e.submitter || $('#fReunion button.boton'); b.disabled = true;
    try {
      const x = await llamar('reunion_guardar', { reunion }, { tiempo: 120000 });
      notificar(`Reunión guardada${x.reunion.evento_id ? ' · 📅 en Google Calendar' : ''}${x.reunion.acta_url ? ' · 📝 acta en Docs' : ''}`, 'bien');
      if (x.avisos.length) alert('Ojo: ' + x.avisos.join(' · '));
      vistaReuniones();
    } catch (x) { notificar(x.message, 'error'); b.disabled = false; }
  });
  $('#fReunion').scrollIntoView({ behavior: 'smooth' });
}

function filaCompromiso(c = {}) {
  return `<div class="item" data-comp><label>Qué<input data-k="que" value="${esc(c.que || '')}"></label><div class="fila">
    <label>Responsable<select data-k="auditor_id"><option value="">Otro (escribe abajo)</option>${auditores.map((a) => `<option value="${a.id}" ${a.id === c.auditor_id ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}</select></label>
    <label>Otro responsable<input data-k="responsable" value="${esc(c.auditor_id ? '' : c.responsable || '')}" placeholder="Nombre o cargo"></label><label>Fecha<input type="date" data-k="fecha" value="${esc(c.fecha || '')}"></label></div>
    <input type="hidden" data-k="tarea_id" value="${esc(c.tarea_id || '')}">${c.tarea_id ? '<span class="chip verde">✔ ya es tarea</span>' : ''}<button type="button" class="boton sec mini" data-quitar-comp aria-label="Quitar compromiso">✕</button></div>`;
}

function formResultado(r) {
  const asis = r.asistencia.length ? r.asistencia : r.participantes.map((p) => ({ ...p, asistio: true }));
  $('#rForm').innerHTML = `<form id="fResultado" class="tarjeta"><h3>Resultado: ${esc(r.titulo)} (${esc(r.fecha)})</h3>
    <h3>Asistencia</h3><div class="fila">${asis.map((a, i) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-asis="${i}" ${a.asistio ? 'checked' : ''} ${chk}> ${esc(a.nombre)}</label>`).join('') || '<p class="nota">Sin participantes.</p>'}</div>
    <label>Acuerdos (uno por línea)<textarea name="acuerdos" rows="4">${esc(r.acuerdos.join('\n'))}</textarea></label>
    <h3>Compromisos</h3><div id="rComps">${(r.compromisos.length ? r.compromisos : [{}]).map(filaCompromiso).join('')}</div><button type="button" class="boton sec mini" id="rMasComp">+ Compromiso</button>
    <label>Notas<textarea name="notas" rows="3">${esc(r.notas || '')}</textarea></label>
    <div class="rapidas"><button class="boton">Guardar resultado (se agrega al acta)</button><button type="button" class="boton sec" id="rCerrarForm">Cerrar</button></div><div id="rTareas"></div></form>`;
  const conectar = () => $$('[data-quitar-comp]').forEach((b) => { b.onclick = () => b.closest('[data-comp]').remove(); });
  conectar();
  $('#rMasComp').addEventListener('click', () => { $('#rComps').insertAdjacentHTML('beforeend', filaCompromiso()); conectar(); });
  $('#rCerrarForm').addEventListener('click', () => { $('#rForm').innerHTML = ''; });
  const leerComps = () => $$('[data-comp]').map((d) => { const o = Object.fromEntries($$('[data-k]', d).map((i) => [i.dataset.k, i.value.trim()])); const a = auditores.find((x) => x.id === o.auditor_id); if (a) o.responsable = a.nombre; return o; }).filter((c) => c.que);
  $('#fResultado').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const datos = { id: r.id, asistencia: asis.map((a, i) => ({ ...a, asistio: !!$(`[data-asis="${i}"]`)?.checked })), acuerdos: lineas(fd.get('acuerdos')), compromisos: leerComps(), notas: fd.get('notas') };
    try {
      const x = await llamar('reunion_resultado', datos, { tiempo: 120000 });
      notificar('Resultado guardado y agregado al acta', 'bien');
      ofrecerTareas(x.reunion);
    } catch (x) { notificar(x.message, 'error'); }
  });
  $('#fResultado').scrollIntoView({ behavior: 'smooth' });
}

// Compromisos con un auditor como responsable → tareas de la app (con confirmación)
function ofrecerTareas(r) {
  const pend = r.compromisos.map((c, i) => ({ ...c, i })).filter((c) => c.auditor_id && !c.tarea_id);
  const el = $('#rTareas');
  el.innerHTML = `<div class="aviso bien"><b>✔ Resultado guardado.</b> ${r.acta_url ? '<button type="button" class="boton sec mini" id="rVerActa">📝 Ver acta</button>' : ''}</div><div id="rCorreoActa"></div>
    ${pend.length ? `<h3>Convertir compromisos en tareas</h3><p class="nota">Cada compromiso con un auditor responsable puede quedar como tarea en la app (con plazo en Google Calendar).</p>
      ${pend.map((c) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-ct="${c.i}" checked ${chk}> ${esc(c.que)} · ${esc(c.responsable)}${c.fecha ? ' · ' + esc(c.fecha) : ''}</label>`).join('')}
      <p class="nota">Formatos que debe aplicar para cumplirlo:</p><div class="fila">${formatosDisponibles().map((f) => `<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-cf="${f.id}" ${f.id === 'f2' ? 'checked' : ''} ${chk}> ${esc(f.corto)}</label>`).join('')}</div>
      <button type="button" class="boton" id="rCrearTareas">✅ Crear tareas</button>` : '<p class="nota">No hay compromisos de auditores pendientes por volver tarea.</p>'}`;
  $('#rVerActa')?.addEventListener('click', () => abrirFuera(r.acta_url));
  montarPanelCorreo($('#rCorreoActa'), r.correo, { nombre: 'Acta ' + r.titulo });
  $('#rCrearTareas')?.addEventListener('click', async (e) => {
    const elegidos = pend.filter((c) => $(`[data-ct="${c.i}"]`).checked), formatos = $$('[data-cf]').filter((x) => x.checked).map((x) => x.dataset.cf);
    if (!elegidos.length) return notificar('Marca al menos un compromiso', 'error');
    if (!formatos.length) return notificar('Elige al menos un formato', 'error');
    if (!confirm(`¿Crear ${elegidos.length} tarea(s) a partir de los compromisos? Cada auditor las verá con su enlace.`)) return;
    const b = e.currentTarget; b.disabled = true;
    const comps = r.compromisos.map((c) => ({ ...c })); let n = 0; const fallas = [];
    for (const c of elegidos) {
      try { const x = await llamar('tarea_crear', { auditores: [c.auditor_id], formatos, titulo: c.que.slice(0, 100), vence: c.fecha, nota: `Compromiso de la reunión «${r.titulo}» del ${r.fecha}`, calendario: true }, { tiempo: 90000 }); comps[c.i].tarea_id = x.creadas[0].tarea.id; n++; }
      catch (x) { fallas.push(x.message); }
    }
    if (n) { try { await llamar('reunion_resultado', { id: r.id, asistencia: r.asistencia, acuerdos: r.acuerdos, compromisos: comps, notas: r.notas, acta: false }); } catch { /* las tareas ya quedaron */ } }
    notificar(n ? `Se crearon ${n} tarea(s). Compártelas desde la pestaña Tareas.${fallas.length ? ' Fallaron ' + fallas.length + ': ' + fallas[0] : ''}` : 'No se creó ninguna tarea: ' + (fallas[0] || ''), n ? 'bien' : 'error');
    b.textContent = `✔ ${n} tarea(s) creadas`;
  });
}
