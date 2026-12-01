// Pruebas de la sección «Evidencia» en la NUBE simulada: fotos a la carpeta Evidencias, videos por partes
// (reanudables, sin duplicar, sin borrar nada) y la sección en el PDF de formatos fijos y personalizados.
// Uso: node google/pruebas/simular-evidencia.js
process.env.SOLO_ENTORNO = '1';
const crypto = require('crypto');
const { ctx, props, post } = require('./simular.js');

let fallas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
const seccion = (t) => console.log('\n' + t);
const ruta = (x) => (x && x.p ? ruta(x.p) + '/' + (x.n || (x.b && x.b.nombre)) : '');
const archivo = (id) => { try { return ctx.DriveApp.getFileById(id); } catch { return null; } };

ctx.inicializar();
const adm = post({ accion: 'entrar_admin', clave: props.ADMIN_CLAVE }).token;
const ana = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Ana Pérez', sap: '50012345', nave: 'Secos' } }).auditor;
const beto = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Beto Ruiz', sap: '50099999' } }).auditor;
const CARPETA_ANA = '/Auditorías de despacho (no borrar)/Auditores/50012345 - Ana Pérez';

seccion('Fotos de la evidencia (foto_subir con carpeta Evidencias)');
const fe = post({ accion: 'foto_subir', token: ana.token, base64: Buffer.alloc(5000, 9).toString('base64'), nombre: 'FORMATO 2 - 2026-11-28 - SAP 50012345 - Evidencia 1.jpg', carpeta: 'Evidencias', fecha: '2026-11-28' });
ok(fe.id && ruta(archivo(fe.id)) === CARPETA_ANA + '/2026-11/Evidencias/FORMATO 2 - 2026-11-28 - SAP 50012345 - Evidencia 1.jpg', 'la foto queda en auditor › mes del formato › Evidencias con nombre claro');
const fh = post({ accion: 'foto_subir', token: ana.token, base64: Buffer.alloc(3000, 7).toString('base64'), nombre: 'hallazgo.jpg' });
ok(/\/fotos\/hallazgo\.jpg$/.test(ruta(archivo(fh.id))), 'las fotos de hallazgos siguen yendo a › fotos (igual que antes)');

seccion('Video por partes (inicio, partes, fin)');
const video = crypto.randomBytes(7.5 * 1024 * 1024 | 0); // 7,5 MB → 3 partes (3 MB, 3 MB, 1,5 MB)
const b64 = video.toString('base64'), P = 4 * 1024 * 1024;
const sub = 'vprueba' + Date.now().toString(36);
const base = { token: ana.token, subida: sub, nombre: 'FORMATO 2 - 2026-11-28 - SAP 50012345 - Evidencia 3', bytes: video.length, tipo: 'video/webm;codecs=vp8,opus', duracion: 12.4, fecha: '2026-11-28' };
const ini = post({ accion: 'evidencia_inicio', ...base });
ok(ini.partes === 3 && ini.parte_b64 === P && ini.recibidas.length === 0, `inicio: 3 partes de 4 MB en base64 (${JSON.stringify({ partes: ini.partes })})`);
const parte = (n, extra = {}) => post({ accion: 'evidencia_parte', token: ana.token, subida: sub, n, base64: b64.slice(n * P, (n + 1) * P), ...extra });
ok(parte(0).recibidas === 1, 'parte 1 recibida');
// se corta la señal: la app vuelve a llamar inicio con el mismo código
const re = post({ accion: 'evidencia_inicio', ...base });
ok(re.reanudada && re.recibidas.join() === '0', 'reanudar: la nube dice qué partes ya llegaron');
ok(post({ accion: 'evidencia_inicio', ...base, bytes: video.length + 3 }).estado === 409, 'si el video cambió, pide subida nueva (409)');
ok(post({ accion: 'evidencia_fin', token: ana.token, subida: sub }).estado === 409, 'fin con partes faltantes → 409 (se reanuda)');
ok(post({ accion: 'evidencia_parte', token: ana.token, subida: sub, n: 1, base64: b64.slice(P, 2 * P - 4) }).estado === 400, 'parte cortada → 400');
ok(post({ accion: 'evidencia_parte', token: ana.token, subida: sub, n: 7, base64: 'AAAA' }).estado === 400, 'parte fuera de rango → 400');
ok(post({ accion: 'evidencia_parte', token: beto.token, subida: sub, n: 1, base64: b64.slice(P, 2 * P) }).estado === 404, 'otro auditor no puede tocar la subida (404)');
parte(1); parte(1); // repetida: no se duplica
ok(parte(2).recibidas === 3, 'las 3 partes recibidas (la repetida no cuenta dos veces)');
const fin = post({ accion: 'evidencia_fin', token: ana.token, subida: sub });
const fv = archivo(fin.id);
ok(fv && Buffer.from(fv.getBlob().getBytes().map((x) => (x < 0 ? x + 256 : x))).equals(video), 'fin: el video final es idéntico al original (bytes iguales)');
ok(ruta(fv) === CARPETA_ANA + '/2026-11/Evidencias/FORMATO 2 - 2026-11-28 - SAP 50012345 - Evidencia 3.webm', 'video en auditor › mes › Evidencias con nombre claro y extensión .webm');
ok(fv.getBlob().getContentType() === 'video/webm' && fin.url === 'https://drive.google.com/file/d/' + fin.id + '/view', 'tipo video/webm y enlace de Drive');
ok(post({ accion: 'evidencia_fin', token: ana.token, subida: sub }).id === fin.id, 'repetir fin no crea otro archivo');
ok(post({ accion: 'evidencia_inicio', ...base }).final?.id === fin.id, 'inicio después de terminar devuelve el video ya subido');
const tmp = ctx.DriveApp.getFoldersByName('Auditorías de despacho (no borrar)').next().getFoldersByName('Evidencias (temporal)').next().getFoldersByName(ana.id + '_' + sub).next();
ok(['parte-000.b64', 'parte-001.b64', 'parte-002.b64', 'subida.json', 'final.json'].every((n) => tmp.getFilesByName(n).hasNext()), 'las partes temporales NO se borran (quedan en «Evidencias (temporal)»)');
ok(tmp.getFilesByName('parte-001.b64').next() && (() => { let k = 0; const it = tmp.getFilesByName('parte-001.b64'); while (it.hasNext()) { it.next(); k++; } return k === 1; })(), 'la parte enviada dos veces quedó una sola vez');

