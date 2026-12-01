// Sección «Evidencia» de TODOS los formatos (fijos y personalizados): fotos con la cámara o de la galería
// (comprimidas ≈ 1280 px, ≤ 350 KB) y videos cortos (≤ 30 s) re-codificados en el celular antes de subir
// (≈ 480 px, ≈ 600 kbps). Todo se guarda sin señal en IndexedDB ('fotos', claves 'local:…') junto al borrador
// y se sube al enviar (o cuando vuelve la señal, desde la cola) con barra de avance.
// Las fotos van por 'foto_subir'; los videos POR PARTES ('evidencia_inicio' / 'evidencia_parte' / 'evidencia_fin',
// ver google/nube/Evidencia.gs), y la subida se retoma donde quedó si se corta la señal.
import { formato, LIMITES_EVIDENCIA, limpiarEvidencias } from './formatos.js';
import { esc, fmt, hoy, bdPoner, bdSacar, bdQuitar, comprimirFoto, notificar, llamar } from './base.js';

const LIM = LIMITES_EVIDENCIA;
const aleatorio = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const mb = (b) => fmt(b / 1048576, 1);
const kb = (b) => fmt(b / 1024);
const espera = (el, ev) => new Promise((ok, mal) => { el.addEventListener(ev, ok, { once: true }); el.addEventListener('error', () => mal(new Error('El celular no pudo leer el video')), { once: true }); });

// ---------------------------------------------------------------- miniaturas
function miniaturaDe(fuente, ancho, alto, lado = 320) {
  const k = Math.min(1, lado / Math.max(ancho, alto, 1));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(ancho * k)); c.height = Math.max(1, Math.round(alto * k));
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(fuente, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}
async function miniaturaFoto(dato) {
  const i = new Image(); i.src = dato;
  await (i.decode ? i.decode() : new Promise((ok) => { i.onload = ok; }));
  return miniaturaDe(i, i.naturalWidth, i.naturalHeight);
}

// ---------------------------------------------------------------- videos
// Abre el video en un <video> oculto y mide su duración real (los WebM grabados en el navegador dicen «Infinity»).
async function abrirVideo(blob) {
  const url = URL.createObjectURL(blob);
  const v = document.createElement('video');
  v.preload = 'auto'; v.playsInline = true; v.setAttribute('playsinline', ''); v.crossOrigin = 'anonymous';
  v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
  document.body.appendChild(v);
  v.src = url;
  try {
    await espera(v, 'loadedmetadata');
    let duracion = v.duration;
    if (!Number.isFinite(duracion) || duracion <= 0) {
      v.currentTime = 1e7;
      await Promise.race([espera(v, 'durationchange'), new Promise((ok) => setTimeout(ok, 4000))]);
      await new Promise((ok) => setTimeout(ok, 50));
      duracion = Number.isFinite(v.duration) ? v.duration : v.currentTime;
      v.currentTime = 0;
    }
    if (v.readyState < 2) await Promise.race([espera(v, 'loadeddata'), new Promise((ok) => setTimeout(ok, 4000))]);
    return { v, url, duracion: Math.max(0, duracion || 0), ancho: v.videoWidth, alto: v.videoHeight };
  } catch (e) { cerrarVideo({ v, url }); throw e; }
}
function cerrarVideo({ v, url }) { try { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } catch { /* nada */ } URL.revokeObjectURL(url); }
async function irA(v, t) { if (Math.abs(v.currentTime - t) < 0.01 && v.readyState >= 2) return; v.currentTime = t; await Promise.race([espera(v, 'seeked'), new Promise((ok) => setTimeout(ok, 3000))]); }

export function puedeComprimirVideo() {
  return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
}
function tipoGrabacion(conAudio) {
  const l = conAudio ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'] : ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
  return l.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) || '';
}

