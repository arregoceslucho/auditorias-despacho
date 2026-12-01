// Pestaña «Plantillas» del administrador: TODAS las plantillas (5 formatos fijos, personalizados activos e
// inactivos y el CATÁLOGO de plantillas de fuentes confiables) con filtros, vista en blanco, edición y
// activar/desactivar; y la sección «Listas que aprenden» (artículos SAP, productos, operadores, tiendas, rutas).
// También guarda en el celular las listas desplegables para autocompletar sin señal.
import { FORMATOS, formato, PERSONALIZADOS, registrarFormatos, limpiarPlantilla, htmlImpresion, datosEnBlanco, plantillaDesdeFijo, valoresCatalogo, claveCatalogo, TIPOS_LISTA, NOMBRES_LISTA } from './formatos.js';
import { ponerListas } from './formulario.js';
import { $, $$, esc, leer, guardar, llamar, notificar, abrirFuera } from './base.js';

// ---------------------------------------------------------------- listas desplegables (caché del celular)
ponerListas(leer('catalogos', {}));
let ultimaSync = 0;
export async function sincronizarCatalogos(forzar = false) {
  if (!forzar && Date.now() - ultimaSync < 120000) return leer('catalogos', {});
  ultimaSync = Date.now();
  try {
    const r = await llamar('catalogos');
    const c = r.catalogos && typeof r.catalogos === 'object' ? r.catalogos : {};
    guardar('catalogos', c); ponerListas(c);
    return c;
  } catch (x) { ultimaSync = 0; throw x; }
}
// Lo que se escribió en un formato enviado (o en cola sin señal) queda de una vez en las listas del celular
export function aprenderLocal(fid, datos) {
  try {
    const c = leer('catalogos', {});
    for (const v of valoresCatalogo(fid, datos)) {
      const l = (c[v.tipo] = Array.isArray(c[v.tipo]) ? c[v.tipo] : []);
      const x = l.find((y) => claveCatalogo(y.valor) === claveCatalogo(v.valor));
      if (x) { x.usos = (Number(x.usos) || 0) + 1; if (v.descripcion && !x.descripcion) x.descripcion = v.descripcion; }
      else l.unshift(v.descripcion ? { valor: v.valor, descripcion: v.descripcion, usos: 1 } : { valor: v.valor, usos: 1 });
    }
    guardar('catalogos', c); ponerListas(c);
  } catch { /* las listas son una ayuda: nunca frenan el envío */ }
}

