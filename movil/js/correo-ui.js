// Panel de correo de Arrego: el mismo correo listo para Outlook/Office, Gmail, el correo del celular, .eml,
// Teams y WhatsApp, y «Enviar ahora por Gmail» desde la nube (solo administrador, con confirmación).
// Lo usan las respuestas de tipo correo en «Arrego», los informes, las actas de reunión y el cruce de reclamaciones.
import { esc, copiar, notificar, abrirFuera, guardarArchivo, llamar, sesion, hoy } from './base.js';
import { correoArmar, correoEnlaces, correoEml, correoMdHtml, PLATAFORMAS_CORREO } from './correo.js';

const lista = (t) => String(t || '').split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
const b64 = (s) => { const b = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(bin); };

// Correo a partir de un texto cualquiera (informes, actas, cruce)
export const correoDeTexto = (texto, op = {}) => correoArmar(texto, op);

export function montarPanelCorreo(el, correo, { adjunto_id = '', nombre = 'correo', admin = sesion.rol === 'admin', abierto = false } = {}) {
  if (!el || !correo) return;
  const c = JSON.parse(JSON.stringify(correo));
  c.plataformas = c.plataformas || correoArmar(c.texto || '', { asunto: c.asunto, para: c.para, cc: c.cc }).plataformas;
  let plat = 'outlook';
  const textoDe = (p) => (c.plataformas[p] || {}).texto || c.texto || '';
  const pintar = () => {
    el.innerHTML = `<details class="panel-correo" ${abierto ? 'open' : ''} style="margin-top:8px;border:1px solid var(--borde);border-radius:10px;padding:8px;background:#fbfcfe;white-space:normal">
      <summary style="font-weight:700;color:var(--azul);cursor:pointer">✉️ Enviar este correo (Outlook, Gmail, Teams, WhatsApp)</summary>
      <div class="rapidas" role="tablist">${PLATAFORMAS_CORREO.map(([k, t]) => `<button type="button" class="boton mini ${k === plat ? '' : 'sec'}" data-plat="${k}" role="tab" aria-selected="${k === plat}">${t}</button>`).join('')}</div>
      <p class="nota">Tono: ${esc((c.plataformas[plat] || {}).tono || '')}${plat === 'teams' || plat === 'whatsapp' ? ' (versión corta para chat)' : ' (con saludo y firma)'}${(c.roles || []).length ? ` · Destinatarios sugeridos: ${esc(c.roles.join(', '))}` : ''}</p>
      <div class="fila"><label>Para<input data-c="para" value="${esc((c.para || []).join(', '))}" inputmode="email" placeholder="correo@ejemplo.com"></label><label>CC<input data-c="cc" value="${esc((c.cc || []).join(', '))}" inputmode="email"></label></div>
      <label>Asunto<input data-c="asunto" value="${esc(c.asunto || '')}"></label>
      <label>Mensaje (${esc(PLATAFORMAS_CORREO.find((x) => x[0] === plat)[1])})<textarea data-c="cuerpo" rows="9">${esc(textoDe(plat))}</textarea></label>
      <div class="rapidas">
        <button type="button" class="boton sec mini" data-acc="outlook">Abrir en Outlook</button>
        <button type="button" class="boton sec mini" data-acc="gmail">Abrir en Gmail</button>
        <button type="button" class="boton sec mini" data-acc="mailto">Correo del celular</button>
        <button type="button" class="boton sec mini" data-acc="eml">Descargar .eml</button>
        <button type="button" class="boton sec mini" data-acc="teams">Copiar para Teams</button>
        <button type="button" class="boton wa mini" data-acc="whatsapp">Enviar por WhatsApp</button>
        ${admin ? '<button type="button" class="boton verde mini" data-acc="enviar">Enviar ahora por Gmail</button>' : ''}
      </div><div class="nota" data-c="aviso"></div></details>`;
    el.querySelectorAll('[data-plat]').forEach((b) => b.addEventListener('click', () => { leer(); plat = b.dataset.plat; pintar(); el.querySelector('details').open = true; }));
    el.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => accion(b.dataset.acc, b)));
  };
  const leer = () => {
    const v = (k) => el.querySelector(`[data-c="${k}"]`)?.value ?? '';
    c.para = lista(v('para')); c.cc = lista(v('cc')); c.asunto = v('asunto').trim();
    const t = v('cuerpo');
    if (c.plataformas[plat]) c.plataformas[plat].texto = t;
    if (plat === 'outlook' || plat === 'gmail') { c.texto = t; c.html = correoMdHtml(t); }
  };
  const correoActual = () => { leer(); const p = plat === 'gmail' ? 'gmail' : 'outlook'; const t = textoDe(p); return { ...c, texto: t, html: correoMdHtml(t) }; };
  const aviso = (t) => { const a = el.querySelector('[data-c="aviso"]'); if (a) a.textContent = t; };
  const accion = async (k, boton) => {
    const m = correoActual(), en = correoEnlaces(m);
    if (k === 'outlook' || k === 'gmail' || k === 'mailto') {
      if (en.largo) { await copiar(m.texto); aviso('El texto es muy largo para abrirlo con un enlace: lo copié para que lo pegues si sale cortado. Para Outlook de escritorio usa «Descargar .eml».'); notificar('Texto largo: quedó copiado por si sale cortado', ''); }
      abrirFuera(en[k]);
      return;
    }
    if (k === 'eml') { const base = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w -]+/g, ' ').trim().replace(/\s+/g, '-').slice(0, 60) || 'correo'; guardarArchivo(`${base}-${hoy()}.eml`, b64(correoEml(m)), 'message/rfc822'); notificar('Archivo .eml listo: ábrelo con Outlook y queda como borrador', 'bien'); return; }
    if (k === 'teams') {
      const t = textoDe('teams');
      try { if (window.ClipboardItem && navigator.clipboard?.write) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([t.replace(/\*\*/g, '')], { type: 'text/plain' }), 'text/html': new Blob([correoMdHtml(t)], { type: 'text/html' }) })]); else await copiar(t); }
      catch { await copiar(t); }
      notificar('Copiado: pégalo en el chat de Teams', 'bien'); return;
    }
    if (k === 'whatsapp') { abrirFuera('https://wa.me/?text=' + encodeURIComponent(textoDe('whatsapp'))); return; }
    if (k === 'enviar') {
      if (!m.para.length) return notificar('Escribe a quién va el correo (Para)', 'error');
      if (!confirm(`¿Enviar ahora por Gmail a ${m.para.join(', ')}${m.cc.length ? ` (CC ${m.cc.join(', ')})` : ''}?\n\nAsunto: ${m.asunto}`)) return;
      boton.disabled = true;
      try { const r = await llamar('correo_enviar', { para: m.para, cc: m.cc, asunto: m.asunto, texto: m.texto, adjunto_id }, { tiempo: 90000 }); aviso('✔ Enviado a ' + r.para); notificar('Correo enviado por Gmail a ' + r.para, 'bien'); }
      catch (x) { notificar(x.message, 'error'); } finally { boton.disabled = false; }
    }
  };
  pintar();
  return { correo: () => correoActual(), poner: (adj) => { adjunto_id = adj; } };
}
