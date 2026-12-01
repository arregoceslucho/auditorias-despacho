// Base de la app: conexión con la nube, sesión, almacenamiento sin señal (IndexedDB), fotos comprimidas,
// archivos (Android o navegador) y WhatsApp.

// Dirección de la nube (Apps Script). Se puede cambiar en Ajustes.
export const NUBE_POR_DEFECTO = '';
export const PAGINA_POR_DEFECTO = 'https://arregoceslucho.github.io/auditorias-despacho/';
export const VERSION_APP = '1.0.0';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n, d = 0) => (n === null || n === undefined || n === '' || isNaN(n) ? '—' : Number(n).toLocaleString('es-CO', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
export const hoy = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
export const enLinea = () => navigator.onLine !== false;

// ---------------------------------------------------------------- almacenamiento simple
export function leer(k, def) { try { const v = localStorage.getItem('aud:' + k); return v === null ? def : JSON.parse(v); } catch { return def; } }
export function guardar(k, v) { try { localStorage.setItem('aud:' + k, JSON.stringify(v)); } catch { /* lleno */ } }

// ---------------------------------------------------------------- sesión
export const sesion = {
  get nube() { return leer('nube', NUBE_POR_DEFECTO) || NUBE_POR_DEFECTO; },
  set nube(v) { guardar('nube', String(v || '').trim()); },
  get token() { return leer('token', ''); },
  set token(v) { guardar('token', v || ''); },
  get rol() { return leer('rol', ''); }, // 'admin' | 'auditor' | ''
  set rol(v) { guardar('rol', v || ''); },
  get yo() { return leer('yo', null); },
  set yo(v) { guardar('yo', v); },
  salir() { ['token', 'rol', 'yo', 'cacheAdmin'].forEach((k) => localStorage.removeItem('aud:' + k)); },
};

// ---------------------------------------------------------------- nube
export async function llamar(accion, datos = {}, { tiempo = 60000 } = {}) {
  const url = sesion.nube;
  if (!url) throw new Error('Falta la dirección de la nube (Ajustes).');
  if (!enLinea()) throw Object.assign(new Error('Sin internet'), { sinSenal: true });
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), tiempo);
  let r;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ accion, token: sesion.token, ...datos }), signal: ctrl.signal, redirect: 'follow' });
  } catch (e) {
    throw Object.assign(new Error(e.name === 'AbortError' ? 'La nube tardó demasiado' : 'No hay conexión con la nube'), { sinSenal: true });
  } finally { clearTimeout(t); }
  let j;
  try { j = await r.json(); } catch { throw new Error('La nube respondió algo raro (¿la dirección está bien?)'); }
  if (j.error) throw Object.assign(new Error(j.error), { estado: j.estado });
  return j;
}

// ---------------------------------------------------------------- IndexedDB (borradores, cola y fotos)
let bdPromesa = null;
function bd() {
  if (!bdPromesa) bdPromesa = new Promise((ok, mal) => {
    const req = indexedDB.open('auditorias', 1);
    req.onupgradeneeded = () => { const db = req.result; ['borradores', 'cola', 'fotos'].forEach((n) => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); }); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
  });
  return bdPromesa;
}
export async function bdPoner(almacen, clave, valor) { const db = await bd(); return new Promise((ok, mal) => { const tx = db.transaction(almacen, 'readwrite'); tx.objectStore(almacen).put(valor, clave); tx.oncomplete = () => ok(); tx.onerror = () => mal(tx.error); }); }
export async function bdSacar(almacen, clave) { const db = await bd(); return new Promise((ok, mal) => { const r = db.transaction(almacen).objectStore(almacen).get(clave); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); }
export async function bdQuitar(almacen, clave) { const db = await bd(); return new Promise((ok, mal) => { const tx = db.transaction(almacen, 'readwrite'); tx.objectStore(almacen).delete(clave); tx.oncomplete = () => ok(); tx.onerror = () => mal(tx.error); }); }
export async function bdTodos(almacen) {
  const db = await bd();
  return new Promise((ok, mal) => {
    const out = []; const r = db.transaction(almacen).objectStore(almacen).openCursor();
    r.onsuccess = () => { const c = r.result; if (c) { out.push({ clave: c.key, valor: c.value }); c.continue(); } else ok(out); };
    r.onerror = () => mal(r.error);
  });
}

// ---------------------------------------------------------------- fotos comprimidas
// Lado mayor 1280 px y JPEG; si aún pesa más de 350 KB baja la calidad (y luego el tamaño).
export async function comprimirFoto(archivo, { lado = 1280, objetivo = 350000 } = {}) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la foto')); i.src = url; });
    let l = lado, calidad = 0.72, dato = '';
    for (let intento = 0; intento < 6; intento++) {
      const k = Math.min(1, l / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
      dato = c.toDataURL('image/jpeg', calidad);
      if (dato.length * 0.75 <= objetivo) break;
      if (calidad > 0.5) calidad -= 0.1; else l = Math.round(l * 0.8);
    }
    return { dato, bytes: Math.round(dato.length * 0.75), original: archivo.size };
  } finally { URL.revokeObjectURL(url); }
}

// ---------------------------------------------------------------- archivos y enlaces
export function guardarArchivo(nombre, base64, tipo) {
  const A = window.AuditoriasAndroid;
  if (A && A.guardarArchivo) { A.guardarArchivo(nombre, base64, tipo); return; }
  const bin = atob(base64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export function abrirFuera(url) {
  const A = window.AuditoriasAndroid;
  if (A && A.abrir) A.abrir(url); else window.open(url, '_blank', 'noopener');
}
export function telefonoWA(t) {
  const d = String(t || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length === 10 && d.startsWith('3') ? '57' + d : d;
}
export function enlaceWhatsApp(telefono, texto) {
  const tel = telefonoWA(telefono);
  return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
}
export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch {
    const t = Object.assign(document.createElement('textarea'), { value: texto }); document.body.appendChild(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}

// ---------------------------------------------------------------- avisos
export function notificar(texto, tipo = '') {
  let n = document.getElementById('notificacion');
  if (!n) { n = document.createElement('div'); n.id = 'notificacion'; n.setAttribute('role', 'status'); n.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:50;padding:12px 14px;border-radius:10px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.2);max-width:600px;margin:0 auto'; document.body.appendChild(n); }
  n.style.background = tipo === 'error' ? '#8a1c1c' : tipo === 'bien' ? '#145c34' : '#16324f';
  n.style.color = '#fff'; n.textContent = texto; n.hidden = false;
  clearTimeout(n._t); n._t = setTimeout(() => { n.hidden = true; }, 4200);
}