// ---------------------------------------------------------------- catálogo de fuentes confiables
let catalogo = null;
export async function cargarCatalogo() {
  if (catalogo) return catalogo;
  try {
    const r = await fetch('catalogo/plantillas.json', { cache: 'no-cache' });
    const x = r.ok ? await r.json() : [];
    catalogo = (Array.isArray(x) ? x : []).filter((p) => p && typeof p === 'object' && /^c-[\w-]+$/.test(String(p.id || '')) && Array.isArray(p.secciones));
  } catch { catalogo = null; return []; }
  return catalogo;
}
const fuenteHtml = (fuente) => (Array.isArray(fuente) && fuente.length ? `<p class="nota">Fuente: ${fuente.slice(0, 6).map((x) => (/^https:\/\//.test(String(x.url || ''))
  ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" data-abrir="${esc(x.url)}">${esc(x.titulo || x.url)}</a>` : esc(x.titulo))).join(' · ')}</p>` : '');
export function conectarFuentes(raiz = document) { $$('[data-abrir]', raiz).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); abrirFuera(a.dataset.abrir); })); }
export { fuenteHtml };

// HTML en blanco de cualquier plantilla (las del catálogo se convierten como si fueran personalizadas)
function htmlEnBlanco(e) {
  if (e.tipo !== 'catalogo') return htmlImpresion(e.f.id, datosEnBlanco(e.f.id), { registro: { id: 'EN BLANCO' }, enBlanco: true });
  const { formato: f } = limpiarPlantilla({ ...e.f, id: 'p-vista0' });
  registrarFormatos(PERSONALIZADOS.filter((x) => x.id !== f.id).concat([f]));
  try { return htmlImpresion(f.id, datosEnBlanco(f.id), { registro: { id: 'EN BLANCO' }, enBlanco: true }); }
  finally { registrarFormatos(leer('plantillas', [])); }
}

// ---------------------------------------------------------------- pestaña
// ctx: { contenido, editarPlantilla, imprimirHtml, sincronizarPlantillas, botonCopiarFoto, conectarCopiarFoto }
let sub = 'formatos';
export function vistaPlantillas(ctx, que) {
  if (que === 'formatos' || que === 'listas') sub = que;
  ctx.contenido().innerHTML = `<section class="tarjeta"><h2>Plantillas</h2>
    <div class="rapidas"><button class="boton ${sub === 'formatos' ? '' : 'sec'}" data-sub="formatos">📋 Formatos</button><button class="boton ${sub === 'listas' ? '' : 'sec'}" data-sub="listas">📝 Listas que aprenden</button></div>
    <div id="plCuerpo"></div></section>`;
  $$('[data-sub]').forEach((b) => b.addEventListener('click', () => vistaPlantillas(ctx, b.dataset.sub)));
  if (sub === 'listas') pintarListas(); else pintarFormatos(ctx);
}

function pintarFormatos(ctx) {
  const filtro = leer('filtroPlantillas', { q: '', cat: '', origen: '' });
  $('#plCuerpo').innerHTML = `<p class="nota">Los 5 formatos fijos no se modifican: «Copiar y editar» crea uno personalizado basado en el fijo. Desactivar no borra nada: los registros y PDF se quedan.</p>
    <div class="rapidas">${ctx.botonCopiarFoto('copiarPlantillas')}<button class="boton sec" id="plNuevo">+ Formato en blanco</button></div><div id="copiaPlantillas"></div>
    <div class="fila"><label>Buscar<input id="plBuscar" type="search" value="${esc(filtro.q)}" placeholder="Título, código o ítem…"></label>
      <label>Categoría<select id="plCat"></select></label>
      <label>Origen<select id="plOrigen">${[['', 'Todas'], ['fijo', 'Formatos fijos'], ['mio', 'Mis formatos activos'], ['inactivo', 'Mis formatos inactivos'], ['catalogo', 'Catálogo (fuentes confiables)']].map(([k, t]) => `<option value="${k}" ${filtro.origen === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <p class="nota" id="plCuenta"></p><ul class="lista" id="plLista"></ul>`;
  ctx.conectarCopiarFoto('copiarPlantillas', 'copiaPlantillas', 'plantillas');
  $('#plNuevo').addEventListener('click', () => ctx.editarPlantilla({ titulo: '', secciones: [{ tipo: 'checklist', titulo: 'Lista de chequeo', escala: 'sino', items: [{ titulo: '', texto: '', critico: false }] }, { tipo: 'area', etiqueta: 'Observaciones' }] }, {}, 'plantillas'));
  let cat = [];
  const entradas = () => [
    ...FORMATOS.map((f) => ({ tipo: 'fijo', clave: f.id, f })),
    ...PERSONALIZADOS.map((f) => ({ tipo: f.activo !== false ? 'mio' : 'inactivo', clave: f.id, f })),
    ...cat.map((c) => ({ tipo: 'catalogo', clave: c.id, f: c })),
  ];
  const categoria = (e) => e.f.categoria || (e.tipo === 'catalogo' ? 'Catálogo' : 'Mis formatos');
  const textoDe = (f) => [f.codigo, f.titulo, f.corto, f.descripcion, f.categoria, ...(f.secciones || []).flatMap((s) => [s.titulo, s.etiqueta, ...(s.items || []).map((i) => i.titulo)])].filter(Boolean).join(' ');
  const sin = (s) => claveCatalogo(s);
  const pintar = () => {
    const q = $('#plBuscar').value, c = $('#plCat').value, o = $('#plOrigen').value;
    guardar('filtroPlantillas', { q, cat: c, origen: o });
    const todas = entradas();
    const cats = [...new Set(todas.map(categoria))].sort((a, b) => a.localeCompare(b, 'es'));
    $('#plCat').innerHTML = `<option value="">Todas</option>${cats.map((x) => `<option ${x === c ? 'selected' : ''}>${esc(x)}</option>`).join('')}`;
    const l = todas.filter((e) => (!c || categoria(e) === c) && (!o || e.tipo === o) && (!q.trim() || sin(textoDe(e.f)).includes(sin(q))));
    $('#plCuenta').textContent = `${l.length} de ${todas.length} plantillas · ${FORMATOS.length} fijas, ${PERSONALIZADOS.length} mías, ${cat.length} del catálogo`;
    const agregadas = new Set(PERSONALIZADOS.map((p) => p.origen).filter(Boolean));
    $('#plLista').innerHTML = l.map((e) => {
      const f = e.f, k = esc(e.clave);
      const chip = { fijo: '<span class="chip">fijo</span>', mio: `<span class="chip verde">activo</span> <span class="nota">v${esc(f.version)}</span>`, inactivo: `<span class="chip gris">inactivo</span> <span class="nota">v${esc(f.version)}</span>`, catalogo: '<span class="chip amarillo">catálogo</span>' }[e.tipo];
      const botones = [`<button class="boton sec mini" data-pl-ver="${k}">👁 Ver / imprimir en blanco</button>`];
      if (e.tipo === 'fijo') botones.push(`<button class="boton sec mini" data-pl-copiar="${k}">Copiar y editar</button>`);
      if (e.tipo === 'mio' || e.tipo === 'inactivo') botones.push(`<button class="boton sec mini" data-pl-editar="${k}">Editar</button>`, `<button class="boton sec mini" data-pl-estado="${k}" data-activo="${e.tipo === 'mio' ? '0' : '1'}">${e.tipo === 'mio' ? 'Desactivar' : 'Activar'}</button>`);
      if (e.tipo === 'catalogo') botones.push(agregadas.has(f.id) ? `<button class="boton sec mini" data-pl-agregar="${k}">✔ Ya está en mis formatos · agregar otra copia</button>` : `<button class="boton mini" data-pl-agregar="${k}">+ Agregar a mis formatos</button>`);
      return `<li data-pl="${k}"><b>${esc(f.codigo || '')} · ${esc(f.corto || f.titulo)}</b> ${chip} <span class="chip">${esc(categoria(e))}</span>
        <p class="nota">${esc(f.descripcion || '')}</p>${fuenteHtml(f.fuente)}<div class="rapidas">${botones.join('')}</div><div class="pl-previa"></div></li>`;
    }).join('') || '<li class="nota">Ninguna plantilla con ese filtro.</li>';
    conectarFuentes($('#plLista'));
    const porClave = (kk) => entradas().find((e) => e.clave === kk);
    $$('[data-pl-ver]').forEach((b) => b.addEventListener('click', () => {
      const e = porClave(b.dataset.plVer), caja = b.closest('li').querySelector('.pl-previa');
      if (caja.innerHTML) { caja.innerHTML = ''; return; }
      const h = htmlEnBlanco(e);
      caja.innerHTML = `<iframe class="vista" title="Vista en blanco" sandbox="allow-modals allow-same-origin"></iframe><div class="rapidas"><button class="boton sec mini" data-pl-imprimir>🖨 Imprimir</button><button class="boton sec mini" data-pl-cerrar>Cerrar</button></div>`;
      caja.querySelector('iframe').srcdoc = h;
      caja.querySelector('[data-pl-imprimir]').addEventListener('click', () => ctx.imprimirHtml(h));
      caja.querySelector('[data-pl-cerrar]').addEventListener('click', () => { caja.innerHTML = ''; });
    }));
    $$('[data-pl-copiar]').forEach((b) => b.addEventListener('click', () => ctx.editarPlantilla(plantillaDesdeFijo(b.dataset.plCopiar), { nota: `Copia del ${formato(b.dataset.plCopiar).codigo}: el fijo no cambia. Revisa y guarda para crear tu formato.` }, 'plantillas')));
    $$('[data-pl-editar]').forEach((b) => b.addEventListener('click', () => { const f = formato(b.dataset.plEditar); if (f) ctx.editarPlantilla(JSON.parse(JSON.stringify(f)), {}, 'plantillas'); }));
    $$('[data-pl-agregar]').forEach((b) => b.addEventListener('click', () => {
      const c0 = cat.find((x) => x.id === b.dataset.plAgregar); if (!c0) return;
      const def = JSON.parse(JSON.stringify(c0)); delete def.id; def.origen = c0.id;
      ctx.editarPlantilla(def, { catalogo: c0, nota: 'Plantilla del catálogo: revísala (ítems, críticos, campos) y guárdala para agregarla a tus formatos.' }, 'plantillas');
    }));
    $$('[data-pl-estado]').forEach((b) => b.addEventListener('click', async () => {
      const activo = b.dataset.activo === '1';
      if (!activo && !confirm('¿Desactivar este formato? No se borra nada: sus registros y PDF se quedan, pero ya no se podrá asignar ni llenar.')) return;
      try { await llamar('plantilla_estado', { id: b.dataset.plEstado, activo }); await ctx.sincronizarPlantillas(); notificar(activo ? 'Formato activado' : 'Formato desactivado', 'bien'); pintar(); }
      catch (x) { notificar(x.message, 'error'); }
    }));
  };
  $('#plBuscar').addEventListener('input', pintar); $('#plCat').addEventListener('change', pintar); $('#plOrigen').addEventListener('change', pintar);
  pintar();
  if (filtro.cat) { $('#plCat').value = filtro.cat; pintar(); }
  cargarCatalogo().then((c) => { cat = c; if ($('#plLista')) pintar(); });
  ctx.sincronizarPlantillas().then(() => { if ($('#plLista')) pintar(); }).catch(() => {});
}

// ---------------------------------------------------------------- listas que aprenden (administrador)
async function pintarListas() {
  const tipo0 = leer('tipoLista', 'articulo');
  $('#plCuerpo').innerHTML = `<p class="nota">Valores que la app aprende de cada formato guardado (código SAP y artículo, operadores, tiendas, rutas). Los auditores los ven como lista desplegable al escribir, también sin señal. Corrige un valor o márcalo «oculto»: nunca se borra.</p>
    <div class="fila"><label>Lista<select id="lsTipo">${TIPOS_LISTA.map((t) => `<option value="${t}" ${t === tipo0 ? 'selected' : ''}>${esc(NOMBRES_LISTA[t])}</option>`).join('')}</select></label>
      <label>Buscar<input id="lsBuscar" type="search" placeholder="Valor o descripción…"></label>
      <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="lsOcultos" style="width:auto;min-height:0"> Ver ocultos</label></div>
    <form id="lsNuevo" class="fila"><label>Nuevo valor<input name="valor" required maxlength="80"></label><label id="lsDescL">Descripción del artículo<input name="descripcion" maxlength="120"></label><button class="boton sec">+ Agregar</button></form>
    <ul class="lista" id="lsLista"><li class="nota">Cargando…</li></ul>`;
  let items = [];
  const traer = async () => { try { items = (await llamar('catalogos', { todos: true })).items || []; } catch (x) { $('#lsLista').innerHTML = `<li class="nota">${esc(x.sinSenal ? 'Sin internet: las listas se corrigen con señal.' : x.message)}</li>`; return false; } return true; };
  const pintar = () => {
    const t = $('#lsTipo').value, q = claveCatalogo($('#lsBuscar').value), ver = $('#lsOcultos').checked;
    guardar('tipoLista', t);
    $('#lsDescL').hidden = t !== 'articulo';
    const l = items.filter((x) => x.tipo === t && (ver || !x.oculto) && (!q || claveCatalogo(`${x.valor} ${x.descripcion}`).includes(q)));
    const ocultos = items.filter((x) => x.tipo === t && x.oculto).length;
    $('#lsLista').innerHTML = l.slice(0, 200).map((x) => `<li data-ls="${esc(x.id)}"><div class="fila"><label>Valor<input data-ls-valor value="${esc(x.valor)}" maxlength="80"></label>${t === 'articulo' ? `<label>Descripción<input data-ls-desc value="${esc(x.descripcion)}" maxlength="120"></label>` : ''}</div>
      <span class="chip">${x.usos} uso(s)</span>${x.ultimo_uso ? ` <span class="nota">último: ${esc(String(x.ultimo_uso).slice(0, 10))}</span>` : ''}${x.oculto ? ' <span class="chip gris">oculto</span>' : ''}
      <div class="rapidas"><button class="boton sec mini" data-ls-guardar>Guardar corrección</button><button class="boton sec mini" data-ls-ocultar="${x.oculto ? '0' : '1'}">${x.oculto ? 'Mostrar' : 'Ocultar'}</button></div></li>`).join('')
      || `<li class="nota">${items.some((x) => x.tipo === t) ? 'Nada con ese filtro.' : 'Aún no hay valores: se llenan solos al guardar formatos, o agrégalos arriba.'}${ocultos && !ver ? ` (${ocultos} oculto(s))` : ''}</li>`;
    $$('[data-ls]').forEach((li) => {
      const id = li.dataset.ls, x = items.find((y) => y.id === id);
      const enviar = async (oculto) => {
        try {
          await llamar('catalogo_guardar', { item: { id, tipo: x.tipo, valor: li.querySelector('[data-ls-valor]').value, descripcion: li.querySelector('[data-ls-desc]')?.value ?? x.descripcion, oculto } });
          notificar(oculto !== x.oculto ? (oculto ? 'Oculto (no se borró)' : 'Se vuelve a mostrar') : 'Corrección guardada', 'bien');
          if (await traer()) pintar(); sincronizarCatalogos(true).catch(() => {});
        } catch (e) { notificar(e.message, 'error'); }
      };
      li.querySelector('[data-ls-guardar]').addEventListener('click', () => enviar(x.oculto));
      li.querySelector('[data-ls-ocultar]').addEventListener('click', (e) => enviar(e.target.dataset.lsOcultar === '1'));
    });
  };
  $('#lsTipo').addEventListener('change', pintar); $('#lsBuscar').addEventListener('input', pintar); $('#lsOcultos').addEventListener('change', pintar);
  $('#lsNuevo').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await llamar('catalogo_guardar', { item: { tipo: $('#lsTipo').value, valor: f.get('valor'), descripcion: f.get('descripcion') || '' } });
      e.target.reset(); notificar('Valor agregado a la lista', 'bien');
      if (await traer()) pintar(); sincronizarCatalogos(true).catch(() => {});
    } catch (x) { notificar(x.message, 'error'); }
  });
  if (await traer()) pintar();
}
