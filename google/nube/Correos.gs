// =====================================================================================
//  CORREOS de Arrego en todas las plataformas
//  La habilidad «correo» (Habilidades.gs) entrega además un objeto de correo (correo.js, compartido con la app):
//  asunto, para/CC sugeridos, cuerpo en texto y en HTML, firma y el tono por plataforma
//  (Outlook/Office formal, Gmail, Teams/chat corto, WhatsApp). La app pone los botones para abrirlo en
//  Outlook, Gmail, el correo del celular, descargar .eml, copiar para Teams, WhatsApp y «Enviar ahora por Gmail».
//  Propiedad opcional del script: FIRMA_CORREO (firma de los correos; por defecto «Administración de auditorías…»).
// =====================================================================================

function firmaCorreo() { return PropertiesService.getScriptProperties().getProperty('FIRMA_CORREO') || FIRMA_POR_DEFECTO; }

// Para agente(): si algún paso fue un correo, lo devuelve armado para todas las plataformas
function correoDeResultado(resultados, ctx, mensaje) {
  var r = (resultados || []).filter(function (x) { return x.habilidad === 'correo'; })[0];
  if (!r) return null;
  var para = [], cc = [];
  // Si el pedido nombra a un auditor con correo, se sugiere como destinatario; el administrador va en copia
  var auds = ctx && ctx.d ? ctx.d.auditores : [];
  var aid = ctx && ctx.q && ctx.q.admin ? buscarAuditorEn(mensaje, auds) : '';
  var a = aid ? auds.filter(function (x) { return x.id === aid; })[0] : null;
  if (a && a.correo) para.push(a.correo);
  if (ctx && ctx.q && ctx.q.auditor && !ctx.q.admin) { var adm = correoAdmin(); if (adm) para.push(adm); }
  else if (para.length) { var ad = correoAdmin(); if (ad) cc.push(ad); }
  return correoArmar(r.texto, { para: para, cc: cc, firma: firmaCorreo() });
}

function listaCorreos(v, max) {
  var l = (Array.isArray(v) ? v : String(v || '').split(/[,;\s]+/)).map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
  l.forEach(function (c) { if (!/^[^@\s,;]+@[^@\s,;]+\.[a-z]{2,}$/i.test(c)) throw err('Este correo no se ve bien: ' + c, 400); });
  if (l.length > (max || 20)) throw err('Máximo ' + (max || 20) + ' destinatarios', 400);
  return l.filter(function (x, i) { return l.indexOf(x) === i; });
}

// «Enviar ahora por Gmail» (con confirmación en la app). El HTML se arma aquí desde el texto (no se acepta HTML de fuera).
function correoEnviar(q, b) {
  var para = listaCorreos(b.para), cc = listaCorreos(b.cc);
  if (!para.length) throw err('Escribe a quién va el correo', 400);
  var asunto = texto(b.asunto, 200).trim(), cuerpo = String(b.texto || '').slice(0, 20000);
  if (asunto.length < 3) throw err('Escribe el asunto', 400);
  if (cuerpo.trim().length < 5) throw err('El correo está vacío', 400);
  var op = { to: para.join(','), subject: asunto, body: correoTextoPlano(cuerpo), htmlBody: correoMdHtml(cuerpo), name: 'Auditorías de despacho' };
  if (cc.length) op.cc = cc.join(',');
  var adjunto = String(b.adjunto_id || '');
  if (adjunto) {
    if (!/^[\w-]{20,}$/.test(adjunto)) throw err('Adjunto inválido', 400);
    var f = DriveApp.getFileById(adjunto);
    op.attachments = [f.getBlob()];
  }
  var queda = null; try { queda = MailApp.getRemainingDailyQuota(); } catch (x) { /* sin dato */ }
  if (queda !== null && queda < para.length + cc.length) throw err('Se acabó el cupo de correos de hoy en Gmail (' + queda + ' disponibles)', 429);
  MailApp.sendEmail(op);
  return { ok: true, para: para.join(', '), cc: cc.join(', ') };
}
