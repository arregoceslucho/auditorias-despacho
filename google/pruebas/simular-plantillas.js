// Pruebas de la nube para: plantillas (copiar fijos, catálogo), campos de artículo SAP / operador,
// listas desplegables que aprenden (hoja «catalogos») y quitar / restaurar auditores (nada se borra).
// Uso: node google/pruebas/simular-plantillas.js
process.env.SOLO_ENTORNO = '1';
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const { ctx, props, post } = require('./simular.js');

let fallas = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fallas++; console.log('  ✗', m); } else console.log('  ✓', m); };
const seccion = (t) => console.log('\n' + t);
const f = ctx.__formatos;

ctx.inicializar();
const adm = post({ accion: 'entrar_admin', clave: props.ADMIN_CLAVE }).token;
const ana = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Ana Pérez', sap: '50012345', nave: 'Secos', turno: 'Mañana' } }).auditor;
const beto = post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Beto Ruiz', sap: '50099999', nave: 'Fríos' } }).auditor;

seccion('Campos de artículo SAP, producto y operador en los formatos');
{
  const d2 = f.datosIniciales('f2', ana);
  ok(d2.pallets.every((p) => p.sap === '' && p.articulo === '' && p.operador === ''), 'F2: cada pallet trae código SAP del artículo, artículo y operador');
  ok(f.formato('f3').encabezado.some((c) => c.id === 'operadores' && c.lista === 'operador'), 'F3: operador(es) de cargue');
  ok('operador' in f.datosIniciales('f4', ana).lineas[0] && f.formato('f4').encabezado.find((c) => c.id === 'picker').lista === 'operador', 'F4: cada línea con operador (además del SKU)');
  const c5 = f.formato('f5').secciones[0].campos;
  ok(c5.find((c) => c.id === 'sku').lista === 'articulo' && c5.find((c) => c.id === 'descripcion').lista === 'producto' && c5.some((c) => c.id === 'operadores'), 'F5: código SAP, producto y operador');
  // Compatibilidad: registro / borrador viejo sin los campos nuevos
  const viejo = { fecha: '2026-11-01', ruta: 'R1', supervisor: 'C', pallets: [{ id: 'P1', items: f.ITEMS_PALLET.map((it) => ({ n: it.n, valor: 'si', obs: '' })) }, { id: 'P2', items: f.ITEMS_PALLET.map((it) => ({ n: it.n, valor: 'si', obs: '' })) }, { id: 'P3', items: f.ITEMS_PALLET.map((it) => ({ n: it.n, valor: 'si', obs: '' })) }] };
  f.completarDatos('f2', viejo);
  ok(viejo.pallets[0].sap === '' && viejo.pallets[2].operador === '' && f.validar('f2', viejo).length === 0, 'un borrador viejo del F2 se completa y sigue siendo válido');
  const l4 = { lineas: [{ sku: '1', contado: 1, sistema: 1 }] }; f.completarDatos('f4', l4);
  ok(l4.lineas[0].operador === '' && l4.lineas[0].sku === '1', 'una línea vieja del F4 recibe operador vacío sin perder datos');
  const g = post({ accion: 'registro_guardar', token: ana.token, formato: 'f2', datos: { ...viejo, evidencias: [] } });
  ok(g.registro && /3 de 3/.test(g.registro.resumen), 'la nube guarda un F2 con el formato viejo de pallets');
  ok(/Código SAP del artículo: __________/.test(f.htmlImpresion('f2', f.datosEnBlanco('f2'), { enBlanco: true })) && /<th>Operador<\/th>/.test(f.htmlImpresion('f4', f.datosEnBlanco('f4'), { enBlanco: true })), 'la hoja en blanco trae SAP, artículo y operador');
  ok(f.listaDeCampo({ etiqueta: 'Código SAP del artículo' }) === 'articulo' && f.listaDeCampo({ etiqueta: 'Tienda destino' }) === 'tienda' && f.listaDeCampo({ etiqueta: 'SAP del auditor', de: 'sap' }) === '', 'las listas se reconocen por la etiqueta (y nunca en el SAP del auditor)');
  const lp = f.limpiarPlantilla({ titulo: 'X', encabezado: [{ etiqueta: 'Código SAP del artículo' }], secciones: [{ tipo: 'area', etiqueta: 'Obs' }] }).formato;
  ok(lp.encabezado.some((c) => c.etiqueta === 'Código SAP del artículo' && c.tipo === 'texto') && lp.encabezado.filter((c) => c.tipo === 'auto').length === 2, '«Código SAP del artículo» no se confunde con el SAP del auditor');
}

