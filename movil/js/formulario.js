// Formulario de cualquier formato (definido en formatos.js): campos, KPIs con puntaje sugerido,
// pallets (3 a 5) con Sí/No, lista de chequeo, líneas de conteo ciego, fotos comprimidas y firmas.
import { formato, KPIS, ESCALA, calcular, palletVacio, lineaVacia, filaVacia } from './formatos.js';
import { esc } from './base.js';

// ---- Listas desplegables que aprenden (artículos SAP, productos, operadores, tiendas, rutas).
// La app las guarda en el celular (caché) y las pone aquí con ponerListas(); cada campo usa un <datalist>.
import { listaDeCampo, claveCatalogo } from './formatos.js';
let LISTAS = {};
export function ponerListas(x) { LISTAS = x && typeof x === 'object' ? x : {}; }
const atrLista = (tipo, usadas) => { if (!tipo) return ''; usadas.add(tipo); return ` list="dl-${tipo}" data-lista="${tipo}" autocomplete="off"`; };
function datalists(usadas) {
  return [...usadas].map((t) => {
    let l = (LISTAS[t] || []).slice(0, 400);
    if (t === 'producto') { const ya = new Set(l.map((x) => claveCatalogo(x.valor))); for (const a of LISTAS.articulo || []) if (a.descripcion && !ya.has(claveCatalogo(a.descripcion))) { ya.add(claveCatalogo(a.descripcion)); l.push({ valor: a.descripcion }); } }
    return `<datalist id="dl-${t}">${l.map((x) => `<option value="${esc(x.valor)}">${x.descripcion ? esc(x.descripcion) : ''}</option>`).join('')}</datalist>`;
  }).join('');
}

const valorDe = (o, ruta) => ruta.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
function ponerEn(o, ruta, v) { const p = ruta.split('.'); const u = p.pop(); const dest = p.reduce((x, k) => x[k], o); dest[u] = v; }

/**
 * cont: elemento donde se pinta · fid: 'f1'..'f5' · datos: objeto (se modifica en el lugar)
 * fotos: Map clave → dataURL (para ver miniaturas) · alFoto(archivo) → Promise<{ clave, dato }>
 * alCambiar(datos): se llama en cada cambio (para guardar el borrador)
 */
