// Google de mentira que falta en simular.js para Informes, Reuniones, Cruce y Correos:
// Docs con tablas (y abrir un documento), eventos con hora en Calendar, libros nuevos de Sheets,
// la API de Gmail de solo lectura y respuestas de la IA en JSON (extraer reclamaciones y proponer reuniones).
// Lo usan google/pruebas/simular-informes.js y google/pruebas/servidor.js.  Nada de esto borra.
module.exports = function googleExtra(ctx, raiz, llamadasIA) {
  const hoy = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
  // Encadenable: cualquier método devuelve el mismo objeto (estilos de Docs, opciones de gráficos…)
  const cadena = (base = {}) => { const p = new Proxy(base, { get: (o, k) => (k in o ? o[k] : () => p) }); return p; };
  const x = { documentos: {}, eventos: {}, calendarios: {}, librosNuevos: [], correos: [], pedidosGmail: [], iaJson: true };
  ctx.DocumentApp = {
    ParagraphHeading: { TITLE: 'T', HEADING1: 'H1', HEADING2: 'H2', HEADING3: 'H3' }, GlyphType: { BULLET: 'b', NUMBER: 'n' },
    create: (t) => {
      const items = [];
      const arch = raiz.createFile(t, '', 'doc');
      const par = (tx, tipo) => { const o = cadena({ x: tx, tipo, getText: () => tx, removeFromParent: () => { items.splice(items.indexOf(o), 1); }, setHeading: (h) => { o.h = h; return o; }, setGlyphType: (g) => { o.g = g; return o; } }); items.push(o); return o; };
      const body = { appendParagraph: (tx) => par(tx, 'p'), appendListItem: (tx) => par(tx, 'li'), appendPageBreak: () => par('', 'salto'), getParagraphs: () => items.filter((i) => i.tipo === 'p'),
        appendTable: (filas) => { const tb = cadena({ tipo: 'tabla', filas, getRow: (i) => cadena({ getNumCells: () => filas[i].length, getCell: () => cadena({}) }) }); items.push(tb); return tb; } };
      par('', 'p');
      const d = { t, items, ps: items, getId: () => arch.getId(), getUrl: () => 'https://docs.google.com/document/d/' + arch.getId(), getBody: () => body, saveAndClose() {} };
      x.documentos[arch.getId()] = d; return d;
    },
    openById: (id) => { if (!x.documentos[id]) throw new Error('doc no existe'); return x.documentos[id]; },
  };
  ctx.CalendarApp = { Color: { BLUE: 'azul' }, getCalendarById: (id) => x.calendarios[id] || null, getCalendarsByName: (n) => Object.values(x.calendarios).filter((c) => c.n === n),
    createCalendar: (n) => {
      const id = 'CALX' + Object.keys(x.calendarios).length;
      const nuevo = (t, op, extra) => { const eid = 'EVX' + Object.keys(x.eventos).length; return (x.eventos[eid] = { t, op: op || {}, ...extra, invitados: [], getId: () => eid, getTitle() { return this.t; }, setTitle(v) { this.t = v; }, setTime(a, b) { this.ini = a; this.fin = b; }, setDescription(v) { this.op.description = v; }, setLocation(v) { this.op.location = v; }, addGuest(c) { this.invitados.push(c); }, addPopupReminder(m) { this.recordar = m; } }); };
      return (x.calendarios[id] = { n, getId: () => id, createAllDayEvent: (t, d, op) => nuevo(t, op, { dia: d }), createEvent: (t, ini, fin, op) => nuevo(t, op, { ini, fin }), getEventById: (e) => x.eventos[e] || null });
    } };
  const crearLibro = ctx.SpreadsheetApp.create;
  ctx.SpreadsheetApp.create = (n) => { const l = crearLibro(n); l.getSheets = () => Object.values(l.hojas); x.librosNuevos.push(l); return l; };
  const enviarOriginal = ctx.MailApp.sendEmail;
  ctx.MailApp.sendEmail = (o) => { x.correos.push(o); return enviarOriginal(o); };
  ctx.ScriptApp.getOAuthToken = () => 'token-de-prueba';
  ctx.Utilities.base64DecodeWebSafe = (s) => Array.from(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64'), (b) => (b > 127 ? b - 256 : b));
  const b64web = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  const GMAIL = { m1: { asunto: 'Reclamo tienda Ara 1234', de: 'tienda1234@ejemplo.com', texto: 'Buenas tardes. Tienda 1234 Valledupar, ruta R12.\nCódigo 7701111 Yogur fresa 6 und vencido\nGracias' } };
  const fetchOriginal = ctx.UrlFetchApp.fetch;
  ctx.UrlFetchApp = { fetch: (url, op = {}) => {
    const resp = (c, o) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(o) });
    if (/gmail\.googleapis\.com/.test(url)) {
      x.pedidosGmail.push({ url, auth: (op.headers || {}).Authorization });
      if (/messages\?/.test(url)) return resp(200, { messages: [{ id: 'm1' }] });
      const id = (url.match(/messages\/(\w+)/) || [])[1], m = GMAIL[id];
      if (!m) return resp(404, {});
      if (/format=raw/.test(url)) return resp(200, { id, raw: b64web(`Subject: ${m.asunto}\r\nFrom: ${m.de}\r\n\r\n${m.texto}`) });
      return resp(200, { id, internalDate: String(Date.parse(hoy + 'T15:00:00Z')), payload: { mimeType: 'multipart/alternative', headers: [{ name: 'Subject', value: m.asunto }, { name: 'From', value: m.de }],
        parts: [{ mimeType: 'text/plain', body: { data: b64web(m.texto) } }, { mimeType: 'application/pdf', filename: 'soporte.pdf', body: {} }] } });
    }
    const txt = String(op.payload || '');
    if (x.iaJson && /EXTRAER_RECLAMACIONES/.test(txt)) {
      llamadasIA.push({ url, cuerpo: JSON.parse(txt) });
      const j = JSON.stringify({ reclamaciones: [{ fecha: hoy, tienda: 'Ara 55 Bosconia', ruta: 'R30', sap: '7702222', articulo: 'Arroz 500 g', cantidad: 3, tipo: 'Avería / aplastado', pallet: 'LPN777', observacion: 'Cajas aplastadas' }] });
      return /generativelanguage/.test(url) ? resp(200, { candidates: [{ content: { parts: [{ text: j }] } }] }) : resp(200, { choices: [{ message: { content: j } }] });
    }
    if (x.iaJson && /REUNIÓN DE SEGUIMIENTO/.test(txt)) {
      llamadasIA.push({ url, cuerpo: JSON.parse(txt) });
      const j = JSON.stringify({ objetivos: ['Bajar los vencidos en tienda'], metas: [{ meta: 'Conformidad ≥ 95 %', indicador: 'Conformidad en muelle', valor: '95%' }], mejoras: ['Revisar FEFO antes de liberar'], agenda: ['Indicadores (10 min)'] });
      return resp(200, { candidates: [{ content: { parts: [{ text: '```json\n' + j + '\n```' }] } }] });
    }
    return fetchOriginal(url, op);
  } };
  return x;
};