seccion('Listas desplegables que aprenden (hoja «catalogos»)');
{
  const d4 = f.datosIniciales('f4', ana); d4.pallet = 'LPN1'; d4.tienda = 'Ara 12'; d4.picker = 'Juan Gómez, Pedro Díaz'; d4.liberado = 'Sí';
  d4.lineas = [{ sku: '1001', descripcion: 'Atún 170 g', contado: 5, sistema: 5, operador: 'Juan Gómez' }, { sku: '1002', descripcion: 'Arroz 500 g', contado: 3, sistema: 4, operador: 'Luis Mora' }];
  const g4 = post({ accion: 'registro_guardar', token: ana.token, formato: 'f4', datos: d4, cliente_id: 'k-1' });
  ok(g4.registro && /Operador Luis Mora/.test(JSON.stringify(g4.metricas.hallazgos)), 'el hallazgo del F4 dice el operador');
  let c = post({ accion: 'catalogos', token: ana.token }).catalogos;
  ok(c.articulo.some((x) => x.valor === '1001' && x.descripcion === 'Atún 170 g') && c.operador.length === 3 && c.tienda[0].valor === 'Ara 12', 'el auditor recibe artículos (SAP + descripción), operadores y tiendas aprendidos');
  post({ accion: 'registro_guardar', token: ana.token, formato: 'f4', datos: d4, cliente_id: 'k-1' });
  ok(post({ accion: 'catalogos', token: adm }).catalogos.articulo.find((x) => x.valor === '1001').usos === 1, 'un reintento (mismo cliente_id) no suma dos veces');
  const d5 = f.datosIniciales('f5', beto); d5.tienda = 'ARA  12'; d5.ruta = 'R7'; d5.tipo = 'Faltante'; d5.accion = 'Reconteo'; d5.sku = '1001'; d5.descripcion = 'Atún 170 g'; d5.operadores = 'Luis Mora';
  post({ accion: 'registro_guardar', token: beto.token, formato: 'f5', datos: d5 });
  const d2 = f.datosIniciales('f2', beto); d2.ruta = 'R7'; d2.supervisor = 'C'; d2.pallets.forEach((p) => p.items.forEach((it) => { it.valor = 'si'; }));
  d2.pallets[0].items[1] = { n: 2, valor: 'no', obs: 'Trocado', foto: '' }; d2.pallets[0].sap = '2001'; d2.pallets[0].articulo = 'Aceite 1 L'; d2.pallets[0].operador = 'Luis Mora';
  const g2 = post({ accion: 'registro_guardar', token: beto.token, formato: 'f2', datos: d2 });
  ok(/Artículo 2001 Aceite 1 L · Operador Luis Mora/.test(JSON.stringify(g2.metricas.hallazgos)), 'el hallazgo del F2 lleva el código SAP del artículo y el operador del pallet');
  const d3 = f.datosIniciales('f3', beto); d3.placa = 'TSX123'; d3.ruta = 'R7'; d3.operadores = 'Carlos Ruiz y Luis Mora'; d3.vehiculo.forEach((it) => { it.valor = 'si'; });
  post({ accion: 'registro_guardar', token: beto.token, formato: 'f3', datos: d3 });
  c = post({ accion: 'catalogos', token: adm }).catalogos;
  ok(c.tienda.length === 1 && c.tienda[0].usos === 2, '«ARA  12» y «Ara 12» son el mismo valor (suma usos)');
  ok(c.operador[0].valor === 'Luis Mora' && c.operador[0].usos === 4 && c.operador.some((x) => x.valor === 'Carlos Ruiz'), 'los más usados van primero (operadores del F2, F3, F4 y F5)');
  ok(c.ruta[0].valor === 'R7' && c.ruta[0].usos === 3 && c.articulo.some((x) => x.valor === '2001' && x.descripcion === 'Aceite 1 L') && c.producto.some((x) => x.valor === 'Aceite 1 L'), 'rutas, artículos y productos del chequeo en muelle');
  // Administrador: ver todo, corregir, agregar, ocultar
  const todos = post({ accion: 'catalogos', token: adm, todos: true }).items;
  ok(todos.length >= 10 && todos.every((x) => x.id && 'oculto' in x), 'el administrador ve todos los valores con su id');
  ok(post({ accion: 'catalogos', token: ana.token, todos: true }).items === undefined, 'el auditor no recibe la lista completa con ids');
  ok(post({ accion: 'catalogo_guardar', token: ana.token, item: { tipo: 'operador', valor: 'X' } }).estado === 403, 'el auditor no puede corregir las listas');
  const juan = todos.find((x) => x.tipo === 'operador' && x.valor === 'Juan Gómez');
  const corr = post({ accion: 'catalogo_guardar', token: adm, item: { id: juan.id, tipo: 'operador', valor: 'Juan David Gómez' } });
  ok(corr.item.valor === 'Juan David Gómez' && corr.item.usos === juan.usos, 'se corrige un valor sin perder sus usos');
  ok(post({ accion: 'catalogo_guardar', token: adm, item: { id: juan.id, tipo: 'operador', valor: 'luis mora' } }).estado === 409, 'no deja corregir a un valor que ya existe');
  const nuevo = post({ accion: 'catalogo_guardar', token: adm, item: { tipo: 'articulo', valor: '3001', descripcion: 'Leche 1 L' } });
  ok(nuevo.item.id && nuevo.item.usos === 0, 'el administrador agrega un artículo nuevo');
  const hoja = Object.values(ctx.libro ? { x: ctx.libro() } : {})[0].getSheetByName('catalogos');
  const filasAntes = hoja.getLastRow();
  post({ accion: 'catalogo_guardar', token: adm, item: { id: nuevo.item.id, tipo: 'articulo', valor: '3001', oculto: true } });
  c = post({ accion: 'catalogos', token: ana.token }).catalogos;
  ok(!c.articulo.some((x) => x.valor === '3001') && hoja.getLastRow() === filasAntes, 'oculto: ya no sale en la lista, pero la fila sigue (no se borra)');
  ok(post({ accion: 'catalogos', token: adm, todos: true }).items.find((x) => x.id === nuevo.item.id).descripcion === 'Leche 1 L', 'al ocultar se conserva la descripción');
  ok(post({ accion: 'catalogo_guardar', token: adm, item: { tipo: 'nada', valor: 'x' } }).estado === 400, 'lista desconocida → 400');
  const vc = f.valoresCatalogo('f3', { ...d3, operadores: 'N/A' });
  ok(!vc.some((x) => x.tipo === 'operador'), '«N/A» y vacíos no se aprenden');
}