seccion('Límites y validaciones');
ok(post({ accion: 'evidencia_inicio', ...base, subida: 'vgrande0001', bytes: 21 * 1024 * 1024 }).estado === 413, 'más de 20 MB → 413');
ok(/30 segundos/.test(post({ accion: 'evidencia_inicio', ...base, subida: 'vlargo00001', duracion: 45 }).error), 'más de 30 s → rechazado con mensaje claro');
ok(post({ accion: 'evidencia_inicio', ...base, subida: 'vtipo000001', tipo: 'image/jpeg' }).estado === 400, 'si no es video → 400');
ok(post({ accion: 'evidencia_inicio', ...base, subida: 'x' }).estado === 400, 'código de subida inválido → 400');
ok(post({ accion: 'evidencia_inicio', ...base, token: 'x'.repeat(24), subida: 'vsinpermiso1' }).estado === 401, 'sin enlace válido → 401');
// el administrador sube en nombre de un auditor
const sb = 'vadmin' + Date.now().toString(36), chico = crypto.randomBytes(1000);
const ia = post({ accion: 'evidencia_inicio', token: adm, auditor_id: beto.id, subida: sb, nombre: 'Evidencia 1', bytes: chico.length, tipo: 'video/mp4', duracion: 3 });
post({ accion: 'evidencia_parte', token: adm, auditor_id: beto.id, subida: sb, n: 0, base64: chico.toString('base64') });
const fb = post({ accion: 'evidencia_fin', token: adm, auditor_id: beto.id, subida: sb });
ok(ia.partes === 1 && /50099999 - Beto Ruiz\/\d{4}-\d{2}\/Evidencias\/Evidencia 1\.mp4$/.test(ruta(archivo(fb.id))), 'el administrador sube un video a la carpeta del auditor (1 parte, .mp4)');