// Re-codifica: dibuja cada cuadro en un canvas pequeño y lo graba con MediaRecorder (con el audio si se puede).
async function recodificar(o, { lado, kbps, conAudio, alAvance }) {
  const { v, duracion } = o;
  const k = Math.min(1, lado / Math.max(o.ancho, o.alto, 1));
  const w = Math.max(2, Math.round((o.ancho * k) / 2) * 2), h = Math.max(2, Math.round((o.alto * k) / 2) * 2);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const flujo = cv.captureStream(30);
  let audio = null;
  if (conAudio) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audio = new AC();
      const fuente = audio.createMediaElementSource(v), destino = audio.createMediaStreamDestination();
      fuente.connect(destino); // solo a la grabación: no suena por el parlante
      destino.stream.getAudioTracks().forEach((t) => flujo.addTrack(t));
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { audio = null; }
  }
  const mime = tipoGrabacion(flujo.getAudioTracks().length > 0);
  if (!mime) throw new Error('el celular no graba WebM ni MP4');
  const rec = new MediaRecorder(flujo, { mimeType: mime, videoBitsPerSecond: kbps * 1000, audioBitsPerSecond: 48000 });
  const trozos = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) trozos.push(e.data); };
  const parado = new Promise((ok, mal) => { rec.onstop = ok; rec.onerror = (e) => mal(e.error || new Error('falló la grabación')); });
  await irA(v, 0);
  const pintar = () => { try { g.drawImage(v, 0, 0, w, h); } catch { /* cuadro no listo */ } alAvance(Math.min(0.99, v.currentTime / (duracion || 1))); };
  pintar();
  rec.start(1000);
  let reloj = setInterval(pintar, 33);
  let rvfc = 0;
  const cuadro = () => { pintar(); rvfc = v.requestVideoFrameCallback(cuadro); };
  if (v.requestVideoFrameCallback) rvfc = v.requestVideoFrameCallback(cuadro);
  try {
    try { await v.play(); }
    catch { v.muted = true; await v.play(); } // el celular no deja reproducir con sonido sin tocar: va sin audio
    await new Promise((ok) => {
      v.addEventListener('ended', ok, { once: true });
      setTimeout(ok, (duracion + 8) * 1000); // por si el video se traba
    });
  } finally {
    clearInterval(reloj); reloj = 0;
    if (rvfc && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(rvfc);
    v.pause();
    if (rec.state !== 'inactive') rec.stop();
  }
  await parado;
  flujo.getTracks().forEach((t) => t.stop());
  if (audio) audio.close().catch(() => {});
  alAvance(1);
  const tipo = mime.split(';')[0];
  return { blob: new Blob(trozos, { type: tipo }), mime: tipo, comprimido: true, ancho: w, alto: h, audio: !v.muted && flujo.getAudioTracks().length > 0 };
}

/**
 * Comprime un video del celular. Rechaza > 30 s o > 20 MB al final (con mensaje claro).
 * Devuelve { blob, mime, bytes, original, duracion, miniatura, comprimido, aviso, ancho, alto }.
 */
export async function comprimirVideo(archivo, { lado = 480, kbps = 600, maxSeg = LIM.segundos, maxBytes = LIM.bytesVideo, conAudio = true, alAvance = () => {} } = {}) {
  if (archivo.type && !/^video\//.test(archivo.type)) throw new Error('Ese archivo no es un video');
  const o = await abrirVideo(archivo);
  try {
    if (o.duracion > maxSeg + 0.5) throw new Error(`El video dura ${Math.round(o.duracion)} s y el máximo es ${maxSeg} s. Grábalo más corto.`);
    await irA(o.v, Math.min(0.2, o.duracion / 2));
    const miniatura = miniaturaDe(o.v, o.ancho, o.alto);
    const tasa = o.duracion ? (archivo.size * 8) / o.duracion : Infinity;
    let r = null, aviso = '';
    if (tasa <= kbps * 1000 * 1.25 && Math.max(o.ancho, o.alto) <= lado * 1.5 && archivo.size <= maxBytes) aviso = 'El video ya venía liviano: se guarda tal cual.';
    else if (!puedeComprimirVideo()) aviso = 'Este celular no puede comprimir videos.';
    else {
      try { r = await recodificar(o, { lado, kbps, conAudio, alAvance }); } catch (e) { aviso = `No se pudo comprimir en este celular (${e.message}).`; r = null; }
      if (r && (!r.blob.size || (r.blob.size >= archivo.size && archivo.size <= maxBytes))) { r = null; aviso = 'La versión comprimida no quedó más liviana: se guarda el original.'; }
    }
    if (!r) {
      if (archivo.size > maxBytes) throw new Error(`${aviso} El video pesa ${mb(archivo.size)} MB y el máximo para subir sin comprimir es ${mb(maxBytes)} MB. Graba uno más corto.`.trim());
      if (!/liviano|original/.test(aviso)) aviso += ` Se guarda el original (${mb(archivo.size)} MB).`;
      r = { blob: archivo, mime: archivo.type || 'video/mp4', comprimido: false, ancho: o.ancho, alto: o.alto };
    }
    if (r.blob.size > maxBytes) throw new Error(`El video quedó de ${mb(r.blob.size)} MB y el máximo es ${mb(maxBytes)} MB. Graba uno más corto.`);
    return { ...r, bytes: r.blob.size, original: archivo.size, duracion: Math.round(o.duracion * 10) / 10, miniatura, aviso: aviso.trim() };
  } finally { cerrarVideo(o); }
}

// ---------------------------------------------------------------- código QR (sin librerías) para el enlace del video
// Modo byte, corrección M, versiones 1 a 10 (hasta 213 caracteres), con la mejor de las 8 máscaras.
const QR_TOTAL = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const QR_EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const QR_BLOQUES = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const QR_ALINEA = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
function gfMul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 0xff; }
function rsDivisor(n) { const r = new Array(n).fill(0); r[n - 1] = 1; let raiz = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = gfMul(r[j], raiz); if (j + 1 < n) r[j] ^= r[j + 1]; } raiz = gfMul(raiz, 2); } return r; }
function rsResto(datos, div) { const r = new Array(div.length).fill(0); for (const b of datos) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gfMul(c, f); }); } return r; }

