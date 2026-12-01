// Correos de Arrego para todas las plataformas (funciones puras: las usan la app y la nube).
// Un «correo» es: { asunto, para: [correos], cc: [correos], roles: [texto], texto, html, firma, plataformas }.
// plataformas.outlook / gmail: formal, con saludo y firma · teams: corto para chat · whatsapp: corto con *negritas*.
// También: enlaces para abrir el correo en Outlook web, Gmail, el correo del celular y WhatsApp,
// el archivo .eml (lo abre Outlook de escritorio como borrador) y la lectura de correos guardados (.eml/.msg/.html).

export const PLATAFORMAS_CORREO = [['outlook', 'Outlook / Office'], ['gmail', 'Gmail'], ['teams', 'Teams / chat'], ['whatsapp', 'WhatsApp']];
export const FIRMA_POR_DEFECTO = 'Administración de auditorías de despacho\nCEDI: ______________________';
export const MAX_URL_CORREO = 1900; // más largo que esto, Outlook web y algunos celulares cortan el texto

const RE_CORREO = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const escCorreo = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const unicos = (l) => l.filter((x, i) => x && l.indexOf(x) === i);

// Texto con formato sencillo (# títulos, - viñetas, 1. listas, **negrita**, tablas con |) → HTML para correo
export function correoMdHtml(t, { fuente = 'Calibri, Arial, sans-serif' } = {}) {
  const lineas = String(t || '').replace(/\r/g, '').split('\n');
  const out = []; let lista = '', tabla = [];
  const negrita = (s) => escCorreo(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const cerrarLista = () => { if (lista) { out.push(`</${lista}>`); lista = ''; } };
  const cerrarTabla = () => {
    if (!tabla.length) return;
    const filas = tabla.filter((f) => !f.every((c) => /^:?-{2,}:?$/.test(c.trim())));
    out.push('<table style="border-collapse:collapse;margin:6px 0">' + filas.map((f, i) => '<tr>' + f.map((c) => `<${i ? 'td' : 'th'} style="border:1px solid #c9d3df;padding:4px 8px;${i ? '' : 'background:#eef2f7;'}text-align:left">${negrita(c.trim())}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>');
    tabla = [];
  };
  for (const crudo of lineas) {
    const l = crudo.replace(/\s+$/, '');
    if (/\|/.test(l) && l.split('|').filter((x) => x.trim()).length >= 2) { cerrarLista(); tabla.push(l.replace(/^\s*\||\|\s*$/g, '').split('|')); continue; }
    cerrarTabla();
    let m;
    if (!l.trim()) { cerrarLista(); continue; }
    if ((m = l.match(/^\s*#{1,4}\s+(.*)$/))) { cerrarLista(); out.push(`<p style="margin:12px 0 4px;font-weight:bold;color:#16324f">${negrita(m[1])}</p>`); continue; }
    if ((m = l.match(/^\s*(?:[-•*])\s+(.*)$/))) { if (lista !== 'ul') { cerrarLista(); out.push('<ul style="margin:4px 0 4px 18px;padding:0">'); lista = 'ul'; } out.push(`<li>${negrita(m[1])}</li>`); continue; }
    if ((m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { if (lista !== 'ol') { cerrarLista(); out.push('<ol style="margin:4px 0 4px 18px;padding:0">'); lista = 'ol'; } out.push(`<li>${negrita(m[1])}</li>`); continue; }
    cerrarLista();
    out.push(`<p style="margin:0 0 8px">${negrita(l.trim())}</p>`);
  }
  cerrarLista(); cerrarTabla();
  return `<div style="font-family:${fuente};font-size:11pt;color:#1a1a1a;line-height:1.4">${out.join('')}</div>`;
}

// Quita el formato de texto (para Teams/WhatsApp y el texto plano del correo)
export function correoTextoPlano(t) { return String(t || '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/^\s*#{1,4}\s+/gm, '').trim(); }

function separarDestinos(t, correos, roles) {
  const s = String(t || '');
  (s.match(RE_CORREO) || []).forEach((c) => correos.push(c.toLowerCase()));
  s.replace(RE_CORREO, '').split(/[,;/]| y /).map((x) => x.replace(/[()[\]<>"]/g, '').trim()).filter((x) => x.length > 2 && !/^(n\/?a|ninguno|no aplica)$/i.test(x)).forEach((x) => roles.push(x));
}

// Lo que escribió Arrego (o una persona) → correo listo para cada plataforma.
// op: { asunto, para: [], cc: [], firma, saludo }
export function correoArmar(texto, op = {}) {
  const lineas = String(texto || '').replace(/\r/g, '').split('\n');
  let asunto = String(op.asunto || '').trim();
  const para = [...(op.para || [])], cc = [...(op.cc || [])], roles = [], cuerpo = [];
  for (const l of lineas) {
    const s = l.replace(/\*\*/g, '').trim(); let m;
    if ((m = s.match(/^(?:#+\s*)?asunto\s*:\s*(.+)$/i))) { if (!asunto) asunto = m[1].trim(); continue; }
    if ((m = s.match(/^(?:#+\s*)?para\s*:\s*(.*)$/i))) { separarDestinos(m[1], para, roles); continue; }
    if ((m = s.match(/^(?:#+\s*)?(?:cc|con copia(?: a)?)\s*:\s*(.*)$/i))) { separarDestinos(m[1], cc, roles); continue; }
    if (/^#\s*correo\b/i.test(s) && !cuerpo.length) continue;
    cuerpo.push(l.replace(/\s+$/, ''));
  }
  while (cuerpo.length && !cuerpo[0].trim()) cuerpo.shift();
  while (cuerpo.length && !cuerpo[cuerpo.length - 1].trim()) cuerpo.pop();
  // Si el texto ya trae despedida no se repite: solo va la firma
  const firmaBase = String(op.firma || FIRMA_POR_DEFECTO).trim();
  const cola = cuerpo.slice(-4).join(' ');
  const yaDespide = /(saludos|cordialmente|atentamente|quedo atento|quedo atenta|gracias)/i.test(cola);
  const firma = (yaDespide ? '' : 'Cordialmente,\n\n') + firmaBase;
  let cuerpoTxt = cuerpo.join('\n');
  if (!/^\s*(buen(os)? d[ií]as?|buenas|hola|estimad|apreciad|se[ñn]or)/i.test(cuerpoTxt) && op.saludo !== false) cuerpoTxt = (op.saludo || 'Buen día,') + '\n\n' + cuerpoTxt;
  if (!asunto) asunto = (cuerpo.find((x) => x.trim() && !/^(buen|hola|estimad)/i.test(x.trim())) || 'Seguimiento de auditorías de despacho').replace(/[#*]/g, '').trim().slice(0, 90);
  const completo = cuerpoTxt + '\n\n' + firma;
  // Teams / chat: corto y directo (sin saludo largo ni firma)
  const sinSaludo = cuerpo.filter((x) => !/^\s*(buen(os)? d[ií]as?|buenas|hola|estimad|apreciad|cordialmente|saludos|quedo atent|atentamente)/i.test(x));
  const claves = sinSaludo.filter((x) => x.trim()).slice(0, 10);
  let teams = `**${asunto}**\n` + claves.join('\n');
  if (teams.length > 900) teams = teams.slice(0, 880).replace(/\s+\S*$/, '') + ' …';
  // WhatsApp: *negrita*, viñetas • y corto
  let wa = `*${asunto}*\n\n` + claves.map((x) => x.replace(/\*\*([^*]+)\*\*/g, '*$1*').replace(/^\s*#{1,4}\s+(.*)$/, '*$1*').replace(/^\s*[-*]\s+/, '• ')).join('\n');
  if (wa.length > 1200) wa = wa.slice(0, 1180).replace(/\s+\S*$/, '') + ' …';
  const textoPlano = correoTextoPlano(completo);
  return {
    asunto, para: unicos(para), cc: unicos(cc).filter((x) => !para.includes(x)), roles: unicos(roles), firma,
    texto: textoPlano, html: correoMdHtml(completo),
    plataformas: {
      outlook: { nombre: 'Outlook / Office', tono: 'formal', texto: textoPlano, html: correoMdHtml(completo) },
      gmail: { nombre: 'Gmail', tono: 'profesional', texto: textoPlano, html: correoMdHtml(completo, { fuente: 'Arial, sans-serif' }) },
      teams: { nombre: 'Teams / chat', tono: 'corto', texto: teams },
      whatsapp: { nombre: 'WhatsApp', tono: 'corto', texto: wa },
    },
  };
}

// Enlaces para abrir el correo ya escrito
export function correoEnlaces(c) {
  const to = (c.para || []).join(','), cc = (c.cc || []).join(','), cuerpo = c.texto || '', asunto = c.asunto || '';
  const q = (o) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const outlook = 'https://outlook.office.com/mail/deeplink/compose?' + q({ to, cc, subject: asunto, body: cuerpo });
  const gmail = 'https://mail.google.com/mail/?view=cm&fs=1&' + q({ to, cc, su: asunto, body: cuerpo });
  const mailto = 'mailto:' + (c.para || []).map(encodeURIComponent).join(',') + '?' + q({ cc, subject: asunto, body: cuerpo });
  const wa = (c.plataformas && c.plataformas.whatsapp && c.plataformas.whatsapp.texto) || cuerpo;
  return { outlook, gmail, mailto, whatsapp: 'https://wa.me/?text=' + encodeURIComponent(wa), largo: outlook.length > MAX_URL_CORREO || mailto.length > MAX_URL_CORREO };
}

// ---------------------------------------------------------------- archivo .eml (borrador para Outlook de escritorio)
const b64Utf8 = (s) => { const b = new TextEncoder().encode(String(s)); let bin = ''; for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]); return btoa(bin); };
const partir76 = (s) => s.replace(/(.{76})/g, '$1\r\n');
export function correoEml(c, { de = '' } = {}) {
  const lim = 'aud-' + Date.now().toString(36);
  const enc = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64Utf8(s)}?=`);
  const h = [];
  if (de) h.push('From: ' + de);
  if ((c.para || []).length) h.push('To: ' + c.para.join(', '));
  if ((c.cc || []).length) h.push('Cc: ' + c.cc.join(', '));
  h.push('Subject: ' + enc(c.asunto || ''), 'X-Unsent: 1', 'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${lim}"`, '');
  return h.join('\r\n') + '\r\n' +
    `--${lim}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${partir76(b64Utf8(c.texto || ''))}\r\n` +
    `--${lim}\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${partir76(b64Utf8('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' + (c.html || correoMdHtml(c.texto)) + '</body></html>'))}\r\n` +
    `--${lim}--\r\n`;
}

// ---------------------------------------------------------------- leer correos guardados (reclamaciones de tiendas)
const ENTIDADES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', deg: '°', ordm: 'º' };
export function htmlATexto(h) {
  return String(h || '').replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h\d|table)>/gi, '\n').replace(/<li[^>]*>/gi, '- ').replace(/<\/t[dh]>/gi, ' | ')
    .replace(/<[^>]+>/g, '').replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTIDADES[e] ?? m))
    .replace(/[ \t]+\|\s*$/gm, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
}
const decodificar = (bytes, charset) => { try { return new TextDecoder(String(charset || 'utf-8').toLowerCase().replace(/^(latin-?1|iso8859-1)$/, 'iso-8859-1')).decode(bytes); } catch { return new TextDecoder('utf-8').decode(bytes); } };
const deB64 = (s) => { const bin = atob(String(s).replace(/[^A-Za-z0-9+/=]/g, '')); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };
const deQP = (s) => { const t = String(s).replace(/=\r?\n/g, ''); const out = []; for (let i = 0; i < t.length; i++) { if (t[i] === '=' && /^[\da-f]{2}$/i.test(t.substr(i + 1, 2))) { out.push(parseInt(t.substr(i + 1, 2), 16)); i += 2; } else { const c = t.charCodeAt(i); if (c < 128) out.push(c); else new TextEncoder().encode(t[i]).forEach((x) => out.push(x)); } } return new Uint8Array(out); };
export function decodificarEncabezado(v) {
  return String(v || '').replace(/\?=\s+=\?/g, '?==?').replace(/=\?([\w-]+)\?([bq])\?([^?]*)\?=/gi, (m, cs, t, x) => decodificar(t.toLowerCase() === 'b' ? deB64(x) : deQP(x.replace(/_/g, ' ')), cs));
}
function encabezados(bloque) {
  const h = {};
  String(bloque).replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/).forEach((l) => { const i = l.indexOf(':'); if (i > 0) { const k = l.slice(0, i).trim().toLowerCase(); if (!(k in h)) h[k] = l.slice(i + 1).trim(); } });
  return h;
}
function parteMime(raw, out) {
  const i = raw.search(/\r?\n\r?\n/);
  const h = encabezados(i >= 0 ? raw.slice(0, i) : raw), cuerpo = i >= 0 ? raw.slice(i).replace(/^\r?\n\r?\n/, '') : '';
  const tipo = (h['content-type'] || 'text/plain').toLowerCase(), lim = (h['content-type'] || '').match(/boundary="?([^";]+)"?/i);
  const nombre = ((h['content-disposition'] || '') + ' ' + (h['content-type'] || '')).match(/(?:file)?name\*?="?([^";]+)"?/i);
  if (/^multipart\//.test(tipo) && lim) {
    cuerpo.split('--' + lim[1]).slice(1).forEach((p) => { if (!/^--/.test(p)) parteMime(p.replace(/^\r?\n/, ''), out); });
    return h;
  }
  const esAdjunto = /attachment/i.test(h['content-disposition'] || '') || (nombre && !/^text\/(plain|html)/.test(tipo));
  if (esAdjunto) { out.adjuntos.push(decodificarEncabezado(nombre ? nombre[1] : 'adjunto')); return h; }
  const te = (h['content-transfer-encoding'] || '').toLowerCase(), cs = ((h['content-type'] || '').match(/charset="?([\w-]+)"?/i) || [])[1];
  const bytes = te === 'base64' ? deB64(cuerpo) : te === 'quoted-printable' ? deQP(cuerpo) : new TextEncoder().encode(cuerpo);
  const txt = decodificar(bytes, cs || 'utf-8');
  if (/^text\/plain/.test(tipo) && !out.plano) out.plano = txt;
  else if (/^text\/html/.test(tipo) && !out.html) out.html = txt;
  return h;
}
// .eml (texto MIME) → { asunto, de, para, fecha, texto, adjuntos }
export function leerEml(raw) {
  const out = { plano: '', html: '', adjuntos: [] };
  const h = parteMime(String(raw || ''), out);
  const f = h.date ? new Date(h.date) : null;
  return { asunto: decodificarEncabezado(h.subject || ''), de: decodificarEncabezado(h.from || ''), para: decodificarEncabezado(h.to || ''),
    fecha: f && !isNaN(f) ? new Date(f.getTime() - 5 * 3600e3).toISOString().slice(0, 10) : '', texto: (out.plano || htmlATexto(out.html)).trim(), adjuntos: out.adjuntos };
}
// .msg de Outlook (archivo binario): se saca el texto legible (UTF-16 y ASCII) sin librerías
export function textoDeMsg(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const trozos = [];
  const legible = (c) => c === 9 || c === 10 || c === 13 || (c >= 32 && c !== 127 && c < 0xfffe && !(c >= 0xd800 && c <= 0xdfff));
  let s = '';
  for (let i = 0; i + 1 < b.length; i += 2) { const c = b[i] | (b[i + 1] << 8); if (legible(c)) s += String.fromCharCode(c); else { if (s.trim().length >= 6) trozos.push(s); s = ''; } }
  if (s.trim().length >= 6) trozos.push(s);
  s = '';
  for (let i = 0; i < b.length; i++) { const c = b[i]; if (c >= 32 && c < 127 || c === 10 || c === 13 || c === 9) s += String.fromCharCode(c); else { if (s.trim().length >= 12) trozos.push(s); s = ''; } }
  if (s.trim().length >= 12) trozos.push(s);
  const vistos = new Set();
  const limpios = trozos.map((x) => x.replace(/\r/g, '').trim()).filter((x) => /[a-záéíóúñ]{3,}/i.test(x) && !/^(__substg|__properties|__nameid|__recip|__attach|Root Entry)/i.test(x) && !/^[A-Z0-9_]{6,}$/.test(x))
    .filter((x) => { const k = x.slice(0, 200); if (vistos.has(k)) return false; vistos.add(k); return true; });
  const asunto = (limpios.join('\n').match(/^Subject:\s*(.+)$/im) || [])[1] || '';
  return { asunto, texto: limpios.join('\n').slice(0, 30000) };
}