seccion('Registro y PDF con la sección «Evidencia»');
const f = ctx.__formatos;
const mini = 'data:image/jpeg;base64,' + Buffer.alloc(900, 3).toString('base64');
const qr = 'data:image/png;base64,' + Buffer.alloc(300, 5).toString('base64');
const d4 = f.datosIniciales('f4', ana);
ok(Array.isArray(d4.evidencias) && d4.evidencias.length === 0, 'todo formato nace con datos.evidencias = []');
d4.pallet = 'LPN9'; d4.tienda = 'Ara 1'; d4.liberado = 'Sí'; d4.lineas = [{ sku: '1', contado: 5, sistema: 5 }];
d4.evidencias = [
  { tipo: 'foto', clave: fe.id, nota: 'Estiba <b>caída</b>', bytes: 5000, fecha: '2026-11-28T10:00', miniatura: mini },
  { tipo: 'video', clave: fin.id, nota: 'Cargue del vehículo', bytes: video.length, duracion: 12.4, miniatura: mini, qr },
  { tipo: 'foto', clave: fh.id, nota: 'mala', miniatura: 'data:image/jpeg;base64,AAA" onerror="alert(1)' },
  { tipo: 'audio', clave: fe.id },
  { tipo: 'foto', clave: '../../etc' },
  ...Array.from({ length: 14 }, () => ({ tipo: 'foto', clave: fe.id, miniatura: mini })),
];
const g = post({ accion: 'registro_guardar', token: ana.token, formato: 'f4', datos: d4 });
const pdf = archivo(g.registro.pdf_url.match(/d\/(\w+)/)[1]), html = pdf.b.html;
const guardados = JSON.parse(archivo(g.registro.pdf_url.match(/d\/(\w+)/)[1]).p && (() => { const it = pdf.p.getFilesByName(pdf.getName().replace(/\.pdf$/, '.json')); return it.next().getBlob().getDataAsString(); })()).datos.evidencias;
ok(guardados.length === 13 && guardados.filter((e) => e.tipo === 'foto').length === 12, 'la nube limpia la lista: máx. 12 fotos, descarta tipos y claves inválidas');
ok(!guardados[2].miniatura && !/onerror/.test(html), 'una miniatura con código raro se descarta (no entra al PDF)');
ok(/Evidencia \(12 foto\(s\) · 1 video\(s\)\)/.test(html), 'el PDF trae la sección «Evidencia» con el conteo');
ok(html.includes('https://drive.google.com/file/d/' + fin.id + '/view') && /Ver el video en Drive/.test(html) && /&#9654; Video 1 · 12 s/.test(html), 'el video sale con su miniatura, duración y enlace de Drive');
ok(html.includes(qr) && /alt="QR del video"/.test(html), 'el QR del video sale en el PDF');
ok(/Estiba &lt;b&gt;caída&lt;\/b&gt;/.test(html), 'la nota va escapada');
const d3 = f.datosIniciales('f2', ana);
ok(/Sin fotos ni videos adjuntos/.test(f.htmlImpresion('f2', d3, { auditor: ana })), 'sin evidencia: el PDF lo dice');
ok(/<b>Evidencia:<\/b> las fotos/.test(f.htmlImpresion('f2', f.datosEnBlanco('f2'), { enBlanco: true })), 'el formato en blanco trae el recuadro de Evidencia');
const viejo = f.datosIniciales('f5', ana); delete viejo.evidencias;
ok(Array.isArray(f.completarDatos('f5', viejo).evidencias), 'un borrador viejo (sin evidencias) se completa solo');
// formato personalizado: también trae la sección aunque su definición no la tenga
f.registrarFormatos([{ id: 'p-evid01', version: 1, activo: true, definicion: { titulo: 'Revisión de muelle', secciones: [{ tipo: 'checklist', titulo: 'Muelle', items: ['Piso limpio'] }] } }]);
const dp = f.datosIniciales('p-evid01', ana); dp.evidencias = [{ tipo: 'foto', clave: fe.id, miniatura: mini, nota: 'Piso' }];
const hp = f.htmlImpresion('p-evid01', dp, { auditor: ana });
ok(/Evidencia \(1 foto\(s\) · 0 video\(s\)\)/.test(hp) && /Foto 1<\/b> · Piso/.test(hp), 'formato personalizado: el PDF también trae la Evidencia');
ok(!f.limpiarPlantilla({ titulo: 'X', encabezado: [{ id: 'evidencias', etiqueta: 'Evidencias' }], secciones: [{ tipo: 'area', id: 'evidencias', etiqueta: 'Evidencias' }] }).formato.secciones.some((s) => s.id === 'evidencias'), 'una plantilla no puede ocupar el nombre «evidencias»');

console.log(`\n${total - fallas} de ${total} pruebas bien`);
process.exit(fallas ? 1 : 0);