export function qrMatriz(texto) {
  const bytes = [...new TextEncoder().encode(String(texto))];
  let ver = 0;
  for (let v = 1; v <= 10; v++) { const datos = QR_TOTAL[v] - QR_EC[v] * QR_BLOQUES[v]; if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= datos * 8) { ver = v; break; } }
  if (!ver) throw new Error('Texto muy largo para el QR');
  const capacidad = (QR_TOTAL[ver] - QR_EC[ver] * QR_BLOQUES[ver]) * 8;
  const bits = [];
  const poner = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  poner(4, 4); poner(bytes.length, ver < 10 ? 8 : 16); bytes.forEach((b) => poner(b, 8));
  poner(0, Math.min(4, capacidad - bits.length));
  poner(0, (8 - (bits.length % 8)) % 8);
  for (let p = 0xec; bits.length < capacidad; p ^= 0xec ^ 0x11) poner(p, 8);
  const datos = []; for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  // bloques con su corrección de errores, intercalados
  const nb = QR_BLOQUES[ver], ec = QR_EC[ver], total = QR_TOTAL[ver], cortos = nb - (total % nb), largoCorto = Math.floor(total / nb);
  const div = rsDivisor(ec), bloques = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = datos.slice(k, k + largoCorto - ec + (i < cortos ? 0 : 1)); k += d.length;
    const e = rsResto(d, div); if (i < cortos) d.push(0); bloques.push(d.concat(e));
  }
  const final = [];
  for (let i = 0; i < bloques[0].length; i++) bloques.forEach((b, j) => { if (i !== largoCorto - ec || j >= cortos) final.push(b[i]); });
  // matriz
  const n = 17 + 4 * ver, m = Array.from({ length: n }, () => new Array(n).fill(false)), fija = Array.from({ length: n }, () => new Array(n).fill(false));
  const fijar = (x, y, osc) => { m[y][x] = osc; fija[y][x] = true; };
  for (let i = 0; i < n; i++) { fijar(6, i, i % 2 === 0); fijar(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, dd = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < n && y >= 0 && y < n) fijar(x, y, dd !== 2 && dd !== 4); }
  const al = QR_ALINEA[ver], ua = al.length - 1;
  al.forEach((ax, i) => al.forEach((ay, j) => { if ((i === 0 && j === 0) || (i === 0 && j === ua) || (i === ua && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fijar(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const formatoBits = (mascara) => {
    const d = (0 << 3) | mascara; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = (i) => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) fijar(8, i, bit(i));
    fijar(8, 7, bit(6)); fijar(8, 8, bit(7)); fijar(7, 8, bit(8));
    for (let i = 9; i < 15; i++) fijar(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) fijar(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) fijar(8, n - 15 + i, bit(i));
    fijar(8, n - 8, true);
  };
  formatoBits(0);
  if (ver >= 7) {
    let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) === 1, a = n - 11 + (i % 3), c = Math.floor(i / 3); fijar(a, c, bit); fijar(c, a, bit); }
  }
  let i = 0;
  for (let der = n - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
      const x = der - j, arriba = ((der + 1) & 2) === 0, y = arriba ? n - 1 - vert : vert;
      if (!fija[y][x] && i < final.length * 8) { m[y][x] = ((final[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }
  const MASCARAS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const aplicar = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fija[y][x] && MASCARAS[k](x, y)) m[y][x] = !m[y][x]; };
  const castigo = () => {
    let p = 0, oscuros = 0;
    const linea = (get) => { for (let a = 0; a < n; a++) { let corrida = 1; for (let b = 1; b <= n; b++) { if (b < n && get(a, b) === get(a, b - 1)) corrida++; else { if (corrida >= 5) p += corrida - 2; corrida = 1; } } } };
    linea((a, b) => m[a][b]); linea((a, b) => m[b][a]);
    for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
    const patron = [true, false, true, true, true, false, true];
    const parece = (get, a, b) => patron.every((v, k) => get(a, b + k) === v);
    const claro = (get, a, b0, b1) => { for (let b = b0; b < b1; b++) if (b >= 0 && b < n && get(a, b)) return false; return true; };
    for (const get of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) for (let b = 0; b + 7 <= n; b++) if (parece(get, a, b) && (claro(get, a, b - 4, b) || claro(get, a, b + 7, b + 11))) p += 40;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) oscuros++;
    p += Math.floor(Math.abs(oscuros * 20 - n * n * 10) / (n * n)) * 10;
    return p;
  };
  let mejor = 0, menor = Infinity;
  for (let k = 0; k < 8; k++) { aplicar(k); formatoBits(k); const c = castigo(); if (c < menor) { menor = c; mejor = k; } aplicar(k); }
  aplicar(mejor); formatoBits(mejor);
  return m;
}
// QR como imagen PNG (data:) con 4 módulos de margen blanco.
export function qrImagen(texto, px = 4) {
  const m = qrMatriz(texto), n = m.length, borde = 4, c = document.createElement('canvas');
  c.width = c.height = (n + borde * 2) * px;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) g.fillRect((x + borde) * px, (y + borde) * px, px, px);
  return c.toDataURL('image/png');
}

// ---------------------------------------------------------------- barra de avance (procesar y subir)
function barra() {
  let b = document.getElementById('avanceEvidencia');
  if (!b) {
    b = document.createElement('div'); b.id = 'avanceEvidencia'; b.setAttribute('role', 'status'); b.hidden = true;
    b.style.cssText = 'position:fixed;left:12px;right:12px;top:10px;z-index:60;max-width:600px;margin:0 auto;background:#16324f;color:#fff;border-radius:10px;padding:10px 12px;box-shadow:0 4px 14px rgba(0,0,0,.25);font-weight:600';
    b.innerHTML = '<div data-t></div><progress max="100" value="0" style="width:100%;height:12px;margin-top:6px"></progress>';
    document.body.appendChild(b);
  }
  return {
    poner(texto, fraccion) { b.hidden = false; b.querySelector('[data-t]').textContent = texto; b.querySelector('progress').value = Math.round(Math.max(0, Math.min(1, fraccion)) * 100); },
    quitar() { b.hidden = true; },
  };
}

// ---------------------------------------------------------------- pantalla: sección «Evidencia»
const ESTILO = `.evidencia-f .evi-lista{list-style:none;padding:0;margin:8px 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}
.evidencia-f .evi-lista li{border:1px solid #d5dbe3;border-radius:10px;padding:6px;background:#fff;min-width:0}
.evidencia-f .evi-vista{position:relative;display:block}.evidencia-f .evi-vista img{width:100%;height:110px;object-fit:cover;border-radius:6px;background:#111;display:block}
.evidencia-f .evi-play{position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.7);color:#fff;border-radius:6px;padding:2px 6px;font-size:.8rem}
.evidencia-f .evi-dato{font-size:.78rem;color:#4a5868;margin:4px 0;overflow-wrap:anywhere}.evidencia-f .evi-lista input{font-size:.85rem;min-height:36px;padding:6px}
.evidencia-f .rapidas .boton{flex:1 1 140px}.evidencia-f progress{width:100%;height:12px}`;

/**
 * Pinta la sección «Evidencia» al final del formulario. datos: el objeto del formato (se modifica en el lugar;
 * siempre se lee datos.evidencias porque el escáner puede reemplazar el arreglo). alCambiar: guardar el borrador.
 */
export function montarEvidencia(cont, { datos, alCambiar = () => {} }) {
  if (!document.getElementById('estiloEvidencia')) { const s = document.createElement('style'); s.id = 'estiloEvidencia'; s.textContent = ESTILO; document.head.appendChild(s); }
  let ocupado = false;
  const lista = () => { if (!Array.isArray(datos.evidencias)) datos.evidencias = []; return datos.evidencias; };
  const cuantas = (t) => lista().filter((e) => e.tipo === t).length;
  const botonEnviar = () => document.getElementById('enviar');

  const pintar = () => {
    const l = lista(), nf = cuantas('foto'), nv = cuantas('video');
    const n = { foto: 0, video: 0 };
    cont.innerHTML = `<div class="seccion-f evidencia-f"><h3>Evidencia</h3>
      <p class="nota">Fotos (máx. ${LIM.fotos}) y videos cortos (máx. ${LIM.videos}, de ${LIM.segundos} s). Quedan guardados en el celular aunque no haya señal y se suben al enviar. Van en el PDF con su enlace de Drive.</p>
      <div class="rapidas">
        <label class="boton sec" ${nf >= LIM.fotos || ocupado ? 'aria-disabled="true" style="opacity:.5"' : ''}>📷 Tomar foto<input type="file" accept="image/*" capture="environment" data-evi="foto" hidden ${nf >= LIM.fotos || ocupado ? 'disabled' : ''}></label>
        <label class="boton sec" ${nf >= LIM.fotos || ocupado ? 'aria-disabled="true" style="opacity:.5"' : ''}>🖼️ Fotos de la galería<input type="file" accept="image/*" multiple data-evi="galeria" hidden ${nf >= LIM.fotos || ocupado ? 'disabled' : ''}></label>
        <label class="boton sec" ${nv >= LIM.videos || ocupado ? 'aria-disabled="true" style="opacity:.5"' : ''}>🎥 Grabar video<input type="file" accept="video/*" capture="environment" data-evi="video" hidden ${nv >= LIM.videos || ocupado ? 'disabled' : ''}></label>
        <label class="boton sec" ${nv >= LIM.videos || ocupado ? 'aria-disabled="true" style="opacity:.5"' : ''}>🎞️ Video de la galería<input type="file" accept="video/*" data-evi="video-galeria" hidden ${nv >= LIM.videos || ocupado ? 'disabled' : ''}></label>
      </div>
      <div data-evi-avance aria-live="polite"></div>
      <p class="nota" data-evi-cuenta>${nf} de ${LIM.fotos} fotos · ${nv} de ${LIM.videos} videos</p>
      <ul class="evi-lista">${l.map((e, i) => {
        const k = ++n[e.tipo], local = String(e.clave).startsWith('local:');
        return `<li data-evi-item="${i}"><span class="evi-vista">${e.miniatura ? `<img src="${esc(e.miniatura)}" alt="${e.tipo === 'foto' ? 'Foto' : 'Video'} ${k}">` : '<span class="chip">Sin vista previa</span>'}${e.tipo === 'video' ? `<span class="evi-play">▶ ${fmt(e.duracion, 0)} s</span>` : ''}</span>
          <div class="evi-dato"><b>${e.tipo === 'foto' ? 'Foto' : 'Video'} ${k}</b> · ${e.tipo === 'foto' ? kb(e.bytes) + ' KB' : mb(e.bytes) + ' MB'}${local ? ' · en el celular' : ' · en Drive'}</div>
          <input data-evi-nota="${i}" value="${esc(e.nota)}" maxlength="200" placeholder="Nota (opcional)" aria-label="Nota de ${e.tipo === 'foto' ? 'la foto' : 'el video'} ${k}">
          <button type="button" class="boton sec mini" data-evi-quitar="${i}" ${ocupado ? 'disabled' : ''}>Quitar</button></li>`;
      }).join('')}</ul></div>`;
    conectar();
  };
  const avance = (texto, f) => {
    const a = cont.querySelector('[data-evi-avance]'); if (!a) return;
    a.innerHTML = texto ? `<div class="aviso"><div>${esc(texto)}</div>${f !== null && f !== undefined ? `<progress max="100" value="${Math.round(f * 100)}"></progress>` : ''}</div>` : '';
  };
  const ocupar = (si) => { ocupado = si; const b = botonEnviar(); if (b) b.disabled = si; };

  async function agregarFotos(archivos) {
    const libres = LIM.fotos - cuantas('foto');
    const usar = [...archivos].filter((a) => !a.type || /^image\//.test(a.type)).slice(0, Math.max(0, libres));
    if (archivos.length > usar.length) notificar(`Solo caben ${LIM.fotos} fotos por formato: se agregaron ${usar.length} de ${archivos.length}.`, 'error');
    if (!usar.length) return;
    ocupar(true); pintar();
    let antes = 0, despues = 0;
    try {
      for (let i = 0; i < usar.length; i++) {
        avance(`Comprimiendo foto ${i + 1} de ${usar.length}…`, i / usar.length);
        const r = await comprimirFoto(usar[i]);
        const clave = 'local:f' + aleatorio();
        await bdPoner('fotos', clave, r.dato);
        lista().push({ tipo: 'foto', clave, nota: '', bytes: r.bytes, fecha: new Date().toISOString(), miniatura: await miniaturaFoto(r.dato) });
        antes += r.original; despues += r.bytes;
        alCambiar(datos);
      }
      notificar(`${usar.length} foto(s) comprimida(s): ${kb(antes)} KB → ${kb(despues)} KB`, 'bien');
    } catch (e) { notificar('No se pudo agregar la foto: ' + (e.message || e), 'error'); }
    finally { ocupar(false); pintar(); }
  }

  async function agregarVideo(archivo) {
    if (!archivo) return;
    if (cuantas('video') >= LIM.videos) { notificar(`Máximo ${LIM.videos} videos por formato`, 'error'); return; }
    ocupar(true); pintar();
    avance('Revisando el video…', 0);
    try {
      const r = await comprimirVideo(archivo, { alAvance: (f) => avance(`Comprimiendo el video en el celular… ${Math.round(f * 100)} % (tarda lo mismo que dura el video)`, f) });
      const clave = 'local:v' + aleatorio();
      await bdPoner('fotos', clave, { tipo: 'video', mime: r.mime, datos: await r.blob.arrayBuffer(), bytes: r.bytes });
      lista().push({ tipo: 'video', clave, nota: '', bytes: r.bytes, duracion: r.duracion, fecha: new Date().toISOString(), miniatura: r.miniatura });
      alCambiar(datos);
      notificar(r.comprimido ? `Video comprimido: ${mb(r.original)} MB → ${mb(r.bytes)} MB (${r.ancho}×${r.alto}, ${fmt(r.duracion, 0)} s)` : `${r.aviso} (${mb(r.bytes)} MB)`, r.comprimido ? 'bien' : '');
    } catch (e) { notificar(e.message || String(e), 'error'); }
    finally { ocupar(false); pintar(); }
  }

  function conectar() {
    cont.querySelectorAll('[data-evi]').forEach((inp) => inp.addEventListener('change', () => {
      const archivos = [...(inp.files || [])]; inp.value = '';
      if (!archivos.length || ocupado) return;
      if (inp.dataset.evi === 'foto' || inp.dataset.evi === 'galeria') agregarFotos(archivos);
      else agregarVideo(archivos[0]);
    }));
    cont.querySelectorAll('[data-evi-nota]').forEach((inp) => inp.addEventListener('input', () => { const e = lista()[Number(inp.dataset.eviNota)]; if (e) { e.nota = inp.value.slice(0, 200); alCambiar(datos); } }));
    cont.querySelectorAll('[data-evi-quitar]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.eviQuitar), e = lista()[i]; if (!e) return;
      if (!confirm(`¿Quitar ${e.tipo === 'foto' ? 'esta foto' : 'este video'} de la evidencia del formato?`)) return;
      lista().splice(i, 1); // se quita del formato; la copia del celular no se borra
      alCambiar(datos); pintar();
    }));
  }

  pintar();
  return { repintar: pintar, ocupado: () => ocupado };
}

// ---------------------------------------------------------------- envío (desde enviarUno de app.js)
function aBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
const limpioNombre = (s, max = 30) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

async function subirVideo(e, local, { extra, nombre, fecha, guardar, alAvance }) {
  const bytes = new Uint8Array(local.datos);
  if (!e.subida) { e.subida = 'v' + aleatorio(); await guardar(); } // con este código la subida se retoma si se corta
  for (let intento = 0; ; intento++) {
    let ini;
    try { ini = await llamar('evidencia_inicio', { ...extra, subida: e.subida, nombre, bytes: bytes.length, tipo: local.mime, duracion: e.duracion, fecha }, { tiempo: 60000 }); }
    catch (x) { if (x.estado === 409 && intento < 2) { e.subida = 'v' + aleatorio(); await guardar(); continue; } throw x; }
    if (ini.final) return ini.final;
    const tam = ((ini.parte_b64 || 4194304) / 4) * 3, ya = new Set(ini.recibidas || []);
    for (let n = 0; n < ini.partes; n++) {
      if (!ya.has(n)) await llamar('evidencia_parte', { ...extra, subida: e.subida, n, base64: aBase64(bytes.subarray(n * tam, Math.min(bytes.length, (n + 1) * tam))) }, { tiempo: 240000 });
      alAvance((n + 1) / (ini.partes + 0.5));
    }
    try { const r = await llamar('evidencia_fin', { ...extra, subida: e.subida }, { tiempo: 330000 }); alAvance(1); return r; }
    catch (x) {
      if (x.estado !== 409 || intento >= 2) throw x;
      if (/incompleto/.test(x.message)) { e.subida = 'v' + aleatorio(); await guardar(); } // si falta una parte, se retoma con el mismo código
    }
  }
}

/**
 * Sube las fotos y videos de datos.evidencias que siguen en el celular ('local:…') y los cambia por su id de Drive.
 * guardar(): guarda el envío en la cola después de cada archivo (si se corta, no se sube dos veces).
 */
export async function subirEvidencias(envio, { extra = {}, guardar = async () => {} } = {}) {
  const d = envio.datos;
  if (!Array.isArray(d.evidencias)) { d.evidencias = []; return; }
  const pend = d.evidencias.filter((e) => e && String(e.clave).startsWith('local:'));
  if (!pend.length) return;
  const f = formato(envio.fid);
  const fecha = String(d.fecha || (d.periodo ? d.periodo + '-01' : '') || hoy()).slice(0, 10);
  const base = `${limpioNombre(f?.codigo || envio.fid, 20)} - ${fecha} - SAP ${limpioNombre(envio.auditor?.sap || d.sap, 14)}`;
  const total = pend.reduce((s, e) => s + (e.bytes || 1), 0);
  const b = barra(); let hecho = 0, perdidas = 0;
  try {
    for (const e of pend) {
      const n = d.evidencias.indexOf(e) + 1, vieja = e.clave, quien = e.tipo === 'foto' ? 'foto' : 'video';
      const pos = (fr) => b.poner(`Subiendo evidencia ${pend.indexOf(e) + 1} de ${pend.length} (${quien})… ${Math.round(((hecho + fr * (e.bytes || 1)) / total) * 100)} %`, (hecho + fr * (e.bytes || 1)) / total);
      pos(0);
      const local = await bdSacar('fotos', vieja).catch(() => null);
      if (!local) { e.clave = ''; perdidas++; continue; } // se perdió del celular: el formato sale sin ella
      if (e.tipo === 'foto') {
        const r = await llamar('foto_subir', { ...extra, base64: local, nombre: `${base} - Evidencia ${n}.jpg`, carpeta: 'Evidencias', fecha }, { tiempo: 90000 });
        e.clave = r.id;
      } else {
        const r = await subirVideo(e, local, { extra, nombre: `${base} - Evidencia ${n}`, fecha, guardar, alAvance: pos });
        e.clave = r.id; delete e.subida;
        try { e.qr = qrImagen(r.url); } catch { /* sin QR: queda el enlace */ }
      }
      hecho += e.bytes || 1; pos(0);
      await guardar();
      await bdQuitar('fotos', vieja).catch(() => {}); // ya está en Drive (igual que las fotos de hallazgos)
    }
  } finally { b.quitar(); }
  if (perdidas) { d.evidencias = limpiarEvidencias(d.evidencias.filter((e) => e.clave)); await guardar(); notificar(`${perdidas} evidencia(s) ya no estaban en el celular y no se subieron`, 'error'); }
}