seccion('Quitar y restaurar auditores (nada se borra)');
{
  const hoja = ctx.libro().getSheetByName('auditores'), filas = hoja.getLastRow();
  const tc = post({ accion: 'tarea_crear', token: adm, auditores: [beto.id], formatos: ['f4'], titulo: 'Antes de quitar' });
  ok(tc.creadas.length === 1, 'Beto tiene una tarea');
  const q = post({ accion: 'auditor_quitar', token: adm, id: beto.id });
  ok(q.auditor && /^\d{4}-\d\d-\d\dT/.test(q.auditor.quitado) && q.auditor.activo === false, 'queda con la fecha en «quitado»');
  ok(hoja.getLastRow() === filas && hoja.d[0].includes('quitado'), 'la fila no se borra y la hoja tiene la columna «quitado»');
  ok(post({ accion: 'yo', token: beto.token }).estado === 401, 'su enlace deja de funcionar');
  ok(post({ accion: 'tarea_crear', token: adm, auditores: [beto.id], formatos: ['f4'] }).estado === 400, 'no recibe tareas nuevas');
  const lista = post({ accion: 'auditores', token: adm }).auditores;
  ok(lista.length === 2 && lista.find((a) => a.id === beto.id).quitado && !lista.find((a) => a.id === beto.id).activo, 'el administrador lo sigue viendo (para el filtro «Ver quitados»)');
  ok(post({ accion: 'registros', token: adm }).registros.filter((r) => r.auditor_id === beto.id).length === 3, 'su historial de registros se conserva');
  ok(post({ accion: 'registro', token: adm, id: post({ accion: 'registros', token: adm }).registros.find((r) => r.auditor_id === beto.id).id }).datos, 'sus datos y PDF siguen disponibles');
  ok(post({ accion: 'auditor_enlace', token: adm, id: beto.id, nuevo: true }).estado === 409, 'no se le crea enlace nuevo mientras esté quitado');
  ok(/quitado/.test(post({ accion: 'auditor_guardar', token: adm, auditor: { nombre: 'Otro', sap: '50099999' } }).error), 'su SAP no se repite (avisa que está quitado)');
  const ed = post({ accion: 'auditor_guardar', token: adm, auditor: { id: beto.id, nombre: 'Beto Ruiz Díaz', sap: '50099999', nave: 'Fríos', telefono: '3157778888', activo: true } });
  ok(ed.auditor.nombre === 'Beto Ruiz Díaz' && ed.auditor.quitado && post({ accion: 'yo', token: beto.token }).estado === 401, 'se pueden editar sus datos y sigue quitado');
  const t = post({ accion: 'tablero', token: adm }).tablero;
  ok(t.resumen.registros >= 4, 'el tablero conserva sus registros');
  const r = post({ accion: 'auditor_quitar', token: adm, id: beto.id, restaurar: true });
  ok(r.auditor.activo === true && !r.auditor.quitado && post({ accion: 'yo', token: beto.token }).auditor.nombre === 'Beto Ruiz Díaz', 'restaurar: vuelve activo y su enlace funciona');
  ok(post({ accion: 'auditor_quitar', token: ana.token, id: beto.id }).estado === 403, 'el auditor no puede quitar a nadie');
}