export function montarFormulario(cont, { fid, datos, fotos = new Map(), alFoto, alCambiar = () => {} }) {
  const f = formato(fid);
  const pintar = () => { cont.innerHTML = html(); conectar(); resultado(); };

  const campo = (c, ruta) => {
    const v = valorDe(datos, ruta) ?? '';
    const req = c.requerido ? ' *' : '';
    if (c.tipo === 'auto') return `<label>${esc(c.etiqueta)}<input value="${esc(v)}" readonly aria-readonly="true"></label>`;
    if (c.tipo === 'opciones') return `<label>${esc(c.etiqueta)}${req}<select data-ruta="${ruta}"><option value="">—</option>${c.opciones.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    if (c.tipo === 'area') return `<label>${esc(c.etiqueta)}${req}<textarea data-ruta="${ruta}">${esc(v)}</textarea></label>`;
    if (c.tipo === 'foto') return fotoHtml(c.etiqueta, ruta, v);
    const tipo = { numero: 'number', fecha: 'date', hora: 'time', mes: 'month' }[c.tipo] || 'text';
    const extra = c.tipo === 'numero' ? ` inputmode="decimal" step="${c.decimales ? '0.1' : '1'}"${c.min !== undefined ? ` min="${c.min}"` : ''}${c.max !== undefined ? ` max="${c.max}"` : ''}` : '';
    return `<label>${esc(c.etiqueta)}${req}<input type="${tipo}" data-ruta="${ruta}" value="${esc(v)}"${extra}${c.mayusculas ? ' data-mayus="1" autocapitalize="characters"' : ''}${tipo === 'text' ? atrLista(listaDeCampo(c), usadas) : ''}></label>`;
  };
  const usadas = new Set(); // listas desplegables que usa este formulario
  const fotoHtml = (etiqueta, ruta, v) => {
    const src = v ? fotos.get(v) || '' : '';
    return `<div class="campo-foto"><label>${esc(etiqueta)}</label>
      <label class="boton sec mini" style="display:inline-flex">📷 ${v ? 'Cambiar foto' : 'Tomar foto'}<input type="file" accept="image/*" capture="environment" data-foto="${ruta}" hidden></label>
      ${v ? `<button type="button" class="boton sec mini" data-quitar-foto="${ruta}">Quitar</button>` : ''}
      ${src ? `<img class="miniatura" src="${src}" alt="Foto">` : v ? '<span class="chip">Foto guardada</span>' : ''}</div>`;
  };
  const sino = (ruta, conNA = false) => {
    const v = valorDe(datos, ruta);
    return `<div class="sino" role="group"><button type="button" class="si ${v === 'si' ? 'activo' : ''}" data-sino="${ruta}" data-v="si" aria-pressed="${v === 'si'}">✔ Cumple</button><button type="button" class="no ${v === 'no' ? 'activo' : ''}" data-sino="${ruta}" data-v="no" aria-pressed="${v === 'no'}">✘ No cumple</button>${conNA ? `<button type="button" class="na ${v === 'na' ? 'activo' : ''}" data-sino="${ruta}" data-v="na">N/A</button>` : ''}</div>`;
  };

  function html() {
    const p = [`<h2>${esc(f.codigo)} · ${esc(f.corto)}</h2><p class="nota">${esc(f.descripcion)}</p>${f.instrucciones ? `<div class="aviso">${esc(f.instrucciones)}</div>` : ''}`];
    p.push(`<div class="fila">${f.encabezado.map((c) => campo(c, c.id)).join('')}</div>`);
    for (const s of f.secciones) {
      p.push('<div class="seccion-f">');
      if (s.tipo === 'kpis') {
        const m = calcular('f1', datos);
        p.push('<h3>Indicadores (KPIs)</h3>');
        KPIS.forEach((k, i) => {
          const x = datos.kpis[i], c = m.kpis[i];
          const actual = x.puntaje !== '' && x.puntaje !== null && x.puntaje !== undefined ? Number(x.puntaje) : c.sugerido;
          p.push(`<div class="kpi"><div class="tit"><b>${i + 1}. ${esc(k.nombre)}</b> <span class="chip">${Math.round(k.peso * 100)}%</span></div>
            <div class="nota">${esc(k.mide)} · Meta: <b>${esc(k.meta)}</b></div>
            <label>Resultado (${esc(k.unidad)}) *<input type="number" inputmode="decimal" step="0.1" data-ruta="kpis.${i}.resultado" value="${esc(x.resultado)}"></label>
            <div class="sug" data-sug="${i}">${c.sugerido ? `Puntaje sugerido: <b>${c.sugerido}</b> (${esc(ESCALA.find((e) => e.p === c.sugerido).nombre)}). Toca otro número si no estás de acuerdo.` : 'Escribe el resultado para ver el puntaje sugerido.'}</div>
            <div class="puntos" role="group" aria-label="Puntaje">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-punto="${i}" data-n="${n}" class="${actual === n ? 'activo' : ''} ${c.sugerido === n ? 'sugerido' : ''}">${n}</button>`).join('')}</div></div>`);
        });
        p.push(`<details class="nota"><summary>Escala de calificación</summary>${ESCALA.map((e) => `<p><b>${e.p} – ${esc(e.nombre)}:</b> ${esc(e.texto)}</p>`).join('')}</details>`);
      }
      if (s.tipo === 'pallets') {
        p.push(`<h3>Pallets revisados (${datos.pallets.length} de ${s.min} a ${s.max})</h3>`);
        datos.pallets.forEach((pal, i) => {
          p.push(`<div class="tarjeta"><label>Identificación del pallet ${i + 1}<input data-ruta="pallets.${i}.id" value="${esc(pal.id)}"></label>
            <div class="fila"><label>Código SAP del artículo con hallazgo<input data-ruta="pallets.${i}.sap" value="${esc(pal.sap)}" inputmode="numeric"${atrLista('articulo', usadas)}></label>
            <label>Artículo / producto<input data-ruta="pallets.${i}.articulo" value="${esc(pal.articulo)}"${atrLista('producto', usadas)}></label>
            <label>Operador que armó el pallet<input data-ruta="pallets.${i}.operador" value="${esc(pal.operador)}"${atrLista('operador', usadas)}></label></div>`);
          pal.items.forEach((it, j) => {
            const def = s.items.find((x) => x.n === it.n);
            p.push(`<div class="item ${it.valor === 'no' ? 'mal' : ''}"><div class="tit">${it.n}. ${esc(def.titulo)}${def.critico ? ' <span class="chip rojo">crítico</span>' : ''}</div><div class="txt">${esc(def.texto)}</div>
              ${sino(`pallets.${i}.items.${j}.valor`)}
              ${it.valor === 'no' ? `<label>Hallazgo *<textarea data-ruta="pallets.${i}.items.${j}.obs" placeholder="¿Qué encontraste?">${esc(it.obs)}</textarea></label>${fotoHtml('Foto del hallazgo', `pallets.${i}.items.${j}.foto`, it.foto)}` : ''}</div>`);
          });
          p.push('</div>');
        });
        p.push(`<div class="rapidas">${datos.pallets.length < s.max ? '<button type="button" class="boton sec" data-accion="mas-pallet">+ Otro pallet</button>' : ''}${datos.pallets.length > s.min ? '<button type="button" class="boton sec" data-accion="menos-pallet">Quitar el último</button>' : ''}</div>`);
      }
      if (s.tipo === 'reproceso') {
        const m = calcular('f2', datos);
        p.push(`<label>¿Requiere reproceso inmediato? (sugerido: ${m.reprocesoSugerido})<select data-ruta="reproceso"><option value="">Lo sugerido (${m.reprocesoSugerido})</option><option ${datos.reproceso === 'Sí' ? 'selected' : ''}>Sí</option><option ${datos.reproceso === 'No' ? 'selected' : ''}>No</option></select></label>`);
      }
      if (s.tipo === 'checklist') {
        p.push(`<h3>${esc(s.titulo)}</h3>`);
        (datos[s.id] || []).forEach((it, j) => {
          const def = s.items.find((x) => x.n === it.n); if (!def) return;
          const pts = s.escala === 'puntaje', mal = it.valor === 'no' || (pts && Number(it.valor) >= 1 && Number(it.valor) <= 2);
          p.push(`<div class="item ${mal ? 'mal' : ''}"><div class="tit">${it.n}. ${esc(def.titulo)}${def.critico ? ' <span class="chip rojo">crítico</span>' : ''}</div><div class="txt">${esc(def.texto)}</div>
            ${pts ? `<div class="puntos" role="group" aria-label="Puntaje de 1 a 5">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-pitem="${s.id}.${j}.valor" data-n="${n}" class="${Number(it.valor) === n ? 'activo' : ''}" aria-pressed="${Number(it.valor) === n}">${n}</button>`).join('')}</div>` : sino(`${s.id}.${j}.valor`, true)}
            ${mal ? `<label>Hallazgo *<textarea data-ruta="${s.id}.${j}.obs">${esc(it.obs)}</textarea></label>` : ''}</div>`);
        });
      }
      if (s.tipo === 'campos') p.push(`<h3>${esc(s.titulo)}</h3><div class="fila">${s.campos.map((c) => campo(c, c.id)).join('')}</div>`);
      if (s.tipo === 'lineas' && s.columnas) {
        p.push(`<h3>${esc(s.titulo)}</h3>`);
        (datos[s.id] || []).forEach((fila, i) => {
          p.push(`<div class="linea-f"><div class="tit"><b>Fila ${i + 1}</b></div>${s.columnas.map((c) => {
            const ruta = `${s.id}.${i}.${c.id}`, v = fila[c.id] ?? '';
            if (c.tipo === 'sino') return `<label>${esc(c.etiqueta)}<select data-ruta="${ruta}"><option value="">—</option>${[['si', 'Sí'], ['no', 'No'], ['na', 'N/A']].map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
            if (c.tipo === 'opciones') return `<label>${esc(c.etiqueta)}<select data-ruta="${ruta}"><option value="">—</option>${c.opciones.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
            const tipo = { numero: 'number', fecha: 'date', hora: 'time' }[c.tipo] || 'text';
            return `<label>${esc(c.etiqueta)}<input type="${tipo}" data-ruta="${ruta}" value="${esc(v)}"${c.tipo === 'numero' ? ' inputmode="decimal" step="any"' : ''}${tipo === 'text' ? atrLista(listaDeCampo(c), usadas) : ''}></label>`;
          }).join('')}</div>`);
        });
        p.push(`<div class="rapidas">${(datos[s.id] || []).length < (s.max || 30) ? `<button type="button" class="boton sec" data-accion="mas-fila" data-sec="${s.id}">+ Otra fila</button>` : ''}${(datos[s.id] || []).length > Math.max(1, s.min || 0) ? `<button type="button" class="boton sec" data-accion="menos-fila" data-sec="${s.id}">Quitar la última</button>` : ''}</div>`);
      } else if (s.tipo === 'lineas') {
        p.push('<h3>Líneas contadas</h3>');
        datos.lineas.forEach((l, i) => {
          const c = l.contado === '' ? null : Number(l.contado), sis = l.sistema === '' ? null : Number(l.sistema);
          const dif = c !== null && sis !== null ? c - sis : null;
          p.push(`<div class="linea-f"><label>Código SAP (SKU)<input data-ruta="lineas.${i}.sku" value="${esc(l.sku)}" inputmode="numeric"${atrLista('articulo', usadas)}></label>
            <label>Artículo / producto<input data-ruta="lineas.${i}.descripcion" value="${esc(l.descripcion)}"${atrLista('producto', usadas)}></label>
            <label>Operador (quien armó)<input data-ruta="lineas.${i}.operador" value="${esc(l.operador)}"${atrLista('operador', usadas)}></label>
            <label>Contado (primero)<input type="number" inputmode="numeric" data-ruta="lineas.${i}.contado" value="${esc(l.contado)}"></label>
            <label>Sistema / manifiesto${l.contado === '' ? ' <small>(después de contar)</small>' : ''}<input type="number" inputmode="numeric" data-ruta="lineas.${i}.sistema" value="${esc(l.sistema)}" ${l.contado === '' ? 'disabled' : ''}></label>
            <label style="display:flex;align-items:center;gap:8px"><input type="checkbox" data-check="lineas.${i}.trocado" ${l.trocado ? 'checked' : ''} style="width:auto;min-height:0"> Trocado</label>
            <label>Obs.<input data-ruta="lineas.${i}.obs" value="${esc(l.obs)}"></label>
            <div class="dif" data-dif="${i}" style="color:${dif ? '#b42318' : '#1f7a44'}">${dif === null ? '' : dif === 0 ? (l.trocado ? 'Trocado' : '✔ Cuadra') : dif < 0 ? `Faltan ${-dif}` : `Sobran ${dif}`}</div></div>`);
        });
        p.push(`<div class="rapidas">${datos.lineas.length < s.max ? '<button type="button" class="boton sec" data-accion="mas-linea">+ Otra línea</button>' : ''}${datos.lineas.length > 1 ? '<button type="button" class="boton sec" data-accion="menos-linea">Quitar la última</button>' : ''}</div>`);
      }
      if (s.tipo === 'liberacion') p.push(`<label>¿Se liberó el pallet? *<select data-ruta="liberado"><option value="">—</option>${['Sí', 'No, reproceso'].map((o) => `<option ${datos.liberado === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`);
      if (s.tipo === 'area') p.push(campo({ tipo: 'area', etiqueta: s.etiqueta }, s.id));
      p.push('</div>');
    }
    if (f.firmas?.length) {
      p.push('<div class="seccion-f"><h3>Firmas</h3>');
      for (const fi of f.firmas) {
        p.push(`<div class="firma-bloque" data-firma="${fi.id}"><label>${esc(fi.etiqueta)} <small>(${esc(fi.pie)})</small></label>
          ${datos[fi.id] ? `<img src="${datos[fi.id]}" alt="Firma" style="max-height:80px;border:1px solid #ddd;border-radius:6px;background:#fff"><br><button type="button" class="boton sec mini" data-borrar-firma="${fi.id}">Firmar de nuevo</button>`
            : `<canvas class="firma-caja" width="600" height="180" aria-label="Espacio para firmar con el dedo"></canvas><button type="button" class="boton sec mini" data-ok-firma="${fi.id}">Guardar firma</button><button type="button" class="boton sec mini" data-limpiar-firma="${fi.id}">Limpiar</button>`}</div>`);
      }
      p.push('</div>');
    }
    p.push('<div class="resultado-f" id="resF" role="status"></div>');
    p.push(datalists(usadas));
    return p.join('');
  }

  function resultado() {
    const r = cont.querySelector('#resF');
    try { const m = calcular(fid, datos); r.textContent = m.resumen + (m.hallazgos?.length && !f.personalizado ? ` · ${m.hallazgos.length} hallazgo(s)` : ''); } catch { r.textContent = ''; }
  }
  const cambio = (repintar = false) => { alCambiar(datos); if (repintar) pintar(); else resultado(); };

  function conectar() {
    cont.querySelectorAll('[data-ruta]').forEach((el) => {
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
        let v = el.value;
        if (el.dataset.mayus) { v = v.toUpperCase(); if (el.value !== v) el.value = v; }
        ponerEn(datos, el.dataset.ruta, v);
        if (el.dataset.lista === 'articulo') completarProducto(el, v);
        const r = el.dataset.ruta;
        if (/^kpis\.\d+\.resultado$/.test(r)) { const i = Number(r.split('.')[1]); datos.kpis[i].puntaje = ''; actualizarKpi(i); }
        if (/^lineas\.\d+\.(contado|sistema)$/.test(r)) { const i = Number(r.split('.')[1]); const s = cont.querySelector(`[data-ruta="lineas.${i}.sistema"]`); if (s) s.disabled = datos.lineas[i].contado === ''; actualizarDif(i); }
        cambio(false);
      });
    });
    cont.querySelectorAll('[data-check]').forEach((el) => el.addEventListener('change', () => { ponerEn(datos, el.dataset.check, el.checked); actualizarDif(Number(el.dataset.check.split('.')[1])); cambio(false); }));
    cont.querySelectorAll('[data-sino]').forEach((b) => b.addEventListener('click', () => {
      const ruta = b.dataset.sino, v = valorDe(datos, ruta) === b.dataset.v ? '' : b.dataset.v;
      ponerEn(datos, ruta, v);
      cambio(true);
    }));
    cont.querySelectorAll('[data-pitem]').forEach((b) => b.addEventListener('click', () => { const ruta = b.dataset.pitem, n = Number(b.dataset.n); ponerEn(datos, ruta, Number(valorDe(datos, ruta)) === n ? '' : n); cambio(true); }));
    cont.querySelectorAll('[data-punto]').forEach((b) => b.addEventListener('click', () => { datos.kpis[Number(b.dataset.punto)].puntaje = Number(b.dataset.n); cambio(true); }));
    cont.querySelectorAll('[data-accion]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.accion;
      if (a === 'mas-pallet') datos.pallets.push(palletVacio(datos.pallets.length + 1));
      if (a === 'menos-pallet') datos.pallets.pop();
      if (a === 'mas-linea') datos.lineas.push(lineaVacia());
      if (a === 'menos-linea') datos.lineas.pop();
      const sec = b.dataset.sec && f.secciones.find((x) => x.id === b.dataset.sec);
      if (a === 'mas-fila' && sec) { if (!Array.isArray(datos[sec.id])) datos[sec.id] = []; datos[sec.id].push(filaVacia(sec)); }
      if (a === 'menos-fila' && sec) datos[sec.id].pop();
      cambio(true);
    }));
    cont.querySelectorAll('[data-foto]').forEach((inp) => inp.addEventListener('change', async () => {
      const archivo = inp.files[0]; if (!archivo || !alFoto) return;
      const et = inp.closest('.campo-foto'); if (et) et.insertAdjacentHTML('beforeend', '<span class="chip" data-cargando>Comprimiendo…</span>');
      try { const { clave, dato } = await alFoto(archivo); fotos.set(clave, dato); ponerEn(datos, inp.dataset.foto, clave); cambio(true); }
      catch (e) { et?.querySelector('[data-cargando]')?.remove(); alert(e.message || e); }
    }));
    cont.querySelectorAll('[data-quitar-foto]').forEach((b) => b.addEventListener('click', () => { ponerEn(datos, b.dataset.quitarFoto, ''); cambio(true); }));
    cont.querySelectorAll('.firma-bloque').forEach(conectarFirma);
  }

  // Al elegir un código SAP conocido, el producto de al lado se llena solo (si está vacío)
  function completarProducto(el, v) {
    const a = (LISTAS.articulo || []).find((x) => claveCatalogo(x.valor) === claveCatalogo(v));
    if (!a || !a.descripcion) return;
    const caja = el.closest('.linea-f, .tarjeta, .fila');
    const prod = caja && [...caja.querySelectorAll('[data-lista="producto"]')].find((x) => !x.value);
    if (prod) { prod.value = a.descripcion; ponerEn(datos, prod.dataset.ruta, a.descripcion); }
  }

  function actualizarKpi(i) {
    const m = calcular('f1', datos), c = m.kpis[i];
    const s = cont.querySelector(`[data-sug="${i}"]`);
    if (s) s.innerHTML = c.sugerido ? `Puntaje sugerido: <b>${c.sugerido}</b> (${esc(ESCALA.find((e) => e.p === c.sugerido).nombre)}). Toca otro número si no estás de acuerdo.` : 'Escribe el resultado para ver el puntaje sugerido.';
    cont.querySelectorAll(`[data-punto="${i}"]`).forEach((b) => { const n = Number(b.dataset.n); b.classList.toggle('activo', n === c.puntaje); b.classList.toggle('sugerido', n === c.sugerido); });
  }
  function actualizarDif(i) {
    const l = datos.lineas[i], el = cont.querySelector(`[data-dif="${i}"]`); if (!el) return;
    const c = l.contado === '' ? null : Number(l.contado), s = l.sistema === '' ? null : Number(l.sistema);
    const dif = c !== null && s !== null ? c - s : null;
    el.textContent = dif === null ? '' : dif === 0 ? (l.trocado ? 'Trocado' : '✔ Cuadra') : dif < 0 ? `Faltan ${-dif}` : `Sobran ${dif}`;
    el.style.color = dif || l.trocado ? '#b42318' : '#1f7a44';
  }

  function conectarFirma(bloque) {
    const id = bloque.dataset.firma, cv = bloque.querySelector('canvas');
    bloque.querySelector('[data-borrar-firma]')?.addEventListener('click', () => { datos[id] = ''; cambio(true); });
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#111';
    let dibujando = false, trazos = 0;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)]; };
    cv.addEventListener('pointerdown', (e) => { dibujando = true; trazos++; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); });
    cv.addEventListener('pointermove', (e) => { if (!dibujando) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => cv.addEventListener(t, () => { dibujando = false; }));
    bloque.querySelector('[data-limpiar-firma]').addEventListener('click', () => { ctx.fillRect(0, 0, cv.width, cv.height); trazos = 0; });
    bloque.querySelector('[data-ok-firma]').addEventListener('click', () => {
      if (!trazos) { alert('Firma con el dedo dentro del recuadro.'); return; }
      datos[id] = cv.toDataURL('image/jpeg', 0.6);
      cambio(true);
    });
  }

  pintar();
  return { repintar: pintar };
}