seccion('Plantillas: copiar un fijo y agregar del catálogo');
{
  for (const id of ['f1', 'f2', 'f3', 'f4', 'f5']) {
    const def = f.plantillaDesdeFijo(id);
    const g = post({ accion: 'plantilla_guardar', token: adm, plantilla: def });
    const p = g.plantilla && g.plantilla.definicion;
    ok(p && /^p-/.test(p.id) && p.origen === id && p.codigo === f.formato(id).codigo + '-P' && p.secciones.length >= 2, `«Copiar y editar» ${id}: se guarda como personalizado (${(p && p.secciones.map((s) => s.tipo).join(',')) || g.error})`);
    const d = f.datosIniciales(p.id, ana);
    ok(d.auditor === 'Ana Pérez' && f.validar(p.id, d).length >= 0, `${id}: la copia se puede llenar`);
  }
  ok(f.FORMATOS.length === 5 && f.formato('f2').secciones[0].tipo === 'pallets', 'los 5 fijos no cambian');
  const p2 = f.PERSONALIZADOS.find((x) => x.origen === 'f2');
  ok(f.tieneCamposArticulo(p2) && p2.secciones.some((s) => s.tipo === 'lineas' && s.columnas.some((c) => c.lista === 'operador')), 'la copia del F2 trae la tabla de pallets con SAP, artículo y operador');
  // Catálogo: el script copia catalogo/plantillas.json → movil/catalogo/plantillas.json (o [] si no existe)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogo-'));
  const script = path.join(__dirname, '..', '..', 'scripts', 'armar-catalogo.js');
  const correr = (origen, destino) => execFileSync('node', [script], { env: { ...process.env, CATALOGO_ORIGEN: origen, CATALOGO_DESTINO: destino }, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  correr(path.join(tmp, 'no-existe.json'), path.join(tmp, 'a', 'plantillas.json'));
  ok(JSON.stringify(JSON.parse(fs.readFileSync(path.join(tmp, 'a', 'plantillas.json'), 'utf8'))) === '[]', 'sin catálogo: la app recibe un arreglo vacío');
  const cat = [
    { id: 'c-prueba', codigo: 'CAT-99', titulo: 'Chequeo de prueba', corto: 'Prueba', descripcion: 'x', categoria: 'Calidad', fuente: [{ titulo: 'Norma', url: 'https://example.org/n' }], encabezado: [{ etiqueta: 'Tienda', tipo: 'texto' }], secciones: [{ tipo: 'checklist', titulo: 'L', items: [{ titulo: 'Uno', critico: true }] }], firmas: [{ etiqueta: 'Firma del auditor' }] },
    { id: 'sin-c', titulo: 'Mala', secciones: [{ tipo: 'area', etiqueta: 'x' }] },
    { id: 'c-mala-fuente', titulo: 'Mala', fuente: [{ titulo: 'x', url: 'http://inseguro' }], secciones: [{ tipo: 'area', etiqueta: 'x' }] },
  ];
  fs.writeFileSync(path.join(tmp, 'cat.json'), JSON.stringify(cat));
  const salida = correr(path.join(tmp, 'cat.json'), path.join(tmp, 'b', 'plantillas.json'));
  const copiado = JSON.parse(fs.readFileSync(path.join(tmp, 'b', 'plantillas.json'), 'utf8'));
  ok(copiado.length === 1 && copiado[0].id === 'c-prueba' && /2 con problemas/.test(salida), 'el script copia solo las plantillas válidas (id c-…, fuente https)');
  fs.writeFileSync(path.join(tmp, 'clave.json'), JSON.stringify([{ ...cat[0], descripcion: 'gsk_' + 'a'.repeat(30) }]));
  let rompio = false; try { correr(path.join(tmp, 'clave.json'), path.join(tmp, 'c', 'plantillas.json')); } catch { rompio = true; }
  ok(rompio, 'no copia un catálogo que trae una clave');
  // «Agregar a mis formatos»: la app manda la plantilla del catálogo (sin id, con origen) a plantilla_guardar
  const def = JSON.parse(JSON.stringify(copiado[0])); delete def.id; def.origen = 'c-prueba';
  const g = post({ accion: 'plantilla_guardar', token: adm, plantilla: def });
  const p = g.plantilla.definicion;
  ok(/^p-/.test(p.id) && p.origen === 'c-prueba' && p.categoria === 'Calidad' && p.fuente[0].url === 'https://example.org/n', 'la plantilla del catálogo queda en mis formatos con su categoría y su fuente');
  ok(p.encabezado.some((x) => x.etiqueta === 'Tienda') && f.listaDeCampo(p.encabezado.find((x) => x.etiqueta === 'Tienda')) === 'tienda', 'su campo «Tienda» usa la lista de tiendas');
  ok(post({ accion: 'plantillas_lista', token: ana.token }).plantillas.some((x) => x.definicion.fuente), 'el auditor la descarga con su fuente');
  const real = path.join(__dirname, '..', '..', 'movil', 'catalogo', 'plantillas.json');
  ok(fs.existsSync(real) && Array.isArray(JSON.parse(fs.readFileSync(real, 'utf8'))), 'movil/catalogo/plantillas.json existe para la app y la APK');
}

console.log(`\n${total - fallas} de ${total} pruebas bien`);
process.exit(fallas ? 1 : 0);
